"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { incidentService } from "@/services/incidentService";
import {
  getIncidentConflictReloadMessage,
  isIncidentConflictError,
  mapIncidentErrorMessage,
} from "@/lib/incidentErrors";
import { generateIdempotencyKey } from "@/lib/ticketUtils";
import type {
  ChangeIncidentAreasRequest,
  ChangeIncidentStatusRequest,
  EditIncidentDetailsRequest,
  IncidentDeliveryChannel,
  IncidentDeliveryResponseDto,
  IncidentDeliveryStatus,
  IncidentDetailResponseDto,
  IncidentTicketLinkResponseDto,
  IncidentUpdateResponseDto,
  PostIncidentUpdateRequest,
} from "@/types/incident";

export function useIncidentDetail(
  incidentId: string | null,
  onMutated?: () => void
) {
  const { language, t } = useLanguage();
  const [detail, setDetail] = useState<IncidentDetailResponseDto | null>(null);
  const [updates, setUpdates] = useState<IncidentUpdateResponseDto[]>([]);
  const [updatesTotalPages, setUpdatesTotalPages] = useState(0);
  const [updatesPage, setUpdatesPage] = useState(0);

  const [ticketLinks, setTicketLinks] = useState<
    IncidentTicketLinkResponseDto[]
  >([]);

  const [deliveries, setDeliveries] = useState<IncidentDeliveryResponseDto[]>(
    []
  );
  const [deliveriesTotalPages, setDeliveriesTotalPages] = useState(0);
  const [deliveryFilters, setDeliveryFilters] = useState<{
    updateId?: string;
    channel?: IncidentDeliveryChannel;
    status?: IncidentDeliveryStatus;
    page: number;
  }>({ page: 0 });

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadDetailAndUpdates = useCallback(async () => {
    if (!incidentId) {
      setDetail(null);
      setUpdates([]);
      setTicketLinks([]);
      setDeliveries([]);
      return;
    }
    setLoading(true);
    try {
      const [detailRes, updatesRes, linksRes] = await Promise.all([
        incidentService.getIncidentDetail(incidentId),
        incidentService.getIncidentUpdates(incidentId, {
          page: updatesPage,
          size: 20,
        }),
        incidentService.getTicketLinks(incidentId),
      ]);
      setDetail(detailRes);
      setUpdates(updatesRes.content ?? []);
      setUpdatesTotalPages(updatesRes.totalPages ?? 0);
      setTicketLinks(linksRes ?? []);
    } catch (err) {
      toast.error(
        mapIncidentErrorMessage(
          err,
          t("opsIncidents.loadDetailError", "Không thể tải chi tiết sự cố."),
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [incidentId, updatesPage, language, t]);

  const loadDeliveries = useCallback(async () => {
    if (!incidentId) return;
    try {
      const res = await incidentService.getDeliveries(incidentId, {
        ...deliveryFilters,
        size: 20,
      });
      setDeliveries(res.content ?? []);
      setDeliveriesTotalPages(res.totalPages ?? 0);
    } catch {
      setDeliveries([]);
    }
  }, [incidentId, deliveryFilters]);

  useEffect(() => {
    void loadDetailAndUpdates();
  }, [loadDetailAndUpdates]);

  useEffect(() => {
    void loadDeliveries();
  }, [loadDeliveries]);

  const runMutation = useCallback(
    async <T,>(
      action: (idempotencyKey: string) => Promise<T>,
      successMsg: string
    ): Promise<T | null> => {
      setActionLoading(true);
      const key = generateIdempotencyKey();
      try {
        const result = await action(key);
        toast.success(successMsg);
        await loadDetailAndUpdates();
        await loadDeliveries();
        onMutated?.();
        return result;
      } catch (err) {
        if (isIncidentConflictError(err)) {
          toast.error(
            mapIncidentErrorMessage(err, getIncidentConflictReloadMessage(language), language)
          );
          await loadDetailAndUpdates();
          onMutated?.();
        } else {
          toast.error(mapIncidentErrorMessage(err, undefined, language));
        }
        return null;
      } finally {
        setActionLoading(false);
      }
    },
    [loadDetailAndUpdates, loadDeliveries, onMutated, language]
  );

  const postUpdate = useCallback(
    async (payload: PostIncidentUpdateRequest) => {
      if (!incidentId) return null;
      return runMutation(
        (key) => incidentService.postUpdate(incidentId, payload, key),
        payload.visibility === "PUBLIC"
          ? t("opsIncidents.postPublicSuccess", "Đã đăng cập nhật công khai và gửi thông báo tới cư dân.")
          : t("opsIncidents.postInternalSuccess", "Đã lưu ghi chú nội bộ.")
      );
    },
    [incidentId, runMutation, t]
  );

  const changeStatus = useCallback(
    async (payload: ChangeIncidentStatusRequest) => {
      if (!incidentId) return null;
      return runMutation(
        (key) => incidentService.changeStatus(incidentId, payload, key),
        t("opsIncidents.statusUpdateSuccess", "Đã cập nhật trạng thái sự cố.")
      );
    },
    [incidentId, runMutation, t]
  );

  const changeAreas = useCallback(
    async (payload: ChangeIncidentAreasRequest) => {
      if (!incidentId) return null;
      return runMutation(
        (key) => incidentService.changeAreas(incidentId, payload, key),
        t("opsIncidents.areasUpdateSuccess", "Đã cập nhật khu vực ảnh hưởng.")
      );
    },
    [incidentId, runMutation, t]
  );

  const editDetails = useCallback(
    async (payload: EditIncidentDetailsRequest) => {
      if (!incidentId) return null;
      return runMutation(
        (key) => incidentService.editDetails(incidentId, payload, key),
        t("opsIncidents.detailsUpdateSuccess", "Đã cập nhật thông tin sự cố.")
      );
    },
    [incidentId, runMutation, t]
  );

  const linkTickets = useCallback(
    async (ticketIds: string[]) => {
      if (!incidentId) return null;
      return runMutation(
        (key) => incidentService.linkTickets(incidentId, { ticketIds }, key),
        t("opsIncidents.linkTicketsSuccess", "Đã liên kết phiếu hỗ trợ.")
      );
    },
    [incidentId, runMutation, t]
  );

  const unlinkTicket = useCallback(
    async (ticketId: string, reason: string) => {
      if (!incidentId) return null;
      return runMutation(
        (key) =>
          incidentService.unlinkTicket(incidentId, ticketId, { reason }, key),
        t("opsIncidents.unlinkTicketSuccess", "Đã hủy liên kết phiếu hỗ trợ.")
      );
    },
    [incidentId, runMutation, t]
  );

  return {
    detail,
    updates,
    updatesPage,
    setUpdatesPage,
    updatesTotalPages,
    ticketLinks,
    deliveries,
    deliveriesTotalPages,
    deliveryFilters,
    setDeliveryFilters,
    loading,
    actionLoading,
    reload: loadDetailAndUpdates,
    postUpdate,
    changeStatus,
    changeAreas,
    editDetails,
    linkTickets,
    unlinkTicket,
  };
}
