"use client";

import { useRef, useState } from "react";
import {
  X,
  Calendar,
  Clock,
  Paperclip,
  Download,
  Send,
  MessageCircle,
  XCircle,
  Loader2,
  RotateCcw,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { RequestTimeline } from "./request-timeline";
import {
  ResolvedConfirmationBanner,
  StudentReasonDialog,
} from "./student-phase3-panels";
import { StudentIncidentDetailModal } from "../../_components/StudentIncidentDetailModal";
import { INCIDENT_STATUS_BADGE, INCIDENT_STATUS_LABEL } from "@/lib/incidentUtils";
import { ticketService } from "../services/ticketService";
import {
  formatCloseReason,
  formatTicketDate,
  formatTicketDateTime,
  isFutureTimestamp,
  TICKET_ACCEPT_ATTRIBUTE,
  validateTicketFiles,
} from "@/lib/ticketUtils";
import type { TicketDetail } from "../types/ticket";
import { useLanguage } from "@/i18n/LanguageContext";

interface RequestDetailModalProps {
  ticket: TicketDetail | null;
  isOpen: boolean;
  isLoading?: boolean;
  isActionLoading?: boolean;
  onClose: () => void;
  onAddComment: (body: string, files: File[]) => Promise<unknown>;
  onConfirmTicket: () => Promise<unknown>;
  onRequestRework: (reason: string, files: File[]) => Promise<unknown>;
  onSubmitReopen: (reason: string, files: File[]) => Promise<unknown>;
}

const statusConfig: Record<
  TicketDetail["status"],
  { label: string; color: string }
> = {
  OPEN: { label: "Mở mới", color: "bg-amber-500 text-white" },
  IN_PROGRESS: { label: "Đang xử lý", color: "bg-sky-600 text-white" },
  RESOLVED: { label: "Đã xử lý", color: "bg-emerald-600 text-white" },
  REJECTED: { label: "Từ chối", color: "bg-red-600 text-white" },
  CLOSED: { label: "Đã đóng", color: "bg-stone-600 text-white" },
};

const categoryConfig: Record<
  TicketDetail["category"],
  { label: string; color: string }
> = {
  MAINTENANCE: { label: "Bảo trì", color: "bg-sky-600 text-white" },
  FACILITY: { label: "Cơ sở vật chất", color: "bg-teal-600 text-white" },
  ROOMMATE: { label: "Bạn cùng phòng", color: "bg-amber-600 text-white" },
  TRANSFER: { label: "Chuyển phòng", color: "bg-indigo-600 text-white" },
  SECURITY: { label: "An ninh", color: "bg-red-600 text-white" },
  BILLING: { label: "Hóa đơn", color: "bg-violet-600 text-white" },
  OTHER: { label: "Khác", color: "bg-stone-500 text-white" },
};

const reopenStatusConfig: Record<
  "PENDING" | "APPROVED" | "REJECTED",
  { label: string; className: string }
> = {
  PENDING: {
    label: "Đang chờ xét duyệt",
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  APPROVED: {
    label: "Đã phê duyệt mở lại",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  REJECTED: {
    label: "Đã từ chối mở lại",
    className: "bg-red-100 text-red-800 border-red-200",
  },
};

const SETTLED_STATUSES: TicketDetail["status"][] = ["CLOSED", "REJECTED"];

export function RequestDetailModal({
  ticket,
  isOpen,
  isLoading,
  isActionLoading = false,
  onClose,
  onAddComment,
  onConfirmTicket,
  onRequestRework,
  onSubmitReopen,
}: RequestDetailModalProps) {
  const { t, language } = useLanguage();
  const [newComment, setNewComment] = useState("");
  const [commentAttachments, setCommentAttachments] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [reasonDialogMode, setReasonDialogMode] = useState<
    "rework" | "reopen" | null
  >(null);
  const [linkedIncidentOpenId, setLinkedIncidentOpenId] = useState<
    string | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setFileError(null);
    const err = validateTicketFiles(files, commentAttachments.length, language);
    if (err) {
      setFileError(err);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setCommentAttachments((prev) => [...prev, ...files]);
    setPreviewUrls((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeAttachment = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]);
    setCommentAttachments((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddComment = async () => {
    if (!newComment.trim() && commentAttachments.length === 0) return;
    setIsSending(true);
    try {
      await onAddComment(newComment.trim(), commentAttachments);
      setNewComment("");
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      setCommentAttachments([]);
      setPreviewUrls([]);
    } catch {
    } finally {
      setIsSending(false);
    }
  };

  const hasAllowedActions =
    Array.isArray(ticket?.allowedActions) && ticket.allowedActions.length > 0;

  const isPendingReopen =
    Boolean(ticket?.pendingReopenRequest) ||
    ticket?.reopenRequest?.status === "PENDING";

  const canConfirm = ticket
    ? hasAllowedActions
      ? ticket.allowedActions!.includes("CONFIRM")
      : ticket.status === "RESOLVED"
    : false;

  const canRequestRework = ticket
    ? hasAllowedActions
      ? ticket.allowedActions!.includes("REQUEST_REWORK")
      : ticket.status === "RESOLVED"
    : false;

  const canRequestReopen = ticket
    ? !isPendingReopen &&
      (hasAllowedActions
        ? ticket.allowedActions!.includes("REQUEST_REOPEN")
        : ticket.status === "CLOSED" &&
          isFutureTimestamp(ticket.reopenEligibleUntil))
    : false;

  const canComment = ticket
    ? hasAllowedActions
      ? ticket.allowedActions!.includes("COMMENT")
      : !SETTLED_STATUSES.includes(ticket.status)
    : false;

  const reviewNoteText =
    ticket?.reopenRequest?.reviewNote ?? ticket?.reopenRequest?.decisionReason;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
        <div className="relative flex h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl">
          {/* Header */}
          <div className="sticky top-0 z-10 flex-shrink-0 border-b border-stone-200 bg-white p-5 rounded-t-2xl">
            <div className="flex items-start justify-between gap-4">
              {ticket && !isLoading ? (
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        categoryConfig[ticket.category]?.color ??
                        "bg-stone-500 text-white"
                      }`}
                    >
                      {t(`studentRequests.categories.${ticket.category}`, categoryConfig[ticket.category]?.label ?? ticket.category)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        statusConfig[ticket.status]?.color ??
                        "bg-stone-500 text-white"
                      }`}
                    >
                      {t(`studentRequests.statuses.${ticket.status}`, statusConfig[ticket.status]?.label ?? ticket.status)}
                    </span>
                    {ticket.cycleNo && ticket.cycleNo > 1 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                        <RefreshCw className="h-3 w-3" />
                        {t("studentRequests.detailModal.cycleValue", "Cycle #{no}").replace("{no}", String(ticket.cycleNo))}
                      </span>
                    )}
                    <span className="font-mono text-xs text-stone-400">
                      {ticket.code}
                    </span>
                  </div>
                  <h2 className="mt-2 text-2xl font-semibold text-stone-900">
                    {ticket.title}
                  </h2>
                  {ticket.buildingNodeName && (
                    <p className="mt-1 text-sm text-stone-500">
                      {ticket.buildingNodeName}
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-sm text-stone-500">
                  {t("studentRequests.detailModal.loading", "Loading ticket details...")}
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 hover:bg-stone-100 flex-shrink-0 transition"
              >
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>
          </div>

          {isLoading || !ticket ? (
            <div className="flex flex-1 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Linked Incident Summary Card */}
                {ticket.linkedIncident && (
                  <button
                    type="button"
                    onClick={() =>
                      setLinkedIncidentOpenId(ticket.linkedIncident!.id)
                    }
                    className="w-full text-left rounded-2xl border border-amber-200 bg-amber-50/85 p-4 transition hover:border-[#c3a26c] hover:bg-amber-50 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-stone-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                          {ticket.linkedIncident.code}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            INCIDENT_STATUS_BADGE[ticket.linkedIncident.status]
                          }`}
                        >
                          {t(`studentIncidents.statuses.${ticket.linkedIncident.status}`, INCIDENT_STATUS_LABEL[ticket.linkedIncident.status])}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#9d7443] underline-offset-2 hover:underline">
                        {t("studentRequests.detailModal.viewIncident", "View incident details →")}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-stone-900">
                      {t("studentRequests.detailModal.linkedIncident", "Linked incident:")} {ticket.linkedIncident.title}
                    </p>
                    <p className="text-xs text-stone-600">
                      {t("studentRequests.detailModal.nextUpdate", "Next update:")}{" "}
                      {formatTicketDateTime(
                        ticket.linkedIncident.nextUpdateDueAt
                      )}
                      {ticket.linkedIncident.estimatedRestoreAt
                        ? ` · ${t("studentRequests.detailModal.estimatedRestore", "Estimated restore:")} ${formatTicketDateTime(
                            ticket.linkedIncident.estimatedRestoreAt
                          )}`
                        : ""}
                    </p>
                  </button>
                )}

                {/* Phase 3: Resolved Confirmation Banner (§5.1 & §5.2) */}
                {ticket.status === "RESOLVED" && (
                  <ResolvedConfirmationBanner
                    ticket={ticket}
                    canConfirm={canConfirm}
                    canRequestRework={canRequestRework}
                    isSubmitting={isActionLoading}
                    onConfirm={async () => {
                      await onConfirmTicket();
                    }}
                    onOpenRework={() => setReasonDialogMode("rework")}
                  />
                )}

                {/* Phase 3: Closed Status & 7-Day Reopen Window (§5.3) */}
                {ticket.status === "CLOSED" && (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50/90 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-stone-600" />
                          <h3 className="text-sm font-semibold text-stone-900">
                            {t("studentRequests.detailModal.closedTitle", "Support ticket closed")}
                          </h3>
                        </div>
                        {ticket.closeReason && (
                          <p className="text-xs text-stone-600">
                            {t("studentRequests.detailModal.closeReason", "Close reason:")}{" "}
                            <span className="font-medium text-stone-800">
                              {formatCloseReason(ticket.closeReason, language)}
                            </span>
                          </p>
                        )}
                      </div>

                      {isPendingReopen ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                            <Clock className="h-3.5 w-3.5" />
                            {t("studentRequests.detailModal.pendingReopenBadge", "Awaiting management reopen approval")}
                          </span>
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-200/70 px-3.5 py-2 text-xs font-semibold text-stone-400 cursor-not-allowed"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {t("studentRequests.detailModal.reopenButton", "Request Ticket Reopen")}
                          </button>
                        </div>
                      ) : canRequestReopen ? (
                        <button
                          type="button"
                          onClick={() => setReasonDialogMode("reopen")}
                          disabled={isActionLoading}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#2f2a24] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#40382f] active:scale-[0.98] disabled:opacity-50"
                        >
                          <RotateCcw className="h-4 w-4" />
                          {t("studentRequests.detailModal.reopenButton", "Request Ticket Reopen")}
                        </button>
                      ) : null}
                    </div>

                    {!isPendingReopen &&
                      canRequestReopen &&
                      ticket.reopenEligibleUntil && (
                        <p className="text-xs text-stone-600">
                          {t("studentRequests.detailModal.reopenEligiblePrefix", "You can request to reopen this ticket before")}{" "}
                          <strong className="font-semibold text-stone-800">
                            {formatTicketDateTime(ticket.reopenEligibleUntil)}
                          </strong>{" "}
                          {t("studentRequests.detailModal.reopenEligibleSuffix", "if the issue recurs.")}
                        </p>
                      )}
                  </div>
                )}

                {/* Phase 3: Reopen Request Review Status & Notes */}
                {ticket.reopenRequest && (
                  <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2.5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 text-[#9d7443]" />
                        <h3 className="text-sm font-semibold text-stone-900">
                          {t("studentRequests.detailModal.reopenInfoTitle", "Reopen Request Details")}
                        </h3>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          reopenStatusConfig[ticket.reopenRequest.status]
                            .className
                        }`}
                      >
                        {t(
                          `studentRequests.reopenStatus.${ticket.reopenRequest.status}`,
                          reopenStatusConfig[ticket.reopenRequest.status].label,
                        )}
                      </span>
                    </div>

                    <p className="text-sm text-stone-700 leading-relaxed">
                      <span className="font-medium text-stone-900">
                        {t("studentRequests.detailModal.reopenReasonLabel", "Reason:")}{" "}
                      </span>
                      {ticket.reopenRequest.reason}
                    </p>
                    <p className="text-xs text-stone-500">
                      {t("studentRequests.detailModal.submittedAt", "Submitted at:")}{" "}
                      {formatTicketDateTime(ticket.reopenRequest.requestedAt)}
                    </p>

                    {ticket.reopenRequest.status !== "PENDING" && (
                      <div className="mt-2 rounded-xl border border-stone-100 bg-stone-50 p-3 space-y-1">
                        {reviewNoteText && (
                          <p className="text-sm text-stone-700">
                            <span className="font-medium text-stone-900">
                              {t("studentRequests.detailModal.managementReply", "Management response:")}{" "}
                            </span>
                            {reviewNoteText}
                          </p>
                        )}
                        <p className="text-xs text-stone-500">
                          {ticket.reopenRequest.reviewerName
                            ? `${t("studentRequests.detailModal.reviewer", "Reviewed by:")} ${ticket.reopenRequest.reviewerName} • `
                            : ""}
                          {ticket.reopenRequest.reviewedAt
                            ? `${t("studentRequests.detailModal.reviewedAt", "Reviewed at:")} ${formatTicketDateTime(
                                ticket.reopenRequest.reviewedAt
                              )}`
                            : ""}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Description */}
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">
                    {t("studentRequests.detailModal.descriptionTitle", "Issue Description")}
                  </h3>
                  <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                    {ticket.description}
                  </p>
                </div>

                {/* Attachments */}
                {ticket.attachments.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">
                      {t("studentRequests.detailModal.attachmentsTitle", "Attachments")} ({ticket.attachments.length})
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-3">
                      {ticket.attachments.map((file) => {
                        const href = ticketService.attachmentUrl(file.url);
                        return (
                          <a
                            key={file.id}
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="group relative"
                          >
                            {file.contentType.startsWith("image/") ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={href}
                                alt={file.originalFilename}
                                className="h-24 w-24 rounded-lg object-cover border border-stone-200 cursor-pointer hover:opacity-90"
                              />
                            ) : (
                              <div className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border border-stone-200 bg-stone-50 p-2 text-center text-xs text-stone-500">
                                <Paperclip className="h-4 w-4" />
                                <span className="line-clamp-2">
                                  {file.originalFilename}
                                </span>
                              </div>
                            )}
                            <span className="absolute bottom-1 right-1 rounded-full bg-black/50 p-1 text-white opacity-0 group-hover:opacity-100 transition">
                              <Download className="h-3 w-3" />
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Phase 3 Timestamps & SLA Metadata (Asia/Ho_Chi_Minh) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-xl bg-stone-50 p-4 border border-stone-100">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="mt-0.5 h-4 w-4 text-stone-400 shrink-0" />
                    <div>
                      <p className="text-xs text-stone-500">
                        {t("studentRequests.detailModal.createdAt", "Created")}
                      </p>
                      <p className="text-sm font-medium text-stone-900">
                        {formatTicketDateTime(ticket.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 text-sky-500 shrink-0" />
                    <div>
                      <p className="text-xs text-stone-500">
                        {t("studentRequests.detailModal.slaResponse", "Response SLA")}
                      </p>
                      <p className="text-sm font-medium text-stone-900">
                        {ticket.responseDueAt
                          ? formatTicketDateTime(ticket.responseDueAt)
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 text-amber-600 shrink-0" />
                    <div>
                      <p className="text-xs text-stone-500">
                        {t("studentRequests.detailModal.slaResolution", "Resolution SLA")}
                      </p>
                      <p className="text-sm font-medium text-stone-900">
                        {ticket.resolutionDueAt
                          ? formatTicketDateTime(ticket.resolutionDueAt)
                          : ticket.dueDate
                          ? formatTicketDate(ticket.dueDate)
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <RefreshCw className="mt-0.5 h-4 w-4 text-stone-400 shrink-0" />
                    <div>
                      <p className="text-xs text-stone-500">
                        {t("studentRequests.detailModal.cycleTitle", "Handling Cycle")}
                      </p>
                      <p className="text-sm font-medium text-stone-900">
                        {t("studentRequests.detailModal.cycleValue", "Cycle #{no}").replace("{no}", String(ticket.cycleNo ?? 1))}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 mb-4">
                    {t("studentRequests.detailModal.timelineTitle", "Progress Timeline")}
                  </h3>
                  <RequestTimeline ticket={ticket} />
                </div>

                {/* Comments */}
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 mb-4 flex items-center gap-2">
                    <MessageCircle className="h-4 w-4" />
                    {t("studentRequests.detailModal.commentsTitle", "Comments")} ({ticket.comments.length})
                  </h3>
                  <div className="space-y-4 max-h-64 overflow-y-auto mb-4">
                    {ticket.comments.length === 0 && (
                      <p className="text-sm text-stone-400">
                        {t("studentRequests.detailModal.noComments", "No comments yet.")}
                      </p>
                    )}
                    {ticket.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="rounded-xl border border-stone-200 bg-stone-50 p-3"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              comment.authorId === ticket.reporterId
                                ? "bg-[#2f2a24] text-white"
                                : "bg-[#9d7443] text-white"
                            }`}
                          >
                            {comment.authorId === ticket.reporterId
                              ? t("studentRequests.detailModal.you", "You")
                              : comment.authorName}
                          </span>
                          <span className="text-xs text-stone-400">
                            {formatTicketDateTime(comment.createdAt)}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-stone-700">
                          {comment.body}
                        </p>
                        {comment.attachments.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {comment.attachments.map((att) => {
                              const href = ticketService.attachmentUrl(att.url);
                              return (
                                <a
                                  key={att.id}
                                  href={href}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {att.contentType.startsWith("image/") ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={href}
                                      alt={att.originalFilename}
                                      className="h-12 w-12 rounded object-cover"
                                    />
                                  ) : (
                                    <span className="text-xs text-[#9d7443] underline">
                                      {att.originalFilename}
                                    </span>
                                  )}
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer Comment Composer */}
              <div className="flex-shrink-0 border-t border-stone-200 bg-white p-4 rounded-b-2xl">
                {!canComment ? (
                  <p className="text-center text-sm text-stone-500">
                    {t("studentRequests.detailModal.closedNoComment", "This ticket is closed or rejected and cannot receive new comments.")}
                  </p>
                ) : (
                  <>
                    {fileError && (
                      <p className="mb-2 text-xs text-red-600">{fileError}</p>
                    )}
                    {previewUrls.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-2">
                        {commentAttachments.map((file, idx) => (
                          <div key={idx} className="relative group">
                            {file.type === "application/pdf" ? (
                              <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 p-1 text-center text-[10px] text-stone-500">
                                {file.name}
                              </div>
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={previewUrls[idx]}
                                alt={`Preview ${idx + 1}`}
                                className="h-16 w-16 rounded-lg object-cover border border-stone-200"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => removeAttachment(idx)}
                              className="absolute -top-2 -right-2 rounded-full bg-red-500 p-0.5 text-white opacity-0 group-hover:opacity-100 transition"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex items-end gap-3">
                      <div className="flex-1">
                        <textarea
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder={t("studentRequests.detailModal.commentPlaceholder", "Write a comment...")}
                          rows={2}
                          className="w-full resize-none rounded-xl border border-stone-200 p-3 text-sm focus:border-[#9d7443] focus:outline-none"
                        />
                      </div>
                      <div className="flex gap-2">
                        <label className="cursor-pointer rounded-full p-2 hover:bg-stone-100 transition">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept={TICKET_ACCEPT_ATTRIBUTE}
                            multiple
                            onChange={handleFileSelect}
                            className="hidden"
                          />
                          <Paperclip className="h-5 w-5 text-stone-400" />
                        </label>
                        <button
                          type="button"
                          onClick={handleAddComment}
                          disabled={
                            (!newComment.trim() &&
                              commentAttachments.length === 0) ||
                            isSending
                          }
                          className="inline-flex items-center gap-2 rounded-full bg-[#2f2a24] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#40382f] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isSending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                          {t("studentRequests.detailModal.send", "Send")}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Rework / Reopen Reason + Attachments Dialog */}
      <StudentReasonDialog
        mode={reasonDialogMode}
        isSubmitting={isActionLoading}
        onClose={() => setReasonDialogMode(null)}
        onSubmit={async (reason, files) => {
          if (reasonDialogMode === "rework") {
            await onRequestRework(reason, files);
          } else if (reasonDialogMode === "reopen") {
            await onSubmitReopen(reason, files);
          }
        }}
      />

      <StudentIncidentDetailModal
        incidentId={linkedIncidentOpenId}
        onClose={() => setLinkedIncidentOpenId(null)}
      />
    </>
  );
}
