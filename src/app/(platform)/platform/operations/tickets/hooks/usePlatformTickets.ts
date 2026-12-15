'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useLanguage } from '@/i18n/LanguageContext';
import { ticketService } from '@/services/ticketService';
import { incidentService } from '@/services/incidentService';
import {
  getTicketConflictReloadMessage,
  isTicketConflictError,
  mapTicketErrorMessage,
} from '@/lib/ticketErrors';
import type { TicketPriority as BackendPriority, UserResponseDto } from '@/types/models';
import type { Ticket, TicketPriority } from '../_components/types';
import { mapDetailDtoToTicket, mapSummaryDtoToTicket } from '../utils/ticketMappers';

interface UsePlatformTicketsOptions {
  enabled?: boolean;
  onMutated?: () => void;
}

export function usePlatformTickets(options?: UsePlatformTicketsOptions) {
  const { language, t } = useLanguage();
  const enabled = options?.enabled ?? true;
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [usersList, setUsersList] = useState<UserResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const onMutated = options?.onMutated;

  const loadTickets = useCallback(async () => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const [pageResult, candidates] = await Promise.allSettled([
        ticketService.listTickets({ size: 100 }),
        incidentService.getOwnerCandidates(),
      ]);

      if (pageResult.status === 'fulfilled' && pageResult.value?.content) {
        setTickets(pageResult.value.content.map((dto) => mapSummaryDtoToTicket(dto, t)));
      } else if (pageResult.status === 'rejected') {
        toast.error(
          mapTicketErrorMessage(
            pageResult.reason,
            t('opsTickets.loadListError', 'Không tải được danh sách phiếu hỗ trợ.'),
            language
          )
        );
      }

      if (candidates.status === 'fulfilled' && candidates.value) {
        setUsersList(
          candidates.value.map((c) => ({
            id: c.id,
            fullName: c.fullName,
            email: '',
            roles: ['STAFF'],
            isActive: true,
          }))
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [enabled, t, language]);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    const timer = window.setTimeout(() => {
      void loadTickets();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, loadTickets]);

  const fetchTicketDetail = useCallback(async (ticketId: string) => {
    setIsDetailLoading(true);
    try {
      const dto = await ticketService.getTicketDetail(ticketId);
      const mapped = mapDetailDtoToTicket(dto, t, language);
      setSelectedTicket(mapped);
      setTickets((prev) =>
        prev.map((item) => (item.id === ticketId ? { ...item, ...mapped } : item))
      );
      return mapped;
    } catch (err) {
      toast.error(
        mapTicketErrorMessage(
          err,
          t('opsTickets.loadDetailError', 'Không tải được chi tiết phiếu hỗ trợ.'),
          language
        )
      );
      return null;
    } finally {
      setIsDetailLoading(false);
    }
  }, [language, t]);

  const syncAfterMutation = useCallback(
    (updated: Ticket) => {
      setSelectedTicket(updated);
      setTickets((prev) =>
        prev.some((t) => t.id === updated.id)
          ? prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
          : [updated, ...prev]
      );
      onMutated?.();
    },
    [onMutated]
  );

  const handleCommandError = useCallback(
    async (ticketId: string, err: unknown, fallback: string) => {
      if (isTicketConflictError(err)) {
        toast.warning(getTicketConflictReloadMessage(language));
        await fetchTicketDetail(ticketId);
        await loadTickets();
        onMutated?.();
        return;
      }
      toast.error(mapTicketErrorMessage(err, fallback, language));
    },
    [fetchTicketDetail, loadTickets, onMutated, language]
  );

  const claimTicket = useCallback(
    async (ticketId: string, expectedVersion: number) => {
      setIsActionLoading(true);
      try {
        const dto = await ticketService.claimTicket(ticketId, { expectedVersion });
        const mapped = mapDetailDtoToTicket(dto, t, language);
        syncAfterMutation(mapped);
        toast.success(t('opsTickets.claimSuccess', 'Đã nhận xử lý phiếu hỗ trợ.'));
        return mapped;
      } catch (err) {
        await handleCommandError(ticketId, err, t('opsTickets.claimError', 'Không thể nhận xử lý phiếu.'));
        return null;
      } finally {
        setIsActionLoading(false);
      }
    },
    [syncAfterMutation, handleCommandError, language, t]
  );

  const startTicket = useCallback(
    async (ticketId: string, expectedVersion: number, note: string) => {
      setIsActionLoading(true);
      try {
        const dto = await ticketService.startTicket(ticketId, {
          expectedVersion,
          note,
        });
        const mapped = mapDetailDtoToTicket(dto, t, language);
        syncAfterMutation(mapped);
        toast.success(t('opsTickets.startSuccess', 'Đã bắt đầu xử lý phiếu hỗ trợ.'));
        return mapped;
      } catch (err) {
        await handleCommandError(ticketId, err, t('opsTickets.startError', 'Không thể bắt đầu xử lý phiếu.'));
        return null;
      } finally {
        setIsActionLoading(false);
      }
    },
    [syncAfterMutation, handleCommandError, language, t]
  );

  const resolveTicket = useCallback(
    async (
      ticketId: string,
      expectedVersion: number,
      note: string,
      files: File[] = []
    ) => {
      setIsActionLoading(true);
      try {
        const dto = await ticketService.resolveTicket(
          ticketId,
          { expectedVersion, note },
          files
        );
        const mapped = mapDetailDtoToTicket(dto, t, language);
        syncAfterMutation(mapped);
        toast.success(t('opsTickets.resolveSuccess', 'Đã hoàn tất xử lý phiếu. Chờ sinh viên xác nhận trong 72 giờ.'));
        return mapped;
      } catch (err) {
        await handleCommandError(ticketId, err, t('opsTickets.resolveError', 'Không thể hoàn tất xử lý phiếu.'));
        return null;
      } finally {
        setIsActionLoading(false);
      }
    },
    [syncAfterMutation, handleCommandError, language, t]
  );

  const rejectTicket = useCallback(
    async (ticketId: string, expectedVersion: number, reason: string) => {
      setIsActionLoading(true);
      try {
        const dto = await ticketService.updateStatus(ticketId, {
          status: 'REJECTED',
          expectedVersion,
          reason,
          resolutionNote: reason,
        });
        const mapped = mapDetailDtoToTicket(dto, t, language);
        syncAfterMutation(mapped);
        toast.success(t('opsTickets.rejectSuccess', 'Đã từ chối phiếu hỗ trợ.'));
        return mapped;
      } catch (err) {
        await handleCommandError(ticketId, err, t('opsTickets.rejectError', 'Không thể từ chối phiếu.'));
        return null;
      } finally {
        setIsActionLoading(false);
      }
    },
    [syncAfterMutation, handleCommandError, language, t]
  );

  const reviewReopenRequest = useCallback(
    async (
      ticketId: string,
      requestId: string,
      payload: {
        expectedVersion: number;
        approved: boolean;
        reviewNote: string;
        assigneeIds?: string[];
      }
    ) => {
      setIsActionLoading(true);
      try {
        const dto = await ticketService.reviewReopenRequest(
          ticketId,
          requestId,
          payload
        );
        const mapped = mapDetailDtoToTicket(dto, t, language);
        syncAfterMutation(mapped);
        toast.success(
          payload.approved
            ? t('opsTickets.reopenApproveSuccess', 'Đã phê duyệt mở lại phiếu hỗ trợ.')
            : t('opsTickets.reopenRejectSuccess', 'Đã từ chối yêu cầu mở lại phiếu.')
        );
        return mapped;
      } catch (err) {
        await handleCommandError(
          ticketId,
          err,
          t('opsTickets.reopenError', 'Không thể xét duyệt yêu cầu mở lại phiếu.')
        );
        return null;
      } finally {
        setIsActionLoading(false);
      }
    },
    [syncAfterMutation, handleCommandError, language, t]
  );

  const updateTicketAssignment = useCallback(
    async (
      ticketId: string,
      expectedVersion: number,
      params: {
        priority?: TicketPriority;
        assignedToId?: string;
        deadline?: string;
      }
    ) => {
      setIsActionLoading(true);
      try {
        let currentVersion = expectedVersion;
        let latestDto = null;

        if (params.assignedToId) {
          latestDto = await ticketService.updateAssignees(ticketId, {
            userIds: [params.assignedToId],
            expectedVersion: currentVersion,
          });
          currentVersion = latestDto.version;
        }

        if (params.priority) {
          const backendPriority: BackendPriority =
            params.priority === 'high'
              ? 'HIGH'
              : params.priority === 'low'
              ? 'LOW'
              : 'MEDIUM';
          latestDto = await ticketService.updatePriority(ticketId, {
            priority: backendPriority,
            expectedVersion: currentVersion,
          });
          currentVersion = latestDto.version;
        }

        if (params.deadline) {
          latestDto = await ticketService.updateDueDate(ticketId, {
            dueDate: params.deadline,
            expectedVersion: currentVersion,
          });
        }

        if (latestDto) {
          const mapped = mapDetailDtoToTicket(latestDto, t, language);
          syncAfterMutation(mapped);
          toast.success(t('opsTickets.updateAssignSuccess', 'Đã cập nhật phân công và mức độ ưu tiên.'));
          return mapped;
        }
        return null;
      } catch (err) {
        await handleCommandError(ticketId, err, t('opsTickets.updateAssignError', 'Không thể cập nhật thông tin phiếu.'));
        return null;
      } finally {
        setIsActionLoading(false);
      }
    },
    [syncAfterMutation, handleCommandError, language, t]
  );

  const addComment = useCallback(
    async (ticketId: string, comment: string, internal = false) => {
      try {
        await ticketService.addAdminComment(ticketId, {
          body: comment,
          internal,
        });
        toast.success(
          internal
            ? t('opsTickets.addInternalSuccess', 'Đã thêm ghi chú nội bộ.')
            : t('opsTickets.addCommentSuccess', 'Đã gửi bình luận.')
        );
        await fetchTicketDetail(ticketId);
      } catch (err) {
        toast.error(
          mapTicketErrorMessage(
            err,
            t('opsTickets.addCommentError', 'Gửi bình luận thất bại.'),
            language
          )
        );
      }
    },
    [fetchTicketDetail, t, language]
  );

  return {
    tickets,
    selectedTicket,
    setSelectedTicket,
    usersList,
    isLoading,
    isDetailLoading,
    isActionLoading,
    loadTickets,
    fetchTicketDetail,
    claimTicket,
    startTicket,
    resolveTicket,
    rejectTicket,
    reviewReopenRequest,
    updateTicketAssignment,
    addComment,
  };
}
