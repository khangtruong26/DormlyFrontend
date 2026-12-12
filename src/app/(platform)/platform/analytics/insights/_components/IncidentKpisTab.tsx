"use client";

import {
  Bell,
  Clock,
  Eye,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPercentRate, formatTicketDateTime } from "@/lib/ticketUtils";
import {
  formatDurationSeconds,
  hoChiMinhDateToUtcIso,
  INCIDENT_DELIVERY_CHANNEL_LABEL,
  INCIDENT_DELIVERY_STATUS_LABEL,
  INCIDENT_STATUS_LABEL,
  isoUtcToLocalDateTimeInput,
  localDateTimeInputToIsoUtc,
} from "@/lib/incidentUtils";
import type { IncidentMetricType, IncidentType } from "@/types/incident";
import { useIncidentMetrics } from "./useIncidentMetrics";

interface IncidentKpisTabProps {
  canViewRecords: boolean;
}

const METRIC_OPTIONS: { value: IncidentMetricType; label: string }[] = [
  { value: "FIRST_NOTICE", label: "Phát hiện → Thông báo đầu" },
  { value: "CREATED_TO_FIRST_NOTICE", label: "Tạo → Thông báo đầu" },
  { value: "FIRST_TICKET_TO_NOTICE", label: "Ticket đầu → Thông báo" },
  { value: "UPDATE_PROMISES", label: "Cam kết cập nhật" },
  { value: "RESTORE", label: "Thời gian khôi phục" },
];

function toHoChiMinhDateInput(iso?: string, isExclusiveEnd = false): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (isExclusiveEnd) {
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(d);
}

export function IncidentKpisTab({ canViewRecords }: IncidentKpisTabProps) {
  const {
    params,
    updateFilters,
    selectedMetric,
    selectMetric,
    metrics,
    records,
    recordsPage,
    setRecordsPage,
    recordsTotalPages,
    nodes,
    loading,
    recordsLoading,
    error,
    refetch,
  } = useIncidentMetrics(canViewRecords);

  const maxAsOfInput = isoUtcToLocalDateTimeInput(new Date().toISOString());

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-white/60 bg-white/60 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Chỉ số KPI Sự cố hệ thống
            </h2>
            <p className="text-xs text-stone-500">
              {metrics?.asOf
                ? `Mốc cutoff: ${formatTicketDateTime(metrics.asOf)} (Asia/Ho_Chi_Minh)`
                : "Đo lường thời gian phản ứng, cam kết cập nhật và phạm vi cư dân."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Cập nhật số liệu
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-stone-500">
              Từ ngày (UTC+7)
            </label>
            <input
              type="date"
              value={toHoChiMinhDateInput(params.from, false)}
              onChange={(e) => {
                const iso = hoChiMinhDateToUtcIso(e.target.value, false);
                if (iso) updateFilters({ from: iso });
              }}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-stone-500">
              Đến ngày (UTC+7)
            </label>
            <input
              type="date"
              value={toHoChiMinhDateInput(params.to, true)}
              onChange={(e) => {
                const iso = hoChiMinhDateToUtcIso(e.target.value, true);
                if (iso) updateFilters({ to: iso });
              }}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-stone-500">
              Mốc cutoff (asOf)
            </label>
            <input
              type="datetime-local"
              max={maxAsOfInput}
              value={isoUtcToLocalDateTimeInput(params.asOf)}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  updateFilters({ asOf: undefined });
                  return;
                }
                const iso = localDateTimeInputToIsoUtc(val);
                if (new Date(iso).getTime() > Date.now()) return;
                updateFilters({ asOf: iso });
              }}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-stone-500">
              Loại sự cố
            </label>
            <select
              value={params.type ?? ""}
              onChange={(e) =>
                updateFilters({
                  type: (e.target.value as IncidentType) || undefined,
                })
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="">Tất cả loại</option>
              <option value="ELECTRICITY">Điện</option>
              <option value="WATER">Nước</option>
              <option value="WIFI">Wi-Fi</option>
            </select>
          </div>
          {canViewRecords && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-500">
                Khu vực
              </label>
              <select
                value={params.areaNodeId ?? ""}
                onChange={(e) =>
                  updateFilters({ areaNodeId: e.target.value || undefined })
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="">Tất cả khu vực</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading && !metrics ? (
        <div className="flex items-center justify-center py-16 text-sm text-stone-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#c3a26c]" />
          Đang tính toán chỉ số KPI sự cố...
        </div>
      ) : metrics ? (
        <>
          {/* Row 1: Cohort & Duration KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-white/60 bg-white/75 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Zap className="h-3.5 w-3.5 text-[#c3a26c]" />
                Tổng sự cố trong kỳ
              </div>
              <p className="text-2xl font-semibold font-mono text-stone-900">
                {metrics.incidentCount}
              </p>
              <p className="text-[11px] text-stone-500">
                Đã hủy (loại trừ KPI): {metrics.cancelledCount}
              </p>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/75 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Clock className="h-3.5 w-3.5 text-sky-600" />
                Phát hiện → Thông báo đầu
              </div>
              <p className="text-xl font-semibold font-mono text-stone-900">
                {formatDurationSeconds(metrics.firstNotice.medianSeconds)}
              </p>
              <p className="text-[11px] text-stone-500">
                {metrics.firstNotice.sampleCount} mẫu đo
              </p>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/75 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
                Tạo → Thông báo đầu
              </div>
              <p className="text-xl font-semibold font-mono text-stone-900">
                {formatDurationSeconds(
                  metrics.createdToFirstNotice.medianSeconds
                )}
              </p>
              <p className="text-[11px] text-stone-500">
                {metrics.createdToFirstNotice.sampleCount} mẫu đo
              </p>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/75 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                Ticket đầu → Thông báo
              </div>
              <p className="text-xl font-semibold font-mono text-stone-900">
                {formatDurationSeconds(
                  metrics.firstTicketToNotice.medianSeconds
                )}
              </p>
              <p className="text-[11px] text-stone-500">
                {metrics.firstTicketToNotice.sampleCount} mẫu đo
              </p>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/75 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Clock className="h-3.5 w-3.5 text-emerald-600" />
                Thời gian khôi phục
              </div>
              <p className="text-xl font-semibold font-mono text-stone-900">
                {formatDurationSeconds(metrics.restore.medianSeconds)}
              </p>
              <p className="text-[11px] text-stone-500">
                {metrics.restore.sampleCount} mẫu đo
              </p>
            </div>
          </div>

          {/* Row 2: Update Promises & 3 Separately Labeled Resident Counts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/60 bg-white/75 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <ShieldCheck className="h-4 w-4 text-[#c3a26c]" />
                  Cam kết cập nhật đúng hẹn
                </div>
                <span className="font-mono text-xs text-stone-500">
                  {metrics.updatePromises.met} /{" "}
                  {metrics.updatePromises.eligibleCount} lượt đạt
                </span>
              </div>
              <p className="text-3xl font-semibold font-mono text-stone-900">
                {formatPercentRate(metrics.updatePromises.rate)}
              </p>
              <div className="flex gap-4 text-xs text-stone-600">
                <span>
                  Đúng hẹn: <strong>{metrics.updatePromises.met}</strong>
                </span>
                <span>
                  Trễ / Quá hạn:{" "}
                  <strong className="text-red-600">
                    {metrics.updatePromises.missed}
                  </strong>
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/75 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-stone-900">
                Phạm vi & Tiếp cận cư dân (3 chỉ số tách biệt)
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <Users className="h-3.5 w-3.5 text-amber-600" />
                    Cư dân bị ảnh hưởng
                  </div>
                  <p className="mt-1 text-xl font-semibold font-mono text-stone-900">
                    {metrics.affectedResidentCount === null ||
                    metrics.affectedResidentCount === undefined
                      ? "Chưa đủ dữ liệu."
                      : metrics.affectedResidentCount}
                  </p>
                  <p className="text-[10px] text-stone-400">
                    {metrics.affectedResidentSampleCount} sự cố có snapshot
                  </p>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <Bell className="h-3.5 w-3.5 text-sky-600" />
                    Cư dân đã nhận thông báo
                  </div>
                  <p className="mt-1 text-xl font-semibold font-mono text-stone-900">
                    {metrics.notifiedResidentCount}
                  </p>
                  <p className="text-[10px] text-stone-400">
                    Tài khoản duy nhất
                  </p>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <Eye className="h-3.5 w-3.5 text-emerald-600" />
                    Cư dân đã đọc
                  </div>
                  <p className="mt-1 text-xl font-semibold font-mono text-stone-900">
                    {metrics.readResidentCount}
                  </p>
                  <p className="text-[10px] text-stone-400">
                    Đánh dấu đã đọc trước cutoff
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Notices Breakdown */}
          <div className="rounded-2xl border border-white/60 bg-white/75 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-stone-900">
              Tổng hợp lượt gửi thông báo theo kênh & trạng thái
            </h3>
            {metrics.notices.length === 0 ? (
              <p className="text-xs text-stone-500">Chưa có thông báo nào.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 text-stone-500">
                    <tr>
                      <th className="py-2 pr-4">Kênh gửi</th>
                      <th className="py-2 pr-4">Trạng thái</th>
                      <th className="py-2">Số lượng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {metrics.notices.map((n, idx) => (
                      <tr key={`${n.channel}-${n.status}-${idx}`}>
                        <td className="py-2 pr-4 font-medium">
                          {INCIDENT_DELIVERY_CHANNEL_LABEL[n.channel]}
                        </td>
                        <td className="py-2 pr-4">
                          {INCIDENT_DELIVERY_STATUS_LABEL[n.status]}
                        </td>
                        <td className="py-2 font-mono font-semibold">
                          {n.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}

      {/* Drill-down Records (Admin & Staff ONLY) */}
      {canViewRecords && (
        <div className="rounded-2xl border border-white/60 bg-white/75 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-stone-200/70">
            <div className="flex flex-wrap gap-2">
              {METRIC_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => selectMetric(opt.value)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition",
                    selectedMetric === opt.value
                      ? "border-[#2f2a24] bg-[#2f2a24] text-white"
                      : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {recordsLoading && (
              <Loader2 className="h-4 w-4 animate-spin text-[#c3a26c]" />
            )}
          </div>

          <div className="overflow-x-auto">
            {records.length === 0 && !recordsLoading ? (
              <div className="py-10 text-center text-xs text-stone-500">
                Chưa có bản ghi đối soát cho bộ lọc hiện tại.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
                  <tr>
                    <th className="px-4 py-2.5">Mã sự cố</th>
                    <th className="px-4 py-2.5">Trạng thái</th>
                    <th className="px-4 py-2.5">Bắt đầu</th>
                    <th className="px-4 py-2.5">Kết thúc / Hẹn</th>
                    <th className="px-4 py-2.5">Giá trị đo</th>
                    <th className="px-4 py-2.5">Cư dân ảnh hưởng</th>
                    <th className="px-4 py-2.5">Kết quả</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {records.map((rec, idx) => (
                    <tr key={`${rec.incidentId}-${rec.updateId ?? idx}`}>
                      <td className="px-4 py-2.5 font-mono font-semibold text-stone-900">
                        {rec.code}
                      </td>
                      <td className="px-4 py-2.5">
                        {INCIDENT_STATUS_LABEL[rec.status]}
                      </td>
                      <td className="px-4 py-2.5 text-stone-600">
                        {formatTicketDateTime(rec.startAt)}
                      </td>
                      <td className="px-4 py-2.5 text-stone-600">
                        {formatTicketDateTime(rec.endAt || rec.dueAt)}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-semibold">
                        {formatDurationSeconds(rec.seconds)}
                      </td>
                      <td className="px-4 py-2.5 font-mono">
                        {rec.affectedResidentCount ?? "Chưa đủ dữ liệu."}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px] font-medium",
                            rec.included
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-stone-200 text-stone-700"
                          )}
                        >
                          {rec.reason}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {recordsTotalPages > 1 && (
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-stone-200 text-xs">
              <button
                type="button"
                disabled={recordsPage === 0}
                onClick={() => setRecordsPage((p) => Math.max(0, p - 1))}
                className="rounded border bg-white px-2.5 py-1 disabled:opacity-40"
              >
                Trước
              </button>
              <span>
                Trang {recordsPage + 1}/{recordsTotalPages}
              </span>
              <button
                type="button"
                disabled={recordsPage + 1 >= recordsTotalPages}
                onClick={() => setRecordsPage((p) => p + 1)}
                className="rounded border bg-white px-2.5 py-1 disabled:opacity-40"
              >
                Sau
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
