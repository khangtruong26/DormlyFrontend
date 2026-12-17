"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Edit3,
  Link2,
  Loader2,
  MapPin,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Unlink,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/LanguageContext";
import { formatTicketDateTime } from "@/lib/ticketUtils";
import {
  INCIDENT_SEVERITY_BADGE,
  INCIDENT_STATUS_BADGE,
  getIncidentDeliveryChannelLabel,
  getIncidentDeliveryStatusLabel,
  getIncidentKindLabel,
  getIncidentSeverityLabel,
  getIncidentStatusLabel,
  getIncidentTypeLabel,
  isoUtcToLocalDateTimeInput,
  localDateTimeInputToIsoUtc,
} from "@/lib/incidentUtils";
import { ticketService } from "@/services/ticketService";
import type {
  BuildingNodeResponseDto,
  TicketSummaryResponseDto,
} from "@/types/models";
import type {
  IncidentAction,
  IncidentDeliveryChannel,
  IncidentDeliveryStatus,
  IncidentPersonDto,
  IncidentSeverity,
  IncidentStatus,
  IncidentVisibility,
} from "@/types/incident";
import { useIncidentDetail } from "../hooks/useIncidentDetail";

interface IncidentDetailDrawerProps {
  incidentId: string | null;
  onClose: () => void;
  owners: IncidentPersonDto[];
  nodes: BuildingNodeResponseDto[];
  onMutated: () => void;
}

type DrawerTab = "updates" | "tickets" | "deliveries";

export function IncidentDetailDrawer({
  incidentId,
  onClose,
  owners,
  nodes,
  onMutated,
}: IncidentDetailDrawerProps) {
  const { language, t } = useLanguage();
  const {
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
    reload,
    postUpdate,
    changeStatus,
    changeAreas,
    editDetails,
    linkTickets,
    unlinkTicket,
  } = useIncidentDetail(incidentId, onMutated);

  const [activeTab, setActiveTab] = useState<DrawerTab>("updates");

  // Update form
  const [updateVisibility, setUpdateVisibility] =
    useState<IncidentVisibility>("PUBLIC");
  const [updateMsg, setUpdateMsg] = useState("");
  const [updateNextDue, setUpdateNextDue] = useState("");
  const [updateEstRestore, setUpdateEstRestore] = useState("");
  const [updateWorkaround, setUpdateWorkaround] = useState("");

  // Status modal state
  const [statusTarget, setStatusTarget] = useState<IncidentStatus | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [statusNextDue, setStatusNextDue] = useState("");
  const [statusEstRestore, setStatusEstRestore] = useState("");
  const [statusWorkaround, setStatusWorkaround] = useState("");

  // Edit details state
  const [showEditDetails, setShowEditDetails] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editSeverity, setEditSeverity] = useState<IncidentSeverity>("MEDIUM");
  const [editOwnerId, setEditOwnerId] = useState("");
  const [editReason, setEditReason] = useState("");

  // Change areas state
  const [showChangeAreas, setShowChangeAreas] = useState(false);
  const [areaIds, setAreaIds] = useState<string[]>([]);
  const [areaMsg, setAreaMsg] = useState("");
  const [areaNextDue, setAreaNextDue] = useState("");
  const [areaEstRestore, setAreaEstRestore] = useState("");
  const [areaWorkaround, setAreaWorkaround] = useState("");

  // Ticket link state
  const [candidateTickets, setCandidateTickets] = useState<
    TicketSummaryResponseDto[]
  >([]);
  const [selectedTicketIds, setSelectedTicketIds] = useState<string[]>([]);
  const [unlinkTargetId, setUnlinkTargetId] = useState<string | null>(null);
  const [unlinkReason, setUnlinkReason] = useState("");

  useEffect(() => {
    if (!detail) return;
    const canPostPublic = detail.allowedActions?.includes("POST_UPDATE");
    setUpdateVisibility(canPostPublic ? "PUBLIC" : "INTERNAL");
    setUpdateNextDue(
      isoUtcToLocalDateTimeInput(
        detail.nextUpdateDueAt || new Date(Date.now() + 2 * 3600_000).toISOString()
      )
    );
    setUpdateEstRestore(isoUtcToLocalDateTimeInput(detail.estimatedRestoreAt));
    setUpdateWorkaround(detail.workaround || "");
    setEditTitle(detail.title);
    setEditSeverity(detail.severity);
    setEditOwnerId(detail.owner?.id || "");
    setAreaIds(detail.areas.map((a) => a.nodeId));
    setAreaNextDue(
      isoUtcToLocalDateTimeInput(
        detail.nextUpdateDueAt || new Date(Date.now() + 2 * 3600_000).toISOString()
      )
    );
    setAreaEstRestore(isoUtcToLocalDateTimeInput(detail.estimatedRestoreAt));
    setAreaWorkaround(detail.workaround || "");
  }, [detail]);

  useEffect(() => {
    if (activeTab === "tickets" && incidentId) {
      ticketService
        .listTickets({ size: 50, page: 0 })
        .then((res) => setCandidateTickets(res.content ?? []))
        .catch(() => setCandidateTickets([]));
    }
  }, [activeTab, incidentId]);

  const allowed = useMemo(
    () => new Set<IncidentAction>(detail?.allowedActions ?? []),
    [detail]
  );

  if (!incidentId) return null;

  const isOpenStatus =
    detail?.status === "INVESTIGATING" || detail?.status === "IN_PROGRESS";

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !updateMsg.trim()) return;
    const effectiveVisibility: IncidentVisibility = allowed.has("POST_UPDATE")
      ? updateVisibility
      : "INTERNAL";
    if (effectiveVisibility === "PUBLIC" && isOpenStatus && !updateNextDue) {
      toast.error(t("opsIncidents.publicUpdateNextDueError", "Cập nhật công khai cần có thời hạn cập nhật tiếp theo."));
      return;
    }
    const res = await postUpdate({
      expectedVersion: detail.version,
      visibility: effectiveVisibility,
      message: updateMsg.trim(),
      nextUpdateDueAt:
        effectiveVisibility === "PUBLIC" && updateNextDue
          ? localDateTimeInputToIsoUtc(updateNextDue)
          : null,
      estimatedRestoreAt:
        effectiveVisibility === "PUBLIC" && updateEstRestore
          ? localDateTimeInputToIsoUtc(updateEstRestore)
          : null,
      workaround:
        effectiveVisibility === "PUBLIC" ? updateWorkaround.trim() || null : null,
    });
    if (res) setUpdateMsg("");
  };

  const handleChangeStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !statusTarget || !statusMsg.trim()) return;
    const needsSchedule = statusTarget === "IN_PROGRESS";
    if (needsSchedule && !statusNextDue) {
      toast.error(t("opsIncidents.statusNextDueError", "Chuyển sang Đang khắc phục cần thời hạn cập nhật tiếp theo."));
      return;
    }
    const res = await changeStatus({
      expectedVersion: detail.version,
      targetStatus: statusTarget,
      message: statusMsg.trim(),
      nextUpdateDueAt:
        needsSchedule && statusNextDue
          ? localDateTimeInputToIsoUtc(statusNextDue)
          : null,
      estimatedRestoreAt:
        needsSchedule && statusEstRestore
          ? localDateTimeInputToIsoUtc(statusEstRestore)
          : null,
      workaround: needsSchedule ? statusWorkaround.trim() || "" : null,
    });
    if (res) {
      setStatusTarget(null);
      setStatusMsg("");
    }
  };

  const handleEditDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !editReason.trim()) {
      toast.error(t("opsIncidents.editReasonRequired", "Vui lòng nhập lý do chỉnh sửa."));
      return;
    }
    const res = await editDetails({
      expectedVersion: detail.version,
      title: editTitle.trim(),
      severity: editSeverity,
      ownerId: editOwnerId || null,
      reason: editReason.trim(),
    });
    if (res) {
      setShowEditDetails(false);
      setEditReason("");
    }
  };

  const handleChangeAreas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || areaIds.length === 0 || !areaMsg.trim()) {
      toast.error(t("opsIncidents.changeAreasRequired", "Chọn ít nhất 1 khu vực và nhập thông báo."));
      return;
    }
    if (isOpenStatus && !areaNextDue) {
      toast.error(t("opsIncidents.changeAreasNextDueError", "Cập nhật khu vực cần thời hạn cập nhật tiếp theo."));
      return;
    }
    const res = await changeAreas({
      expectedVersion: detail.version,
      areaNodeIds: areaIds,
      message: areaMsg.trim(),
      nextUpdateDueAt:
        isOpenStatus && areaNextDue
          ? localDateTimeInputToIsoUtc(areaNextDue)
          : null,
      estimatedRestoreAt:
        isOpenStatus && areaEstRestore
          ? localDateTimeInputToIsoUtc(areaEstRestore)
          : null,
      workaround: isOpenStatus ? areaWorkaround.trim() || "" : null,
    });
    if (res) {
      setShowChangeAreas(false);
      setAreaMsg("");
    }
  };

  const handleLinkSelected = async () => {
    if (selectedTicketIds.length === 0) return;
    const res = await linkTickets(selectedTicketIds);
    if (res) setSelectedTicketIds([]);
  };

  const handleUnlink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlinkTargetId) return;
    if (unlinkReason.trim().length < 10) {
      toast.error(t("opsIncidents.unlinkReasonMin", "Lý do hủy liên kết phải có ít nhất 10 ký tự."));
      return;
    }
    const res = await unlinkTicket(unlinkTargetId, unlinkReason.trim());
    if (res) {
      setUnlinkTargetId(null);
      setUnlinkReason("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-3xl flex-col border-l border-white/60 bg-[#f6f1e9] text-stone-900 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-stone-200/80 bg-white/60 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-stone-900 px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap">
                {detail?.code ?? "..."}
              </span>
              {detail && (
                <>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
                      INCIDENT_STATUS_BADGE[detail.status]
                    )}
                  >
                    {getIncidentStatusLabel(detail.status, language)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
                      INCIDENT_SEVERITY_BADGE[detail.severity]
                    )}
                  >
                    {t("opsIncidents.drawerSeverityPrefix", "Mức độ:")} {getIncidentSeverityLabel(detail.severity, language)}
                  </span>
                  {detail.updateOverdue && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white whitespace-nowrap">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      {t("opsIncidents.overdueBadge", "Quá hạn cập nhật")}
                    </span>
                  )}
                </>
              )}
            </div>
            <h2 className="mt-1.5 text-lg font-semibold leading-snug text-stone-900 break-words">
              {detail?.title ?? t("opsIncidents.drawerLoadingTitle", "Đang tải chi tiết sự cố...")}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/platform/analytics/insights?tab=incidents"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 whitespace-nowrap"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#c3a26c]" />
              {t("opsIncidents.kpiLink", "Chỉ số KPI Sự cố")}
            </Link>
            <button
              type="button"
              onClick={() => void reload()}
              className="rounded-full p-2 text-stone-500 hover:bg-stone-200/60"
              title={t("opsIncidents.reloadTitle", "Tải lại")}
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-stone-500 hover:bg-stone-200/60"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {loading && !detail ? (
          <div className="flex flex-1 items-center justify-center gap-2 text-stone-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#c3a26c]" />
            <span>{t("opsIncidents.drawerLoadingBody", "Đang tải chi tiết...")}</span>
          </div>
        ) : detail ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Overview Grid */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-white/70 bg-white/70 p-4 sm:grid-cols-2 text-xs">
              <div>
                <span className="text-stone-500">{t("opsIncidents.typeVersionLabel", "Loại / Phiên bản:")}</span>{" "}
                <span className="font-semibold text-stone-900">
                  {getIncidentTypeLabel(detail.type, language)} · v{detail.version}
                </span>
              </div>
              <div>
                <span className="text-stone-500">{t("opsIncidents.ownerLabel", "Người phụ trách:")}</span>{" "}
                <span className="font-semibold text-stone-900">
                  {detail.owner?.fullName || t("opsIncidents.unassigned", "Chưa gán")}
                </span>
              </div>
              <div>
                <span className="text-stone-500">{t("opsIncidents.detectedLabel", "Phát hiện lúc:")}</span>{" "}
                <span className="font-medium text-stone-800">
                  {formatTicketDateTime(detail.detectedAt)}
                </span>
              </div>
              <div>
                <span className="text-stone-500">{t("opsIncidents.nextUpdateDrawerLabel", "Hẹn cập nhật kế tiếp:")}</span>{" "}
                <span
                  className={cn(
                    "font-semibold",
                    detail.updateOverdue ? "text-red-600" : "text-stone-900"
                  )}
                >
                  {formatTicketDateTime(detail.nextUpdateDueAt)}
                </span>
              </div>
              <div>
                <span className="text-stone-500">{t("opsIncidents.estimatedRestoreDrawerLabel", "Dự kiến khôi phục:")}</span>{" "}
                <span className="font-medium text-stone-800">
                  {formatTicketDateTime(detail.estimatedRestoreAt)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-stone-400" />
                <span className="text-stone-500">{t("opsIncidents.lastRecipientsLabel", "Cư dân nhận gần nhất:")}</span>{" "}
                <span className="font-semibold text-stone-900">
                  {detail.lastRecipientCount}
                </span>
              </div>
              <div className="sm:col-span-2 flex items-start gap-1.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
                <div>
                  <span className="text-stone-500">{t("opsIncidents.affectedAreasDrawerLabel", "Khu vực ảnh hưởng:")} </span>
                  <span className="font-medium text-stone-900">
                    {detail.areas.map((a) => a.name).join(", ")}
                  </span>
                </div>
              </div>
              {detail.workaround && (
                <div className="sm:col-span-2 rounded-lg bg-amber-50/80 border border-amber-200 px-3 py-2 text-amber-900">
                  <span className="font-semibold">{t("opsIncidents.workaroundDrawerLabel", "Biện pháp tạm thời:")} </span>
                  {detail.workaround}
                </div>
              )}
            </div>

            {/* Action Buttons driven by allowedActions */}
            <div className="flex flex-wrap items-center gap-2">
              {allowed.has("START_PROGRESS") && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setStatusTarget("IN_PROGRESS");
                    setStatusNextDue(
                      isoUtcToLocalDateTimeInput(
                        new Date(Date.now() + 2 * 3600_000).toISOString()
                      )
                    );
                    setStatusEstRestore(
                      isoUtcToLocalDateTimeInput(detail.estimatedRestoreAt)
                    );
                    setStatusWorkaround(detail.workaround || "");
                  }}
                  className="rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {t("opsIncidents.btnStartProgress", "Chuyển Đang khắc phục")}
                </button>
              )}
              {allowed.has("RESTORE") && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setStatusTarget("RESTORED")}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t("opsIncidents.btnMarkRestored", "Đánh dấu Đã khôi phục")}
                </button>
              )}
              {allowed.has("REOPEN") && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setStatusTarget("IN_PROGRESS");
                    setStatusNextDue(
                      isoUtcToLocalDateTimeInput(
                        new Date(Date.now() + 2 * 3600_000).toISOString()
                      )
                    );
                    setStatusEstRestore(
                      isoUtcToLocalDateTimeInput(detail.estimatedRestoreAt)
                    );
                    setStatusWorkaround(detail.workaround || "");
                  }}
                  className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {t("opsIncidents.btnReopen", "Mở lại sự cố (trong 24h)")}
                </button>
              )}
              {allowed.has("CANCEL") && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setStatusTarget("CANCELLED")}
                  className="rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  {t("opsIncidents.btnCancelIncident", "Hủy sự cố")}
                </button>
              )}
              {allowed.has("EDIT_DETAILS") && (
                <button
                  type="button"
                  onClick={() => setShowEditDetails((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {t("opsIncidents.btnEditDetails", "Sửa thông tin")}
                </button>
              )}
              {allowed.has("CHANGE_AREAS") && (
                <button
                  type="button"
                  onClick={() => setShowChangeAreas((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {t("opsIncidents.btnChangeAreas", "Đổi khu vực")}
                </button>
              )}
            </div>

            {/* Inline Status Change Form */}
            {statusTarget && (
              <form
                onSubmit={handleChangeStatus}
                className="rounded-xl border border-sky-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-stone-900">
                    {t("opsIncidents.changeStatusTitle", "Chuyển trạng thái sang:")} {getIncidentStatusLabel(statusTarget, language)}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setStatusTarget(null)}
                    className="text-xs text-stone-500 hover:text-stone-800"
                  >
                    {t("opsIncidents.closeBtn", "Đóng")}
                  </button>
                </div>
                <textarea
                  rows={2}
                  required
                  value={statusMsg}
                  onChange={(e) => setStatusMsg(e.target.value)}
                  placeholder={t("opsIncidents.statusMsgPlaceholder", "Nhập thông báo cập nhật trạng thái gửi cư dân...")}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
                />
                {statusTarget === "IN_PROGRESS" && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        {t("opsIncidents.nextUpdateShort", "Hẹn cập nhật kế tiếp *")}
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={statusNextDue}
                        onChange={(e) => setStatusNextDue(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        {t("opsIncidents.estRestoreShort", "Dự kiến khôi phục")}
                      </label>
                      <input
                        type="datetime-local"
                        value={statusEstRestore}
                        onChange={(e) => setStatusEstRestore(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        {t("opsIncidents.workaroundShort", "Biện pháp tạm thời")}
                      </label>
                      <input
                        type="text"
                        value={statusWorkaround}
                        onChange={(e) => setStatusWorkaround(e.target.value)}
                        placeholder={t("opsIncidents.workaroundKeepOrUpdate", "Giữ nguyên hoặc cập nhật...")}
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="rounded-lg bg-[#2f2a24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#40382f] disabled:opacity-50"
                  >
                    {t("opsIncidents.confirmStatusChange", "Xác nhận chuyển trạng thái")}
                  </button>
                </div>
              </form>
            )}

            {/* Inline Edit Details Form */}
            {showEditDetails && (
              <form
                onSubmit={handleEditDetails}
                className="rounded-xl border border-stone-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-stone-900">
                    {t("opsIncidents.editDetailsTitle", "Chỉnh sửa thông tin sự cố")}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowEditDetails(false)}
                    className="text-xs text-stone-500"
                  >
                    {t("opsIncidents.closeBtn", "Đóng")}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={editSeverity}
                    onChange={(e) =>
                      setEditSeverity(e.target.value as IncidentSeverity)
                    }
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                  >
                    <option value="LOW">{t("opsIncidents.severityLow", "Thấp")}</option>
                    <option value="MEDIUM">{t("opsIncidents.severityMedium", "Trung bình")}</option>
                    <option value="HIGH">{t("opsIncidents.severityHigh", "Cao")}</option>
                  </select>
                  <select
                    value={editOwnerId}
                    onChange={(e) => setEditOwnerId(e.target.value)}
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                  >
                    {owners.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder={t("opsIncidents.editReasonPlaceholder", "Lý do chỉnh sửa...")}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="rounded-lg bg-[#2f2a24] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    {t("opsIncidents.saveChanges", "Lưu thay đổi")}
                  </button>
                </div>
              </form>
            )}

            {/* Inline Change Areas Form */}
            {showChangeAreas && (
              <form
                onSubmit={handleChangeAreas}
                className="rounded-xl border border-stone-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-stone-900">
                    {t("opsIncidents.changeAreasTitle", "Cập nhật khu vực ảnh hưởng")} ({areaIds.length}/50)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowChangeAreas(false)}
                    className="text-xs text-stone-500"
                  >
                    {t("opsIncidents.closeBtn", "Đóng")}
                  </button>
                </div>
                <div className="max-h-32 overflow-y-auto grid grid-cols-2 gap-1.5">
                  {nodes.slice(0, 60).map((n) => {
                    const checked = areaIds.includes(n.id);
                    return (
                      <label
                        key={n.id}
                        className="flex items-center gap-1.5 rounded border border-stone-200 px-2 py-1 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setAreaIds((prev) =>
                              prev.includes(n.id)
                                ? prev.filter((x) => x !== n.id)
                                : [...prev, n.id]
                            )
                          }
                        />
                        <span className="truncate">{n.name}</span>
                      </label>
                    );
                  })}
                </div>
                <input
                  type="text"
                  required
                  value={areaMsg}
                  onChange={(e) => setAreaMsg(e.target.value)}
                  placeholder={t("opsIncidents.changeAreasMsgPlaceholder", "Thông báo thay đổi phạm vi...")}
                  className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs"
                />
                {isOpenStatus && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] text-stone-500">
                        {t("opsIncidents.nextUpdateShort", "Hẹn cập nhật kế tiếp *")}
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={areaNextDue}
                        onChange={(e) => setAreaNextDue(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-stone-500">
                        {t("opsIncidents.estRestoreShort", "Dự kiến khôi phục")}
                      </label>
                      <input
                        type="datetime-local"
                        value={areaEstRestore}
                        onChange={(e) => setAreaEstRestore(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-stone-500">
                        {t("opsIncidents.workaroundShort", "Biện pháp tạm thời")}
                      </label>
                      <input
                        type="text"
                        value={areaWorkaround}
                        onChange={(e) => setAreaWorkaround(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="rounded-lg bg-[#2f2a24] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    {t("opsIncidents.updateAreasBtn", "Cập nhật khu vực")}
                  </button>
                </div>
              </form>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab("updates")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap",
                  activeTab === "updates"
                    ? "bg-[#2f2a24] text-white"
                    : "bg-white/60 text-stone-600 hover:bg-white"
                )}
              >
                {t("opsIncidents.tabTimeline", "Dòng thời gian")} ({updates.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tickets")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap",
                  activeTab === "tickets"
                    ? "bg-[#2f2a24] text-white"
                    : "bg-white/60 text-stone-600 hover:bg-white"
                )}
              >
                {t("opsIncidents.tabTickets", "Liên kết Ticket")} ({ticketLinks.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("deliveries")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap",
                  activeTab === "deliveries"
                    ? "bg-[#2f2a24] text-white"
                    : "bg-white/60 text-stone-600 hover:bg-white"
                )}
              >
                {t("opsIncidents.tabDeliveries", "Nhật ký gửi")}
              </button>
            </div>

            {/* TAB 1: Updates */}
            {activeTab === "updates" && (
              <div className="space-y-4">
                {(allowed.has("POST_UPDATE") ||
                  allowed.has("ADD_INTERNAL_NOTE")) && (
                  <form
                    onSubmit={handlePostUpdate}
                    className="rounded-xl border border-stone-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                        <MessageSquarePlus className="h-4 w-4 text-[#c3a26c]" />
                        {t("opsIncidents.postNewUpdate", "Đăng cập nhật mới")}
                      </span>
                      <div className="flex gap-2">
                        {allowed.has("POST_UPDATE") && (
                          <button
                            type="button"
                            onClick={() => setUpdateVisibility("PUBLIC")}
                            className={cn(
                              "rounded-lg px-2.5 py-1 text-xs font-medium",
                              updateVisibility === "PUBLIC"
                                ? "bg-[#c3a26c] text-white"
                                : "bg-stone-100 text-stone-600"
                            )}
                          >
                            {t("opsIncidents.visibilityPublic", "Công khai (PUBLIC)")}
                          </button>
                        )}
                        {allowed.has("ADD_INTERNAL_NOTE") && (
                          <button
                            type="button"
                            onClick={() => setUpdateVisibility("INTERNAL")}
                            className={cn(
                              "rounded-lg px-2.5 py-1 text-xs font-medium",
                              updateVisibility === "INTERNAL"
                                ? "bg-stone-800 text-white"
                                : "bg-stone-100 text-stone-600"
                            )}
                          >
                            {t("opsIncidents.visibilityInternal", "Nội bộ (INTERNAL)")}
                          </button>
                        )}
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      required
                      value={updateMsg}
                      onChange={(e) => setUpdateMsg(e.target.value)}
                      placeholder={
                        updateVisibility === "PUBLIC"
                          ? t("opsIncidents.publicMsgPlaceholder", "Nội dung gửi tới cư dân...")
                          : t("opsIncidents.internalMsgPlaceholder", "Ghi chú nội bộ cho đội vận hành...")
                      }
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
                    />

                    {updateVisibility === "PUBLIC" && isOpenStatus && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] text-stone-500">
                            {t("opsIncidents.nextUpdateShort", "Hẹn cập nhật kế tiếp *")}
                          </label>
                          <input
                            type="datetime-local"
                            required
                            value={updateNextDue}
                            onChange={(e) => setUpdateNextDue(e.target.value)}
                            className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-stone-500">
                            {t("opsIncidents.estRestoreShort", "Dự kiến khôi phục")}
                          </label>
                          <input
                            type="datetime-local"
                            value={updateEstRestore}
                            onChange={(e) =>
                              setUpdateEstRestore(e.target.value)
                            }
                            className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-stone-500">
                            {t("opsIncidents.workaroundShort", "Biện pháp tạm thời")}
                          </label>
                          <input
                            type="text"
                            value={updateWorkaround}
                            onChange={(e) =>
                              setUpdateWorkaround(e.target.value)
                            }
                            className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2f2a24] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#40382f] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {t("opsIncidents.sendUpdateBtn", "Gửi cập nhật")}
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5">
                  {updates.map((u) => (
                    <div
                      key={u.id}
                      className={cn(
                        "rounded-xl border p-3.5 text-xs space-y-1.5",
                        u.visibility === "INTERNAL"
                          ? "border-stone-300 bg-stone-100/80"
                          : "border-white/70 bg-white/80"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-stone-900">
                            #{u.sequence} · {getIncidentKindLabel(u.kind, language)}
                          </span>
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                              u.visibility === "INTERNAL"
                                ? "bg-stone-700 text-white"
                                : "bg-amber-100 text-amber-800"
                            )}
                          >
                            {u.visibility}
                          </span>
                          {u.visibility === "PUBLIC" && (
                            <span className="text-[11px] text-stone-500">
                              ({u.recipientCount} {t("opsIncidents.recipientsCountSuffix", "người nhận")})
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-stone-500">
                          {u.actor?.fullName || t("opsIncidents.systemActor", "Hệ thống")} ·{" "}
                          {formatTicketDateTime(u.occurredAt)}
                        </span>
                      </div>
                      <p className="text-stone-800 whitespace-pre-wrap">
                        {u.message}
                      </p>
                    </div>
                  ))}
                  {updatesTotalPages > 1 && (
                    <div className="flex items-center justify-end gap-2 pt-2 text-xs">
                      <button
                        type="button"
                        disabled={updatesPage === 0}
                        onClick={() => setUpdatesPage((p) => Math.max(0, p - 1))}
                        className="rounded border px-2.5 py-1 disabled:opacity-40"
                      >
                        {t("opsIncidents.prevShort", "Trước")}
                      </button>
                      <span>
                        {t("opsIncidents.pageOf", "Trang")} {updatesPage + 1}/{updatesTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={updatesPage + 1 >= updatesTotalPages}
                        onClick={() => setUpdatesPage((p) => p + 1)}
                        className="rounded border px-2.5 py-1 disabled:opacity-40"
                      >
                        {t("opsIncidents.nextShort", "Sau")}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: Ticket Links */}
            {activeTab === "tickets" && (
              <div className="space-y-4">
                {allowed.has("LINK_TICKETS") && (
                  <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                        <Link2 className="h-4 w-4 text-[#c3a26c]" />
                        {t("opsIncidents.linkTicketsTitle", "Liên kết phiếu hỗ trợ vào sự cố")}
                      </span>
                      <button
                        type="button"
                        disabled={
                          actionLoading || selectedTicketIds.length === 0
                        }
                        onClick={handleLinkSelected}
                        className="rounded-lg bg-[#2f2a24] px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {t("opsIncidents.linkBtn", "Liên kết")} ({selectedTicketIds.length})
                      </button>
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {candidateTickets
                        .filter(
                          (tk) =>
                            tk.status !== "REJECTED" &&
                            !ticketLinks.some((l) => l.ticketId === tk.id)
                        )
                        .map((tk) => (
                          <label
                            key={tk.id}
                            className="flex cursor-pointer items-center justify-between rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs hover:bg-stone-50"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={selectedTicketIds.includes(tk.id)}
                                onChange={() =>
                                  setSelectedTicketIds((prev) =>
                                    prev.includes(tk.id)
                                      ? prev.filter((x) => x !== tk.id)
                                      : [...prev, tk.id]
                                  )
                                }
                              />
                              <span className="font-semibold text-stone-800">
                                {tk.code}
                              </span>
                              <span className="truncate text-stone-600">
                                {tk.title}
                              </span>
                            </div>
                            <span className="text-[11px] text-stone-400">
                              {tk.status}
                            </span>
                          </label>
                        ))}
                    </div>
                  </div>
                )}

                {unlinkTargetId && (
                  <form
                    onSubmit={handleUnlink}
                    className="rounded-xl border border-red-200 bg-red-50/70 p-3 space-y-2"
                  >
                    <p className="text-xs font-semibold text-red-900">
                      {t("opsIncidents.unlinkTitle", "Hủy liên kết phiếu hỗ trợ (tối thiểu 10 ký tự)")}
                    </p>
                    <input
                      type="text"
                      required
                      minLength={10}
                      value={unlinkReason}
                      onChange={(e) => setUnlinkReason(e.target.value)}
                      placeholder={t("opsIncidents.unlinkPlaceholder", "Nhập lý do hủy liên kết...")}
                      className="w-full rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setUnlinkTargetId(null)}
                        className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs"
                      >
                        {t("opsIncidents.cancelBtn", "Hủy")}
                      </button>
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        {t("opsIncidents.confirmUnlinkBtn", "Xác nhận gỡ liên kết")}
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {ticketLinks.length === 0 ? (
                    <div className="rounded-xl border border-stone-200 bg-white/70 p-6 text-center text-xs text-stone-500">
                      {t("opsIncidents.noLinkedTickets", "Chưa có phiếu hỗ trợ nào được liên kết.")}
                    </div>
                  ) : (
                    ticketLinks.map((link) => (
                      <div
                        key={link.ticketId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/80 p-3 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-stone-900">
                              {link.code}
                            </span>
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-700">
                              {link.status}
                            </span>
                            {link.outsideArea && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                {t("opsIncidents.outsideAreaBadge", "Ngoài khu vực sự cố")}
                              </span>
                            )}
                          </div>
                          <p className="truncate font-medium text-stone-800">
                            {link.title}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {t("opsIncidents.reporterLabel", "Người báo:")} {link.reporterName}
                            {link.roomName ? ` · ${t("opsIncidents.roomPrefix", "Phòng")} ${link.roomName}` : ""} ·{" "}
                            {t("opsIncidents.linkedAtLabel", "Liên kết lúc")} {formatTicketDateTime(link.linkedAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setUnlinkTargetId(link.ticketId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Unlink className="h-3.5 w-3.5" />
                          {t("opsIncidents.unlinkBtn", "Gỡ")}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: Deliveries */}
            {activeTab === "deliveries" && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <select
                    value={deliveryFilters.updateId ?? ""}
                    onChange={(e) =>
                      setDeliveryFilters((prev) => ({
                        ...prev,
                        updateId: e.target.value || undefined,
                        page: 0,
                      }))
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">{t("opsIncidents.allUpdates", "Tất cả bản cập nhật")}</option>
                    {updates
                      .filter((u) => u.visibility === "PUBLIC")
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          #{u.sequence} · {getIncidentKindLabel(u.kind, language)}
                        </option>
                      ))}
                  </select>
                  <select
                    value={deliveryFilters.channel ?? ""}
                    onChange={(e) =>
                      setDeliveryFilters((prev) => ({
                        ...prev,
                        channel:
                          (e.target.value as IncidentDeliveryChannel) ||
                          undefined,
                        page: 0,
                      }))
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">{t("opsIncidents.allChannels", "Mọi kênh")}</option>
                    <option value="IN_APP">{t("opsIncidents.channelInApp", "Trong ứng dụng")}</option>
                    <option value="EMAIL">{t("opsIncidents.channelEmail", "Email")}</option>
                  </select>
                  <select
                    value={deliveryFilters.status ?? ""}
                    onChange={(e) =>
                      setDeliveryFilters((prev) => ({
                        ...prev,
                        status:
                          (e.target.value as IncidentDeliveryStatus) ||
                          undefined,
                        page: 0,
                      }))
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">{t("opsIncidents.allDeliveryStatuses", "Mọi trạng thái")}</option>
                    <option value="SENT">{t("opsIncidents.statusSent", "Đã gửi")}</option>
                    <option value="PENDING">{t("opsIncidents.statusPending", "Chờ gửi")}</option>
                    <option value="FAILED">{t("opsIncidents.statusFailed", "Thất bại")}</option>
                    <option value="SKIPPED">{t("opsIncidents.statusSkipped", "Bỏ qua")}</option>
                  </select>
                </div>

                <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-stone-200 bg-stone-50 text-stone-600 whitespace-nowrap">
                      <tr>
                        <th className="px-3 py-2">{t("opsIncidents.colResident", "Cư dân")}</th>
                        <th className="px-3 py-2">{t("opsIncidents.colRoom", "Phòng")}</th>
                        <th className="px-3 py-2">{t("opsIncidents.colUpdate", "Bản tin")}</th>
                        <th className="px-3 py-2">{t("opsIncidents.colChannel", "Kênh")}</th>
                        <th className="px-3 py-2">{t("opsIncidents.colStatus", "Trạng thái")}</th>
                        <th className="px-3 py-2">{t("opsIncidents.colSentAt", "Thời gian gửi")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 whitespace-nowrap">
                      {deliveries.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-3 py-6 text-center text-stone-400"
                          >
                            {t("opsIncidents.emptyDeliveries", "Không có dữ liệu nhật ký gửi.")}
                          </td>
                        </tr>
                      ) : (
                        deliveries.map((d, idx) => (
                          <tr key={`${d.userId}-${d.updateSequence}-${idx}`}>
                            <td className="px-3 py-2 font-medium text-stone-900">
                              {d.fullName}
                            </td>
                            <td className="px-3 py-2 text-stone-600">
                              {d.roomName || "—"}
                            </td>
                            <td className="px-3 py-2 text-stone-600">
                              #{d.updateSequence}
                            </td>
                            <td className="px-3 py-2">
                              {getIncidentDeliveryChannelLabel(d.channel, language)}
                            </td>
                            <td className="px-3 py-2">
                              {getIncidentDeliveryStatusLabel(d.status, language)}
                            </td>
                            <td className="px-3 py-2 text-stone-500">
                              {formatTicketDateTime(d.sentAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {deliveriesTotalPages > 1 && (
                  <div className="flex items-center justify-end gap-2 text-xs">
                    <button
                      type="button"
                      disabled={deliveryFilters.page === 0}
                      onClick={() =>
                        setDeliveryFilters((p) => ({
                          ...p,
                          page: Math.max(0, p.page - 1),
                        }))
                      }
                      className="rounded border px-2.5 py-1 disabled:opacity-40"
                    >
                      {t("opsIncidents.prevShort", "Trước")}
                    </button>
                    <span>
                      {t("opsIncidents.pageOf", "Trang")} {deliveryFilters.page + 1}/{deliveriesTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={deliveryFilters.page + 1 >= deliveriesTotalPages}
                      onClick={() =>
                        setDeliveryFilters((p) => ({ ...p, page: p.page + 1 }))
                      }
                      className="rounded border px-2.5 py-1 disabled:opacity-40"
                    >
                      {t("opsIncidents.nextShort", "Sau")}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
