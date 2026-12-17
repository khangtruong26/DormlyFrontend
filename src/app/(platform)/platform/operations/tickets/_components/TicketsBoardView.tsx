// app/(platform)/platform/operations/tickets/_components/TicketsBoardView.tsx
'use client';

import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  RefreshCw,
  RotateCcw,
  User,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatTicketDateTime, isPastTimestamp } from '@/lib/ticketUtils';
import type {
  TicketBoardResponse,
  TicketPriority as BackendTicketPriority,
  TicketStatus as BackendTicketStatus,
  TicketSummaryResponseDto,
} from '@/types/models';

interface TicketsBoardViewProps {
  board: TicketBoardResponse;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onTicketClick: (ticketId: string) => void;
}

const BOARD_COLUMNS: {
  status: BackendTicketStatus;
  labelKey: string;
  defaultLabel: string;
  subtitleKey: string;
  defaultSubtitle: string;
  accentClass: string;
  headerBg: string;
  countClass: string;
  icon: typeof Inbox;
}[] = [
  {
    status: 'OPEN',
    labelKey: 'opsTickets.colOpenLabel',
    defaultLabel: 'Mở mới',
    subtitleKey: 'opsTickets.colOpenSub',
    defaultSubtitle: 'Chờ tiếp nhận / xử lý',
    accentClass: 'border-t-amber-500',
    headerBg: 'bg-amber-50/70',
    countClass: 'bg-amber-100 text-amber-900',
    icon: Inbox,
  },
  {
    status: 'IN_PROGRESS',
    labelKey: 'opsTickets.colInProgressLabel',
    defaultLabel: 'Đang xử lý',
    subtitleKey: 'opsTickets.colInProgressSub',
    defaultSubtitle: 'Kỹ thuật đang khắc phục',
    accentClass: 'border-t-sky-600',
    headerBg: 'bg-sky-50/70',
    countClass: 'bg-sky-100 text-sky-900',
    icon: Wrench,
  },
  {
    status: 'RESOLVED',
    labelKey: 'opsTickets.colResolvedLabel',
    defaultLabel: 'Đã xử lý',
    subtitleKey: 'opsTickets.colResolvedSub',
    defaultSubtitle: 'Chờ sinh viên xác nhận (72h)',
    accentClass: 'border-t-emerald-600',
    headerBg: 'bg-emerald-50/70',
    countClass: 'bg-emerald-100 text-emerald-900',
    icon: CheckCircle2,
  },
  {
    status: 'CLOSED',
    labelKey: 'opsTickets.colClosedLabel',
    defaultLabel: 'Đã đóng',
    subtitleKey: 'opsTickets.colClosedSub',
    defaultSubtitle: 'Hoàn tất / cửa sổ mở lại 7 ngày',
    accentClass: 'border-t-stone-500',
    headerBg: 'bg-stone-100/80',
    countClass: 'bg-stone-200 text-stone-800',
    icon: Archive,
  },
  {
    status: 'REJECTED',
    labelKey: 'opsTickets.colRejectedLabel',
    defaultLabel: 'Từ chối',
    subtitleKey: 'opsTickets.colRejectedSub',
    defaultSubtitle: 'Không thuộc phạm vi xử lý',
    accentClass: 'border-t-red-500',
    headerBg: 'bg-red-50/70',
    countClass: 'bg-red-100 text-red-900',
    icon: XCircle,
  },
];

function getPriorityStyle(
  priority: BackendTicketPriority,
  t: (key: string, fallback?: string) => string
) {
  switch (priority) {
    case 'CRITICAL':
    case 'URGENT':
    case 'HIGH':
      return {
        label:
          priority === 'URGENT' || priority === 'CRITICAL'
            ? t('opsTickets.priorityUrgent', 'Khẩn cấp')
            : t('opsTickets.priorityHigh', 'Cao'),
        className: 'bg-red-100 text-red-800 border-red-200',
      };
    case 'LOW':
      return {
        label: t('opsTickets.priorityLow', 'Thấp'),
        className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      };
    default:
      return {
        label: t('opsTickets.priorityMedium', 'Trung bình'),
        className: 'bg-amber-100 text-amber-800 border-amber-200',
      };
  }
}

function BoardCard({
  item,
  onClick,
}: {
  item: TicketSummaryResponseDto;
  onClick: () => void;
}) {
  const { t } = useLanguage();
  const priorityStyle = getPriorityStyle(item.priority, t);
  const isOverdue =
    (item.status === 'OPEN' || item.status === 'IN_PROGRESS') &&
    Boolean(item.resolutionDueAt) &&
    isPastTimestamp(item.resolutionDueAt);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left rounded-xl border border-white/60 bg-white/75 p-3.5 shadow-xs transition hover:bg-white hover:shadow-md active:scale-[0.99] space-y-2.5 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <span className="font-mono text-[11px] font-semibold text-stone-500 truncate">
          {item.code || item.id.slice(0, 8).toUpperCase()}
        </span>
        <span
          className={cn(
            'rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0',
            priorityStyle.className
          )}
        >
          {priorityStyle.label}
        </span>
      </div>

      <h4 className="text-sm font-semibold text-stone-900 line-clamp-2 leading-snug break-words">
        {item.title}
      </h4>

      <div className="flex flex-wrap gap-1.5">
        {item.cycleNo && item.cycleNo > 1 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 whitespace-nowrap">
            <RefreshCw className="h-2.5 w-2.5 shrink-0" />
            {t('opsTickets.cyclePrefix', 'Chu kỳ #')}{item.cycleNo}
          </span>
        )}
        {item.pendingReopenRequest && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-semibold text-amber-950 whitespace-nowrap">
            <RotateCcw className="h-2.5 w-2.5 shrink-0" />
            {t('opsTickets.pendingReopenBadge', 'Xin mở lại')}
          </span>
        )}
        {item.needsReassignment && item.status === 'OPEN' && (
          <span className="rounded-full bg-stone-200/90 px-2 py-0.5 text-[10px] font-medium text-stone-700 whitespace-nowrap">
            {t('opsTickets.unassignedBadge', 'Chưa phân công')}
          </span>
        )}
        {isOverdue && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 whitespace-nowrap">
            <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
            {t('opsTickets.overdueBadge', 'Quá hạn')}
          </span>
        )}
      </div>

      <div className="pt-2 border-t border-stone-200/60 space-y-1 text-[11px] text-stone-500">
        {item.reporterName && (
          <div className="flex items-center gap-1.5 truncate">
            <User className="h-3 w-3 shrink-0 text-stone-400" />
            <span className="truncate">{item.reporterName}</span>
          </div>
        )}
        {item.assignees && item.assignees.length > 0 && (
          <div className="flex items-center gap-1.5 truncate text-stone-700">
            <UserCheck className="h-3 w-3 shrink-0 text-emerald-600" />
            <span className="truncate">
              {item.assignees.map((a) => a.fullName).join(', ')}
            </span>
          </div>
        )}
        {item.resolutionDueAt && (
          <div
            className={cn(
              'flex items-center gap-1.5',
              isOverdue ? 'text-red-600 font-medium' : 'text-stone-500'
            )}
          >
            <Clock className="h-3 w-3 shrink-0" />
            <span>SLA: {formatTicketDateTime(item.resolutionDueAt)}</span>
          </div>
        )}
      </div>
    </button>
  );
}

export function TicketsBoardView({
  board,
  loading,
  error,
  onRefresh,
  onTicketClick,
}: TicketsBoardViewProps) {
  const { t } = useLanguage();
  const totalCount = BOARD_COLUMNS.reduce(
    (sum, col) => sum + (board[col.status]?.length ?? 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-stone-900">
            {t('opsTickets.boardTitlePrefix', 'Bảng Kanban theo trạng thái')} ({totalCount} {t('opsTickets.ticketsCountSuffix', 'phiếu')})
          </h2>
          <p className="text-xs text-stone-500">
            {t('opsTickets.boardSubtitle', 'Nhấn vào từng thẻ phiếu để xem chi tiết, nhận việc, xử lý hoặc xét duyệt mở lại.')}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/60 bg-white/60 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-white transition disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {t('opsTickets.refreshBoard', 'Làm mới bảng')}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && totalCount === 0 ? (
        <div className="flex gap-3.5 overflow-x-auto pb-3 items-start">
          {BOARD_COLUMNS.map((col) => (
            <div
              key={col.status}
              className="w-[272px] sm:w-[285px] xl:flex-1 xl:min-w-[245px] shrink-0 rounded-2xl border border-white/50 bg-white/35 p-3 space-y-3 animate-pulse"
            >
              <div className="h-10 rounded-xl bg-white/60" />
              <div className="h-28 rounded-xl bg-white/50" />
              <div className="h-24 rounded-xl bg-white/40" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex gap-3.5 overflow-x-auto pb-3 items-start">
          {BOARD_COLUMNS.map((col) => {
            const items = board[col.status] ?? [];
            const Icon = col.icon;

            return (
              <div
                key={col.status}
                className={cn(
                  'w-[272px] sm:w-[285px] xl:flex-1 xl:min-w-[245px] shrink-0 rounded-2xl border border-white/55 border-t-4 bg-white/35 backdrop-blur-sm overflow-hidden flex flex-col max-h-[70vh]',
                  col.accentClass
                )}
              >
                <div className={cn('px-3.5 py-3 border-b border-white/50', col.headerBg)}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="h-4 w-4 text-stone-700 shrink-0" />
                      <h3 className="text-sm font-semibold text-stone-900 truncate">
                        {t(col.labelKey, col.defaultLabel)}
                      </h3>
                    </div>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-bold shrink-0',
                        col.countClass
                      )}
                    >
                      {items.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-stone-500 truncate">
                    {t(col.subtitleKey, col.defaultSubtitle)}
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 overscroll-contain">
                  {items.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-stone-300/80 bg-white/30 px-3 py-8 text-center text-xs text-stone-400">
                      {t('opsTickets.emptyColumn', 'Không có phiếu nào')}
                    </div>
                  ) : (
                    items.map((item) => (
                      <BoardCard
                        key={item.id}
                        item={item}
                        onClick={() => onTicketClick(item.id)}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
