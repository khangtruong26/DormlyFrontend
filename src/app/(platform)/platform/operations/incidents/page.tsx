"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Clock,
  Link2,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/app/(auth)/context/auth-context";
import { useLanguage } from "@/i18n/LanguageContext";
import { formatTicketDateTime } from "@/lib/ticketUtils";
import {
  INCIDENT_SEVERITY_BADGE,
  INCIDENT_STATUS_BADGE,
  getIncidentSeverityLabel,
  getIncidentStatusLabel,
  getIncidentTypeLabel,
} from "@/lib/incidentUtils";
import type { IncidentStatus, IncidentType } from "@/types/incident";
import { useIncidents } from "./hooks/useIncidents";
import { CreateIncidentModal } from "./_components/CreateIncidentModal";
import { IncidentDetailDrawer } from "./_components/IncidentDetailDrawer";

const STATUS_VALUES: IncidentStatus[] = [
  "INVESTIGATING",
  "IN_PROGRESS",
  "RESTORED",
  "CANCELLED",
];

export default function PlatformIncidentsPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();

  const normalizedRoles = useMemo(
    () => (user?.roles || []).map((r) => r.replace(/^ROLE_/i, "").toUpperCase()),
    [user?.roles]
  );
  const isOperator =
    normalizedRoles.includes("ADMIN") || normalizedRoles.includes("STAFF");

  const {
    filters,
    updateFilters,
    incidents,
    totalElements,
    totalPages,
    owners,
    nodes,
    loading,
    error,
    refetch,
  } = useIncidents(isOperator);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!isOperator) {
    return (
      <div className="rounded-3xl border border-white/60 bg-[#ebe4d8]/80 p-8 text-center text-stone-800 shadow-lg">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
        <h1 className="mt-3 text-xl font-semibold">
          {t("opsIncidents.noPermissionTitle", "Không có quyền vận hành sự cố")}
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          {t("opsIncidents.noPermissionDesc", "Vai trò Quản lý (Manager) chỉ được xem tổng hợp KPI sự cố tại trang Phân tích.")}
        </p>
        <Link
          href="/platform/analytics/insights?tab=incidents"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#2f2a24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#40382f]"
        >
          <BarChart3 className="h-4 w-4" />
          {t("opsIncidents.viewIncidentKpi", "Xem KPI Sự cố")}
        </Link>
      </div>
    );
  }

  const toggleStatusFilter = (status: IncidentStatus) => {
    const current = filters.status ?? [];
    const next = current.includes(status)
      ? current.filter((s) => s !== status)
      : [...current, status];
    updateFilters({ status: next.length > 0 ? next : undefined });
  };

  return (
    <div className="relative min-h-[calc(100dvh-8rem)] rounded-[2rem] border border-white/55 bg-[#ebe4d8] p-5 sm:p-7 text-[#26231f] shadow-[0_30px_80px_-55px_rgba(38,35,31,0.72)] space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/40 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-stone-600">
            <Zap className="h-3.5 w-3.5 text-[#c3a26c]" />
            {t("platform.operations", "Operations")}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#28241f]">
            {t("platform.incidents", "Sự cố hệ thống")}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            {t("opsIncidents.subtitle", "Điều phối sự cố Điện, Nước, Wi-Fi theo khu vực và đồng bộ thông báo cư dân.")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/platform/analytics/insights?tab=incidents"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/70 bg-white/70 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-white transition"
          >
            <BarChart3 className="h-4 w-4 text-[#c3a26c]" />
            {t("opsIncidents.kpiLink", "Chỉ số KPI Sự cố")}
          </Link>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/70 bg-white/70 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-white transition"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            {t("opsIncidents.refresh", "Làm mới")}
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f2a24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#40382f] transition"
          >
            <Plus className="h-4 w-4" />
            {t("opsIncidents.createNew", "Tạo sự cố mới")}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-white/60 bg-white/55 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-600 mr-1">
            {t("opsIncidents.statusLabel", "Trạng thái:")}
          </span>
          {STATUS_VALUES.map((statusValue) => {
            const active = filters.status?.includes(statusValue) ?? false;
            return (
              <button
                key={statusValue}
                type="button"
                onClick={() => toggleStatusFilter(statusValue)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition whitespace-nowrap",
                  active
                    ? "border-[#2f2a24] bg-[#2f2a24] text-white"
                    : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                )}
              >
                {getIncidentStatusLabel(statusValue, language)}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={filters.type ?? ""}
            onChange={(e) =>
              updateFilters({
                type: (e.target.value as IncidentType) || undefined,
              })
            }
            className="h-9 rounded-xl border border-stone-300 bg-white px-3 text-xs"
          >
            <option value="">{t("opsIncidents.allTypes", "Tất cả loại sự cố")}</option>
            <option value="ELECTRICITY">{t("opsIncidents.typeElectricity", "Điện")}</option>
            <option value="WATER">{t("opsIncidents.typeWater", "Nước")}</option>
            <option value="WIFI">{t("opsIncidents.typeWifi", "Wi-Fi")}</option>
          </select>

          <select
            value={filters.areaNodeId ?? ""}
            onChange={(e) =>
              updateFilters({ areaNodeId: e.target.value || undefined })
            }
            className="h-9 rounded-xl border border-stone-300 bg-white px-3 text-xs"
          >
            <option value="">{t("opsIncidents.allAreas", "Tất cả khu vực")}</option>
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>

          <select
            value={filters.ownerId ?? ""}
            onChange={(e) =>
              updateFilters({ ownerId: e.target.value || undefined })
            }
            className="h-9 rounded-xl border border-stone-300 bg-white px-3 text-xs"
          >
            <option value="">{t("opsIncidents.allOwners", "Tất cả người phụ trách")}</option>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>
                {o.fullName}
              </option>
            ))}
          </select>

          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-xs font-medium text-stone-700 whitespace-nowrap">
            <input
              type="checkbox"
              checked={Boolean(filters.updateOverdue)}
              onChange={(e) =>
                updateFilters({
                  updateOverdue: e.target.checked ? true : undefined,
                })
              }
              className="accent-red-600 shrink-0"
            />
            <span className="truncate">{t("opsIncidents.onlyOverdue", "Chỉ hiện sự cố quá hạn cập nhật")}</span>
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* List */}
      {loading && incidents.length === 0 ? (
        <div className="flex items-center justify-center rounded-2xl border border-white/60 bg-white/60 py-16 text-sm text-stone-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#c3a26c]" />
          {t("opsIncidents.loadingList", "Đang tải danh sách sự cố...")}
        </div>
      ) : incidents.length === 0 ? (
        <div className="rounded-2xl border border-white/60 bg-white/60 py-16 text-center text-sm text-stone-500">
          {t("opsIncidents.emptyList", "Không có sự cố nào phù hợp bộ lọc.")}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-xs font-medium text-stone-600">
            {t("opsIncidents.totalCountPrefix", "Tổng cộng")} {totalElements} {t("opsIncidents.totalCountSuffix", "sự cố")}
          </div>
          {incidents.map((inc) => (
            <button
              key={inc.id}
              type="button"
              onClick={() => setSelectedId(inc.id)}
              className="w-full text-left rounded-2xl border border-white/70 bg-white/80 p-4 shadow-xs transition hover:border-[#c3a26c] hover:bg-white"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-stone-900 px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap">
                      {inc.code}
                    </span>
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700 whitespace-nowrap">
                      {getIncidentTypeLabel(inc.type, language)}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
                        INCIDENT_STATUS_BADGE[inc.status]
                      )}
                    >
                      {getIncidentStatusLabel(inc.status, language)}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
                        INCIDENT_SEVERITY_BADGE[inc.severity]
                      )}
                    >
                      {getIncidentSeverityLabel(inc.severity, language)}
                    </span>
                    {inc.updateOverdue && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white whitespace-nowrap">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        {t("opsIncidents.overdueBadge", "Quá hạn cập nhật")}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-stone-900 break-words">
                    {inc.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                      {inc.areas.map((a) => a.name).join(", ") || "—"}
                    </span>
                    <span>
                      {t("opsIncidents.assigneeLabel", "Phụ trách:")}{" "}
                      <strong className="text-stone-800">
                        {inc.owner?.fullName || t("opsIncidents.unassigned", "Chưa gán")}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Link2 className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                      {inc.linkedTicketCount} {t("opsIncidents.linkedTicketsSuffix", "phiếu liên kết")}
                    </span>
                  </div>
                </div>

                <div className="sm:text-right text-xs text-stone-500 space-y-1 shrink-0 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1 font-medium text-stone-700">
                    <Clock className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                    {t("opsIncidents.nextUpdateLabel", "Hẹn cập nhật:")} {formatTicketDateTime(inc.nextUpdateDueAt)}
                  </div>
                  <div>{t("opsIncidents.createdAtLabel", "Khởi tạo:")} {formatTicketDateTime(inc.createdAt)}</div>
                </div>
              </div>
            </button>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 pt-2 text-xs">
              <button
                type="button"
                disabled={(filters.page ?? 0) === 0}
                onClick={() =>
                  updateFilters({ page: Math.max(0, (filters.page ?? 0) - 1) })
                }
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 disabled:opacity-40"
              >
                {t("opsIncidents.prevPage", "Trang trước")}
              </button>
              <span>
                {t("opsIncidents.pageOf", "Trang")} {(filters.page ?? 0) + 1}/{totalPages}
              </span>
              <button
                type="button"
                disabled={(filters.page ?? 0) + 1 >= totalPages}
                onClick={() => updateFilters({ page: (filters.page ?? 0) + 1 })}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 disabled:opacity-40"
              >
                {t("opsIncidents.nextPage", "Trang sau")}
              </button>
            </div>
          )}
        </div>
      )}

      <CreateIncidentModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        owners={owners}
        nodes={nodes}
        onCreated={() => void refetch()}
      />

      <IncidentDetailDrawer
        incidentId={selectedId}
        onClose={() => setSelectedId(null)}
        owners={owners}
        nodes={nodes}
        onMutated={() => void refetch()}
      />
    </div>
  );
}
