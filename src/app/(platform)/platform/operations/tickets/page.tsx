// app/(platform)/platform/operations/tickets/page.tsx
'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BarChart3,
  Kanban,
  List,
  Loader2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { isPastTimestamp } from '@/lib/ticketUtils';
import { getSessionRoleFlags } from '@/lib/roleUtils';
import { useAuth } from '@/app/(auth)/context/auth-context';
import { useLanguage } from '@/i18n/LanguageContext';
import type { FilterOptions, Ticket } from './_components/types';
import { FilterBar } from './_components/FilterBar';
import { StatusCards } from './_components/StatusCards';
import { TicketsListView } from './_components/TicketsListView';
import { TicketsBoardView } from './_components/TicketsBoardView';
import { TicketMetricsView } from './_components/TicketMetricsView';
import { TicketDetailModal } from './_components/TicketDetailModal';
import { usePlatformTickets } from './hooks/usePlatformTickets';
import { useTicketBoard } from './hooks/useTicketBoard';
import { useTicketMetrics } from './hooks/useTicketMetrics';

type TicketsViewMode = 'list' | 'board' | 'metrics';

const VIEW_TABS: {
  id: TicketsViewMode;
  labelKey: string;
  defaultLabel: string;
  icon: typeof List;
}[] = [
  { id: 'list', labelKey: 'opsTickets.viewList', defaultLabel: 'Danh sách', icon: List },
  { id: 'board', labelKey: 'opsTickets.viewBoard', defaultLabel: 'Bảng Kanban', icon: Kanban },
  { id: 'metrics', labelKey: 'opsTickets.viewMetrics', defaultLabel: 'Chỉ số SLA', icon: BarChart3 },
];

export default function TicketsPage() {
  const { user: authUser } = useAuth();
  const { t } = useLanguage();
  const isManagerOnly = useMemo(() => {
    if (authUser?.roles?.length) {
      const normalized = authUser.roles.map((r) =>
        r.replace(/^ROLE_/i, '').toUpperCase()
      );
      return (
        normalized.includes('MANAGER') &&
        !normalized.includes('ADMIN') &&
        !normalized.includes('STAFF')
      );
    }
    return getSessionRoleFlags().isManagerOnly;
  }, [authUser]);

  const [activeView, setActiveView] = useState<TicketsViewMode>(() =>
    getSessionRoleFlags().isManagerOnly ? 'metrics' : 'list'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [filters, setFilters] = useState<FilterOptions>({
    blockId: '',
    floorLevel: '',
    roomNumber: '',
    category: '',
    priority: '',
    status: '',
    dateFrom: '',
    dateTo: '',
  });

  const boardRefetchRef = useRef<(() => void) | null>(null);
  const metricsRefetchRef = useRef<(() => void) | null>(null);

  const handleMutated = useCallback(() => {
    if (activeView === 'board') {
      boardRefetchRef.current?.();
    } else if (activeView === 'metrics') {
      metricsRefetchRef.current?.();
    }
  }, [activeView]);

  const {
    tickets,
    selectedTicket,
    setSelectedTicket,
    usersList,
    isLoading,
    isDetailLoading,
    isActionLoading,
    fetchTicketDetail,
    claimTicket,
    startTicket,
    resolveTicket,
    rejectTicket,
    reviewReopenRequest,
    updateTicketAssignment,
    addComment,
  } = usePlatformTickets({ enabled: !isManagerOnly, onMutated: handleMutated });

  const {
    board,
    loading: isBoardLoading,
    error: boardError,
    refetch: refetchBoard,
  } = useTicketBoard(!isManagerOnly && activeView === 'board');

  useEffect(() => {
    if (isManagerOnly && activeView !== 'metrics') {
      setActiveView('metrics');
    }
  }, [isManagerOnly, activeView]);

  const {
    params: metricsParams,
    updateFilters: updateMetricsFilters,
    selectedMetric,
    setSelectedMetric,
    metrics,
    records: metricRecords,
    recordsPage,
    setRecordsPage,
    recordsTotalPages,
    loading: isMetricsLoading,
    recordsLoading: isMetricRecordsLoading,
    error: metricsError,
    refetch: refetchMetrics,
  } = useTicketMetrics(activeView === 'metrics', {
    canViewRecords: !isManagerOnly,
  });

  useEffect(() => {
    boardRefetchRef.current = refetchBoard;
    metricsRefetchRef.current = refetchMetrics;
  }, [refetchBoard, refetchMetrics]);

  const currentUser = useMemo(() => {
    const defaultStaff = t('opsTickets.defaultStaffName', 'Nhân viên');
    if (!authUser) return { id: 'staff-1', name: defaultStaff, role: 'staff' };
    const normalized = (authUser.roles || []).map((r) =>
      r.toLowerCase().replace(/^role_/, '')
    );
    const isAdm = normalized.includes('admin');
    return {
      id: authUser.id,
      name: authUser.fullname || defaultStaff,
      role: isAdm ? 'admin' : normalized.includes('staff') ? 'staff' : 'manager',
    };
  }, [authUser, t]);

  const handleOpenTicketById = useCallback(
    async (ticketId: string) => {
      const existing = tickets.find((item) => item.id === ticketId);
      if (existing) {
        setSelectedTicket(existing);
      }
      await fetchTicketDetail(ticketId);
    },
    [tickets, setSelectedTicket, fetchTicketDetail]
  );

  const handleTicketClick = useCallback(
    async (ticket: Ticket) => {
      setSelectedTicket(ticket);
      await fetchTicketDetail(ticket.id);
    },
    [setSelectedTicket, fetchTicketDetail]
  );

  const filteredTickets = useMemo(() => {
    let filtered = [...tickets];

    if (statusFilter === 'overdue') {
      filtered = filtered.filter(
        (ticket) =>
          ticket.status !== 'done' &&
          ticket.status !== 'closed' &&
          ticket.status !== 'rejected' &&
          Boolean(ticket.resolutionDueAt || ticket.deadline) &&
          isPastTimestamp(ticket.resolutionDueAt || ticket.deadline)
      );
    } else if (statusFilter) {
      filtered = filtered.filter((ticket) => ticket.status === statusFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (ticket) =>
          ticket.code.toLowerCase().includes(query) ||
          ticket.id.toLowerCase().includes(query) ||
          ticket.title.toLowerCase().includes(query) ||
          ticket.createdBy.name.toLowerCase().includes(query) ||
          ticket.roomNumber.toLowerCase().includes(query) ||
          ticket.blockName.toLowerCase().includes(query)
      );
    }

    if (filters.blockId) {
      filtered = filtered.filter((ticket) => ticket.blockId === filters.blockId);
    }

    if (filters.floorLevel) {
      filtered = filtered.filter(
        (ticket) => ticket.floorLevel === parseInt(filters.floorLevel, 10)
      );
    }

    if (filters.roomNumber) {
      const roomQuery = filters.roomNumber.toLowerCase();
      filtered = filtered.filter((ticket) =>
        ticket.roomNumber.toLowerCase().includes(roomQuery)
      );
    }

    if (filters.category) {
      filtered = filtered.filter((ticket) => ticket.category === filters.category);
    }

    if (filters.priority) {
      filtered = filtered.filter((ticket) => ticket.priority === filters.priority);
    }

    if (filters.status && !statusFilter) {
      filtered = filtered.filter((ticket) => ticket.status === filters.status);
    }

    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filtered = filtered.filter((ticket) => new Date(ticket.createdAt) >= fromDate);
    }

    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59);
      filtered = filtered.filter((ticket) => new Date(ticket.createdAt) <= toDate);
    }

    return filtered;
  }, [tickets, searchQuery, filters, statusFilter]);

  const handleStatusCardClick = (status: string) => {
    if (statusFilter === status) {
      setStatusFilter('');
    } else {
      setStatusFilter(status);
      setFilters((prev) => ({ ...prev, status: '' }));
    }
  };

  const clearAllFilters = () => {
    setStatusFilter('');
    setSearchQuery('');
    setFilters({
      blockId: '',
      floorLevel: '',
      roomNumber: '',
      category: '',
      priority: '',
      status: '',
      dateFrom: '',
      dateTo: '',
    });
  };

  const hasActiveFilters =
    statusFilter !== '' ||
    searchQuery !== '' ||
    Object.values(filters).some((v) => v !== '');

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return t('opsTickets.statusPending', 'Mở mới');
      case 'assigned':
        return t('opsTickets.statusAssigned', 'Đã phân công');
      case 'in_progress':
        return t('opsTickets.statusInProgress', 'Đang xử lý');
      case 'done':
        return t('opsTickets.statusDone', 'Đã xử lý');
      case 'closed':
        return t('opsTickets.statusClosed', 'Đã đóng');
      case 'rejected':
        return t('opsTickets.statusRejected', 'Từ chối');
      case 'overdue':
        return t('opsTickets.statusOverdue', 'Quá hạn SLA');
      default:
        return status;
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="relative min-h-[calc(100dvh-8rem)] overflow-hidden rounded-[2rem] border border-white/55 bg-[#ebe4d8] text-[#26231f] shadow-[0_30px_80px_-55px_rgba(38,35,31,0.72)]"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(255,255,255,0.9),transparent_28%),radial-gradient(circle_at_58%_42%,rgba(194,160,107,0.3),transparent_24%),radial-gradient(circle_at_88%_18%,rgba(87,75,59,0.2),transparent_26%),linear-gradient(135deg,rgba(255,255,255,0.54),rgba(150,137,116,0.24))]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,rgba(67,59,49,0.24),rgba(232,224,211,0.04),transparent)]" />
        <div className="pointer-events-none absolute -left-20 top-24 h-72 w-72 rounded-full bg-white/25 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-10 h-96 w-96 rounded-full bg-[#9b7a4a]/16 blur-3xl" />

        <div className="relative p-4 sm:p-6 2xl:p-7">
          {/* Header & View Switcher */}
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/34 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-stone-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-xl">
                <AlertCircle className="h-3.5 w-3.5" />
                {t('opsTickets.badge', 'Vận hành & Bảo trì SLA')}
              </div>
              <h1 className="text-3xl font-semibold leading-[1.02] tracking-tight text-[#28241f] md:text-5xl">
                {t('opsTickets.title', 'Quản lý phiếu hỗ trợ')}
              </h1>
              <p className="mt-2 text-sm text-stone-600">
                {t('opsTickets.subtitle', 'Tiếp nhận, xử lý, giám sát SLA và xét duyệt mở lại phiếu bảo trì ký túc xá.')}
              </p>
            </div>

            {/* List / Kanban Board / SLA Metrics Tabs */}
            <div className="inline-flex items-center rounded-2xl border border-white/60 bg-white/45 p-1 backdrop-blur-md shadow-xs self-start lg:self-auto">
              {(isManagerOnly
                ? VIEW_TABS.filter((tab) => tab.id === 'metrics')
                : VIEW_TABS
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveView(tab.id)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition',
                      active
                        ? 'bg-[#2f2a24] text-white shadow-sm'
                        : 'text-stone-600 hover:bg-white/60 hover:text-stone-900'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{t(tab.labelKey, tab.defaultLabel)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeView === 'list' && (
            <>
              <StatusCards
                tickets={tickets}
                selectedStatus={statusFilter}
                onStatusClick={handleStatusCardClick}
              />

              <div className="mt-5">
                <FilterBar
                  filters={filters}
                  onFilterChange={setFilters}
                  onSearch={setSearchQuery}
                  searchQuery={searchQuery}
                />
              </div>

              {hasActiveFilters && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-stone-500">
                    {t('opsTickets.activeFiltersPrefix', 'Bộ lọc đang áp dụng:')}
                  </span>
                  {statusFilter && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-200/80 px-2.5 py-0.5 text-xs text-stone-700">
                      {t('opsTickets.filterStatusPrefix', 'Trạng thái:')} {getStatusLabel(statusFilter)}
                      <button
                        type="button"
                        onClick={() => setStatusFilter('')}
                        className="hover:text-stone-900"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}
                  {searchQuery && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-200/80 px-2.5 py-0.5 text-xs text-stone-700">
                      {t('opsTickets.filterSearchPrefix', 'Tìm kiếm:')} {searchQuery}
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="hover:text-stone-900"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs font-medium text-[#9d7443] hover:underline ml-2"
                  >
                    {t('opsTickets.clearAllFilters', 'Xóa tất cả bộ lọc')}
                  </button>
                </div>
              )}

              <div className="mt-4 rounded-2xl border border-white/45 bg-white/25 backdrop-blur-sm overflow-hidden">
                <div className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-stone-700">
                        {statusFilter
                          ? getStatusLabel(statusFilter)
                          : t('opsTickets.allTicketsHeading', 'Tất cả phiếu hỗ trợ')}
                      </span>
                      <span className="text-sm text-stone-500">
                        ({filteredTickets.length} {t('opsTickets.ticketsCountSuffix', 'phiếu')})
                      </span>
                    </div>
                    {isLoading && (
                      <div className="flex items-center gap-2 text-xs text-stone-500">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {t('opsTickets.updating', 'Đang cập nhật...')}
                      </div>
                    )}
                  </div>

                  <TicketsListView
                    tickets={filteredTickets}
                    onTicketClick={handleTicketClick}
                  />
                </div>
              </div>
            </>
          )}

          {activeView === 'board' && (
            <div className="rounded-2xl border border-white/45 bg-white/25 backdrop-blur-sm p-4">
              <TicketsBoardView
                board={board}
                loading={isBoardLoading}
                error={boardError}
                onRefresh={refetchBoard}
                onTicketClick={handleOpenTicketById}
              />
            </div>
          )}

          {activeView === 'metrics' && (
            <TicketMetricsView
              params={metricsParams}
              onUpdateFilters={updateMetricsFilters}
              selectedMetric={selectedMetric}
              onSelectMetric={setSelectedMetric}
              metrics={metrics}
              records={metricRecords}
              recordsPage={recordsPage}
              recordsTotalPages={recordsTotalPages}
              onRecordsPageChange={setRecordsPage}
              canViewRecords={!isManagerOnly}
              loading={isMetricsLoading}
              recordsLoading={isMetricRecordsLoading}
              error={metricsError}
              onRefresh={refetchMetrics}
              onTicketClick={handleOpenTicketById}
            />
          )}
        </div>
      </motion.div>

      <TicketDetailModal
        isOpen={!!selectedTicket}
        ticket={selectedTicket}
        isDetailLoading={isDetailLoading}
        isActionLoading={isActionLoading}
        onClose={() => setSelectedTicket(null)}
        onClaim={claimTicket}
        onStartWork={startTicket}
        onResolve={resolveTicket}
        onReject={rejectTicket}
        onReviewReopen={reviewReopenRequest}
        onAddComment={addComment}
        onUpdateTicket={updateTicketAssignment}
        currentUser={currentUser}
        assignableUsers={usersList}
      />
    </>
  );
}
