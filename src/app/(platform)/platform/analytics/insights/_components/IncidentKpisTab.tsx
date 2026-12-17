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
  hoChiMinhDateToUtcIso,
  isoUtcToLocalDateTimeInput,
  localDateTimeInputToIsoUtc,
} from "@/lib/incidentUtils";
import type {
  IncidentDeliveryChannel,
  IncidentDeliveryStatus,
  IncidentMetricType,
  IncidentStatus,
  IncidentType,
} from "@/types/incident";
import { useIncidentMetrics } from "./useIncidentMetrics";
import { useLanguage } from "@/i18n/LanguageContext";

interface IncidentKpisTabProps {
  canViewRecords: boolean;
}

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
  const { t, language } = useLanguage();

  const formatDuration = (seconds?: number | null): string => {
    if (seconds === null || seconds === undefined || Number.isNaN(seconds)) {
      return t("platformAnalytics.insufficientData", "Insufficient data.");
    }
    if (seconds < 60) {
      return `${Math.round(seconds)} ${t("platformAnalytics.secUnit", "sec")}`;
    }
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) {
      return `${minutes} ${t("platformAnalytics.minUnit", "min")}`;
    }
    const hours = Math.floor(minutes / 60);
    const remMinutes = minutes % 60;
    const hrLabel = t("platformAnalytics.hrUnit", "hr");
    const minLabel = t("platformAnalytics.minUnit", "min");
    return remMinutes > 0 ? `${hours} ${hrLabel} ${remMinutes} ${minLabel}` : `${hours} ${hrLabel}`;
  };

  const channelLabel: Record<IncidentDeliveryChannel, string> = {
    IN_APP: t("platformAnalytics.channelInApp", "In-App"),
    EMAIL: t("platformAnalytics.channelEmail", "Email"),
  };

  const deliveryStatusLabel: Record<IncidentDeliveryStatus, string> = {
    PENDING: t("platformAnalytics.deliveryPending", "Pending"),
    SENDING: t("platformAnalytics.deliverySending", "Sending"),
    SENT: t("platformAnalytics.deliverySent", "Sent"),
    RETRY_SCHEDULED: t("platformAnalytics.deliveryRetryScheduled", "Retry Scheduled"),
    FAILED: t("platformAnalytics.deliveryFailed", "Failed"),
    SKIPPED: t("platformAnalytics.deliverySkipped", "Skipped"),
  };

  const incidentStatusLabel: Record<IncidentStatus, string> = {
    INVESTIGATING: t("platformAnalytics.statusInvestigating", "Investigating"),
    IN_PROGRESS: t("platformAnalytics.statusInProgress", "In Progress"),
    RESTORED: t("platformAnalytics.statusRestored", "Restored"),
    CANCELLED: t("platformAnalytics.statusCancelled", "Cancelled"),
  };

  const METRIC_OPTIONS: { value: IncidentMetricType; label: string }[] = [
    { value: "FIRST_NOTICE", label: t("platformAnalytics.metricFirstNotice", "Detection → First Notice") },
    { value: "CREATED_TO_FIRST_NOTICE", label: t("platformAnalytics.metricCreatedToFirstNotice", "Created → First Notice") },
    { value: "FIRST_TICKET_TO_NOTICE", label: t("platformAnalytics.metricFirstTicketToNotice", "First Ticket → Notice") },
    { value: "UPDATE_PROMISES", label: t("platformAnalytics.metricUpdatePromises", "Update Promises") },
    { value: "RESTORE", label: t("platformAnalytics.metricRestore", "Restore Time") },
  ];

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
              {t("platformAnalytics.incidentKpisTitle", "System Incident KPIs")}
            </h2>
            <p className="text-xs text-stone-500">
              {metrics?.asOf
                ? `${t("platformAnalytics.cutoffPrefix", "Cutoff:")} ${formatTicketDateTime(metrics.asOf)} (Asia/Ho_Chi_Minh)`
                : t("platformAnalytics.incidentKpisSubtitle", "Measure response times, update promises, and resident reach.")}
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
            {t("platformAnalytics.refreshMetrics", "Refresh Metrics")}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-stone-500">
              {t("platformAnalytics.fromDateUtc7", "From Date (UTC+7)")}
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
              {t("platformAnalytics.toDateUtc7", "To Date (UTC+7)")}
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
              {t("platformAnalytics.cutoffAsOf", "Cutoff (asOf)")}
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
              {t("platformAnalytics.incidentTypeLabel", "Incident Type")}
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
              <option value="">{t("platformAnalytics.allTypes", "All types")}</option>
              <option value="ELECTRICITY">{t("platformAnalytics.typeElectricity", "Electricity")}</option>
              <option value="WATER">{t("platformAnalytics.typeWater", "Water")}</option>
              <option value="WIFI">{t("platformAnalytics.typeWifi", "Wi-Fi")}</option>
            </select>
          </div>
          {canViewRecords && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-stone-500">
                {t("platformAnalytics.areaLabel", "Area")}
              </label>
              <select
                value={params.areaNodeId ?? ""}
                onChange={(e) =>
                  updateFilters({ areaNodeId: e.target.value || undefined })
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="">{t("platformAnalytics.allAreas", "All areas")}</option>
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
          {t("platformAnalytics.calculatingIncidentKpis", "Calculating incident KPIs...")}
        </div>
      ) : metrics ? (
        <>
          {/* Row 1: Cohort & Duration KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <div className="flex flex-col justify-between rounded-2xl border border-white/60 bg-white/75 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Zap className="h-3.5 w-3.5 shrink-0 text-[#c3a26c]" />
                <span>{t("platformAnalytics.totalIncidentsInPeriod", "Total Incidents in Period")}</span>
              </div>
              <p className="text-2xl font-semibold font-mono tabular-nums text-stone-900">
                {metrics.incidentCount}
              </p>
              <p className="text-[11px] text-stone-500">
                {t("platformAnalytics.cancelledExcluded", "Cancelled (excluded from KPI):")} {metrics.cancelledCount}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-white/60 bg-white/75 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Clock className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                <span>{t("platformAnalytics.metricFirstNotice", "Detection → First Notice")}</span>
              </div>
              <p
                className={cn(
                  metrics.firstNotice.medianSeconds === null ||
                    metrics.firstNotice.medianSeconds === undefined ||
                    Number.isNaN(metrics.firstNotice.medianSeconds)
                    ? "text-sm font-medium text-stone-500 leading-snug"
                    : "text-xl font-semibold font-mono tabular-nums text-stone-900"
                )}
              >
                {formatDuration(metrics.firstNotice.medianSeconds)}
              </p>
              <p className="text-[11px] text-stone-500">
                {metrics.firstNotice.sampleCount} {t("platformAnalytics.samplesUnit", "samples")}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-white/60 bg-white/75 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <span>{t("platformAnalytics.metricCreatedToFirstNotice", "Created → First Notice")}</span>
              </div>
              <p
                className={cn(
                  metrics.createdToFirstNotice.medianSeconds === null ||
                    metrics.createdToFirstNotice.medianSeconds === undefined ||
                    Number.isNaN(metrics.createdToFirstNotice.medianSeconds)
                    ? "text-sm font-medium text-stone-500 leading-snug"
                    : "text-xl font-semibold font-mono tabular-nums text-stone-900"
                )}
              >
                {formatDuration(
                  metrics.createdToFirstNotice.medianSeconds
                )}
              </p>
              <p className="text-[11px] text-stone-500">
                {metrics.createdToFirstNotice.sampleCount} {t("platformAnalytics.samplesUnit", "samples")}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-white/60 bg-white/75 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>{t("platformAnalytics.metricFirstTicketToNotice", "First Ticket → Notice")}</span>
              </div>
              <p
                className={cn(
                  metrics.firstTicketToNotice.medianSeconds === null ||
                    metrics.firstTicketToNotice.medianSeconds === undefined ||
                    Number.isNaN(metrics.firstTicketToNotice.medianSeconds)
                    ? "text-sm font-medium text-stone-500 leading-snug"
                    : "text-xl font-semibold font-mono tabular-nums text-stone-900"
                )}
              >
                {formatDuration(
                  metrics.firstTicketToNotice.medianSeconds
                )}
              </p>
              <p className="text-[11px] text-stone-500">
                {metrics.firstTicketToNotice.sampleCount} {t("platformAnalytics.samplesUnit", "samples")}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-white/60 bg-white/75 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Clock className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{t("platformAnalytics.metricRestore", "Restore Time")}</span>
              </div>
              <p
                className={cn(
                  metrics.restore.medianSeconds === null ||
                    metrics.restore.medianSeconds === undefined ||
                    Number.isNaN(metrics.restore.medianSeconds)
                    ? "text-sm font-medium text-stone-500 leading-snug"
                    : "text-xl font-semibold font-mono tabular-nums text-stone-900"
                )}
              >
                {formatDuration(metrics.restore.medianSeconds)}
              </p>
              <p className="text-[11px] text-stone-500">
                {metrics.restore.sampleCount} {t("platformAnalytics.samplesUnit", "samples")}
              </p>
            </div>
          </div>

          {/* Row 2: Update Promises & 3 Separately Labeled Resident Counts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/60 bg-white/75 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <ShieldCheck className="h-4 w-4 text-[#c3a26c]" />
                  {t("platformAnalytics.updatePromisesOnTime", "On-time Update Promises")}
                </div>
                <span className="font-mono text-xs text-stone-500">
                  {metrics.updatePromises.met} /{" "}
                  {metrics.updatePromises.eligibleCount} {t("platformAnalytics.metCountSuffix", "met")}
                </span>
              </div>
              <p
                className={cn(
                  metrics.updatePromises.rate === null ||
                    metrics.updatePromises.rate === undefined
                    ? "text-sm font-medium text-stone-500 leading-snug"
                    : "text-3xl font-semibold font-mono tabular-nums text-stone-900"
                )}
              >
                {formatPercentRate(metrics.updatePromises.rate, language)}
              </p>
              <div className="flex gap-4 text-xs text-stone-600">
                <span>
                  {t("platformAnalytics.onTimeLabel", "On time:")} <strong>{metrics.updatePromises.met}</strong>
                </span>
                <span>
                  {t("platformAnalytics.lateOverdueLabel", "Late / Overdue:")}{" "}
                  <strong className="text-red-600">
                    {metrics.updatePromises.missed}
                  </strong>
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/75 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-stone-900">
                {t("platformAnalytics.residentReachTitle", "Resident Reach & Scope (3 Separate Metrics)")}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <Users className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{t("platformAnalytics.affectedResidentsLabel", "Affected Residents")}</span>
                  </div>
                  <p
                    className={cn(
                      "mt-1",
                      metrics.affectedResidentCount === null ||
                        metrics.affectedResidentCount === undefined
                        ? "text-sm font-medium text-stone-500 leading-snug"
                        : "text-xl font-semibold font-mono tabular-nums text-stone-900"
                    )}
                  >
                    {metrics.affectedResidentCount === null ||
                    metrics.affectedResidentCount === undefined
                      ? t("platformAnalytics.insufficientData", "Insufficient data.")
                      : metrics.affectedResidentCount}
                  </p>
                  <p className="text-[10px] text-stone-400">
                    {metrics.affectedResidentSampleCount} {t("platformAnalytics.incidentsWithSnapshot", "incidents with snapshot")}
                  </p>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <Bell className="h-3.5 w-3.5 text-sky-600" />
                    {t("platformAnalytics.notifiedResidentsLabel", "Notified Residents")}
                  </div>
                  <p className="mt-1 text-xl font-semibold font-mono text-stone-900">
                    {metrics.notifiedResidentCount}
                  </p>
                  <p className="text-[10px] text-stone-400">
                    {t("platformAnalytics.uniqueAccounts", "Unique accounts")}
                  </p>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <Eye className="h-3.5 w-3.5 text-emerald-600" />
                    {t("platformAnalytics.readResidentsLabel", "Residents Who Read")}
                  </div>
                  <p className="mt-1 text-xl font-semibold font-mono text-stone-900">
                    {metrics.readResidentCount}
                  </p>
                  <p className="text-[10px] text-stone-400">
                    {t("platformAnalytics.markedReadBeforeCutoff", "Marked read before cutoff")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Notices Breakdown */}
          <div className="rounded-2xl border border-white/60 bg-white/75 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-stone-900">
              {t("platformAnalytics.noticesBreakdownTitle", "Notices Sent by Channel & Status")}
            </h3>
            {metrics.notices.length === 0 ? (
              <p className="text-xs text-stone-500">{t("platformAnalytics.noNoticesYet", "No notices sent yet.")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 text-stone-500">
                    <tr>
                      <th className="py-2 pr-4">{t("platformAnalytics.colChannel", "Channel")}</th>
                      <th className="py-2 pr-4">{t("platformAnalytics.colStatus", "Status")}</th>
                      <th className="py-2">{t("platformAnalytics.colCount", "Count")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {metrics.notices.map((n, idx) => (
                      <tr key={`${n.channel}-${n.status}-${idx}`}>
                        <td className="py-2 pr-4 font-medium">
                          {channelLabel[n.channel] ?? n.channel}
                        </td>
                        <td className="py-2 pr-4">
                          {deliveryStatusLabel[n.status] ?? n.status}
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
                    "whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition",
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
                {t("platformAnalytics.noReconciliationRecords", "No reconciliation records for the current filter.")}
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-2.5">{t("platformAnalytics.colIncidentCode", "Incident Code")}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{t("platformAnalytics.colStatus", "Status")}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{t("platformAnalytics.colStartAt", "Start")}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{t("platformAnalytics.colEndOrDue", "End / Due")}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{t("platformAnalytics.colMeasuredValue", "Measured Value")}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{t("platformAnalytics.colAffectedResidents", "Affected Residents")}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{t("platformAnalytics.colResult", "Result")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {records.map((rec, idx) => (
                    <tr key={`${rec.incidentId}-${rec.updateId ?? idx}`}>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-stone-900">
                        {rec.code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        {incidentStatusLabel[rec.status] ?? rec.status}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">
                        {formatTicketDateTime(rec.startAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-stone-600">
                        {formatTicketDateTime(rec.endAt || rec.dueAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold">
                        {formatDuration(rec.seconds)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono">
                        {rec.affectedResidentCount ?? t("platformAnalytics.insufficientData", "Insufficient data.")}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium",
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
                {t("platformAnalytics.prevPage", "Prev")}
              </button>
              <span>
                {t("platformAnalytics.pageLabel", "Page")} {recordsPage + 1}/{recordsTotalPages}
              </span>
              <button
                type="button"
                disabled={recordsPage + 1 >= recordsTotalPages}
                onClick={() => setRecordsPage((p) => p + 1)}
                className="rounded border bg-white px-2.5 py-1 disabled:opacity-40"
              >
                {t("platformAnalytics.nextPage", "Next")}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
