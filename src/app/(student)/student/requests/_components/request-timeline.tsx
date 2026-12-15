"use client";

import { CheckCircle2, Circle, RotateCcw, XCircle } from "lucide-react";
import { formatCloseReason, formatTicketDateTime } from "@/lib/ticketUtils";
import type { TicketDetail } from "../types/ticket";
import { useLanguage } from "@/i18n/LanguageContext";

interface RequestTimelineProps {
  ticket: TicketDetail;
}

export function RequestTimeline({ ticket }: RequestTimelineProps) {
  const { t, language } = useLanguage();
  const settled = ["RESOLVED", "CLOSED", "REJECTED"].includes(ticket.status);

  const steps = [
    {
      key: "created",
      title: t("studentRequests.timeline.submitted", "Request submitted"),
      date: ticket.createdAt as string | null,
      active: true,
    },
    {
      key: "progress",
      title:
        ticket.cycleNo && ticket.cycleNo > 1
          ? t("studentRequests.timeline.inProgressCycle", "In progress (Cycle #{no})").replace("{no}", String(ticket.cycleNo))
          : t("studentRequests.timeline.inProgress", "In progress"),
      date: ticket.firstResponseAt ?? null,
      active: ["IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"].includes(
        ticket.status
      ),
    },
    settled
      ? {
          key: "resolved",
          title:
            ticket.status === "REJECTED"
              ? t("studentRequests.timeline.rejected", "Rejected")
              : t("studentRequests.timeline.resolved", "Resolved"),
          date: ticket.latestResolvedAt ?? ticket.resolvedAt,
          active: true,
          note: ticket.resolutionNote,
          rejected: ticket.status === "REJECTED",
        }
      : null,
    ticket.status === "CLOSED"
      ? {
          key: "closed",
          title: t("studentRequests.timeline.closed", "Ticket closed"),
          date: ticket.closedAt,
          active: true,
          note: ticket.closeReason ? formatCloseReason(ticket.closeReason, language) : null,
        }
      : null,
    ticket.reopenRequest
      ? {
          key: "reopen",
          title:
            ticket.reopenRequest.status === "PENDING"
              ? t("studentRequests.timeline.reopenPending", "Reopen requested — pending review")
              : ticket.reopenRequest.status === "APPROVED"
              ? t("studentRequests.timeline.reopenApproved", "Reopen request approved")
              : t("studentRequests.timeline.reopenRejected", "Reopen request rejected"),
          date:
            ticket.reopenRequest.reviewedAt ?? ticket.reopenRequest.requestedAt,
          active: true,
          note:
            ticket.reopenRequest.reviewNote ??
            ticket.reopenRequest.decisionReason ??
            ticket.reopenRequest.reason,
          rejected: ticket.reopenRequest.status === "REJECTED",
          reopen: true,
        }
      : null,
  ].filter(Boolean) as {
    key: string;
    title: string;
    date: string | null;
    active: boolean;
    note?: string | null;
    rejected?: boolean;
    reopen?: boolean;
  }[];

  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-stone-200" />
      <div className="space-y-6">
        {steps.map((step, idx) => (
          <div key={step.key} className="relative flex gap-4">
            <div
              className={`relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white border-2 ${
                step.rejected
                  ? "border-red-500"
                  : step.active
                  ? "border-[#9d7443]"
                  : "border-stone-300"
              }`}
            >
              {step.rejected ? (
                <XCircle className="h-4 w-4 text-red-500" />
              ) : step.reopen ? (
                <RotateCcw className="h-4 w-4 text-[#9d7443]" />
              ) : idx === steps.length - 1 ? (
                <CheckCircle2 className="h-4 w-4 text-[#9d7443]" />
              ) : (
                <Circle
                  className="h-4 w-4 text-[#9d7443]"
                  fill={step.active ? "#9d7443" : "none"}
                />
              )}
            </div>
            <div className="flex-1 pb-2">
              <p className="text-sm font-medium text-stone-900">{step.title}</p>
              {step.date && (
                <p className="mt-1 text-xs text-stone-500">
                  {formatTicketDateTime(step.date)}
                </p>
              )}
              {step.note && (
                <p className="mt-1.5 text-sm text-stone-600">{step.note}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
