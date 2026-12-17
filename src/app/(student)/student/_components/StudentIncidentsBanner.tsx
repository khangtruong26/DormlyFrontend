"use client";

import { useState } from "react";
import { AlertTriangle, ChevronRight, Clock, History, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStudentIncidents } from "@/hooks/useStudentIncidents";
import { formatTicketDateTime } from "@/lib/ticketUtils";
import {
  INCIDENT_STATUS_BADGE,
  INCIDENT_STATUS_LABEL,
  INCIDENT_TYPE_LABEL,
} from "@/lib/incidentUtils";
import { StudentIncidentDetailModal } from "./StudentIncidentDetailModal";
import { useLanguage } from "@/i18n/LanguageContext";

export function StudentIncidentsBanner() {
  const { t } = useLanguage();
  const { stateFilter, setStateFilter, incidents, loading } =
    useStudentIncidents("ACTIVE");
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    null
  );

  // Hide completely when viewing ACTIVE and there are none, unless user wants to check history
  if (!loading && stateFilter === "ACTIVE" && incidents.length === 0) {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/60 bg-white/45 px-4 py-2.5 text-xs text-stone-600 backdrop-blur-md">
          <span className="inline-flex min-w-0 items-center gap-2">
            <Zap className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span className="leading-relaxed">
              {t("studentIncidents.noActive", "No infrastructure incidents are currently affecting your area.")}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setStateFilter("ENDED")}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-stone-700 underline-offset-2 hover:text-stone-900 hover:underline"
          >
            <History className="h-3.5 w-3.5 shrink-0" />
            {t("studentIncidents.viewEnded", "View ended incidents")}
          </button>
        </div>
        <StudentIncidentDetailModal
          incidentId={selectedIncidentId}
          onClose={() => setSelectedIncidentId(null)}
        />
      </>
    );
  }

  return (
    <>
      <div className="rounded-2xl border border-amber-200/80 bg-amber-50/85 p-4 text-stone-900 shadow-sm backdrop-blur-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span className="text-sm font-semibold text-stone-900">
              {stateFilter === "ACTIVE"
                ? `${t("studentIncidents.activeTitle", "Active infrastructure incidents")} (${incidents.length})`
                : `${t("studentIncidents.endedTitle", "Ended incidents")} (${incidents.length})`}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-white/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setStateFilter("ACTIVE")}
              className={cn(
                "whitespace-nowrap rounded-full px-3 py-1 font-medium transition",
                stateFilter === "ACTIVE"
                  ? "bg-[#2f2a24] text-white"
                  : "text-stone-600 hover:text-stone-900"
              )}
            >
              {t("studentIncidents.tabActive", "Active")}
            </button>
            <button
              type="button"
              onClick={() => setStateFilter("ENDED")}
              className={cn(
                "whitespace-nowrap rounded-full px-3 py-1 font-medium transition",
                stateFilter === "ENDED"
                  ? "bg-[#2f2a24] text-white"
                  : "text-stone-600 hover:text-stone-900"
              )}
            >
              {t("studentIncidents.tabEnded", "Ended")}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-xs text-stone-500">
            {t("studentIncidents.loading", "Checking incidents...")}
          </div>
        ) : incidents.length === 0 ? (
          <div className="text-xs text-stone-500">
            {t("studentIncidents.empty", "No incidents in this category.")}
          </div>
        ) : (
          <div
            className={cn(
              "grid grid-cols-1 gap-2.5",
              incidents.length >= 2 && "md:grid-cols-2"
            )}
          >
            {incidents.map((inc) => (
              <button
                key={inc.id}
                type="button"
                onClick={() => setSelectedIncidentId(inc.id)}
                className="flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/90 p-3.5 text-left transition hover:border-[#c3a26c] hover:bg-white"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="whitespace-nowrap rounded bg-stone-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {inc.code}
                    </span>
                    <span className="whitespace-nowrap rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-700">
                      {t(`studentIncidents.types.${inc.type}`, INCIDENT_TYPE_LABEL[inc.type])}
                    </span>
                    <span
                      className={cn(
                        "whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium",
                        INCIDENT_STATUS_BADGE[inc.status]
                      )}
                    >
                      {t(`studentIncidents.statuses.${inc.status}`, INCIDENT_STATUS_LABEL[inc.status])}
                    </span>
                    <span
                      className={cn(
                        "whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium",
                        inc.affectsMyRoom
                          ? "bg-amber-100 text-amber-900"
                          : "bg-stone-100 text-stone-600"
                      )}
                    >
                      {inc.affectsMyRoom
                        ? t("studentIncidents.affectsMyRoom", "Your room")
                        : t("studentIncidents.linkedTicketNotice", "Linked ticket / earlier notice")}
                    </span>
                  </div>
                  <p className="truncate text-xs font-semibold text-stone-900">
                    {inc.title}
                  </p>
                  <p className="flex items-center gap-1 truncate text-[11px] text-stone-500">
                    <Clock className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {t("studentIncidents.nextUpdate", "Next update")}: {formatTicketDateTime(inc.nextUpdateDueAt)}
                    </span>
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>
            ))}
          </div>
        )}
      </div>

      <StudentIncidentDetailModal
        incidentId={selectedIncidentId}
        onClose={() => setSelectedIncidentId(null)}
      />
    </>
  );
}
