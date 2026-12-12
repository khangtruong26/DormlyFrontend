"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Loader2,
  MapPin,
  Ticket,
  User,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { incidentService } from "@/services/incidentService";
import { mapIncidentErrorMessage } from "@/lib/incidentErrors";
import { formatTicketDateTime } from "@/lib/ticketUtils";
import {
  INCIDENT_KIND_LABEL,
  INCIDENT_SEVERITY_BADGE,
  INCIDENT_SEVERITY_LABEL,
  INCIDENT_STATUS_BADGE,
  INCIDENT_STATUS_LABEL,
  INCIDENT_TYPE_LABEL,
} from "@/lib/incidentUtils";
import type { StudentIncidentDetailResponseDto } from "@/types/incident";

interface StudentIncidentDetailModalProps {
  incidentId: string | null;
  onClose: () => void;
}

export function StudentIncidentDetailModal({
  incidentId,
  onClose,
}: StudentIncidentDetailModalProps) {
  const [detail, setDetail] = useState<StudentIncidentDetailResponseDto | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!incidentId) {
      setDetail(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    incidentService
      .getMyIncidentDetail(incidentId)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            mapIncidentErrorMessage(err, "Không thể tải thông tin sự cố.")
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [incidentId]);

  if (!incidentId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/60 bg-[#f6f1e9] p-6 text-stone-900 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#2f2a24] px-2 py-0.5 text-xs font-semibold text-[#d6bd8a]">
                {detail?.code ?? "..."}
              </span>
              {detail && (
                <>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                      INCIDENT_STATUS_BADGE[detail.status]
                    )}
                  >
                    {INCIDENT_STATUS_LABEL[detail.status]}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                      INCIDENT_SEVERITY_BADGE[detail.severity]
                    )}
                  >
                    {INCIDENT_SEVERITY_LABEL[detail.severity]}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-medium",
                      detail.affectsMyRoom
                        ? "bg-amber-100 text-amber-900"
                        : "bg-stone-200 text-stone-700"
                    )}
                  >
                    {detail.affectsMyRoom
                      ? "Ảnh hưởng phòng của bạn"
                      : "Liên quan phiếu / thông báo trước"}
                  </span>
                </>
              )}
            </div>
            <h2 className="mt-2 text-lg font-semibold text-stone-900">
              {detail?.title ?? "Chi tiết sự cố"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-200/70"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-sm text-stone-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#c3a26c]" />
            Đang tải chi tiết sự cố...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
            {error}
          </div>
        ) : detail ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-white/70 bg-white/75 p-4 sm:grid-cols-2">
              <div className="flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5 text-stone-400" />
                <span className="text-stone-500">Loại sự cố:</span>
                <strong className="text-stone-900">
                  {INCIDENT_TYPE_LABEL[detail.type]}
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-stone-400" />
                <span className="text-stone-500">Đầu mối phụ trách:</span>
                <strong className="text-stone-900">{detail.contactName}</strong>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-stone-400" />
                <span className="text-stone-500">Cập nhật kế tiếp:</span>
                <strong
                  className={cn(
                    detail.updateOverdue ? "text-red-600" : "text-stone-900"
                  )}
                >
                  {formatTicketDateTime(detail.nextUpdateDueAt)}
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-stone-400" />
                <span className="text-stone-500">Dự kiến khôi phục:</span>
                <strong className="text-stone-900">
                  {formatTicketDateTime(detail.estimatedRestoreAt)}
                </strong>
              </div>
              <div className="sm:col-span-2 flex items-start gap-1.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
                <span>
                  <span className="text-stone-500">Khu vực ảnh hưởng: </span>
                  <strong className="text-stone-900">
                    {detail.areas.map((a) => a.name).join(", ")}
                  </strong>
                </span>
              </div>
              {detail.workaround && (
                <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                  <strong>Biện pháp tạm thời: </strong>
                  {detail.workaround}
                </div>
              )}
            </div>

            {detail.myLinkedTickets.length > 0 && (
              <div className="rounded-2xl border border-white/70 bg-white/75 p-4 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-stone-800">
                  <Ticket className="h-4 w-4 text-[#c3a26c]" />
                  Phiếu hỗ trợ của bạn liên kết với sự cố này
                </div>
                <div className="flex flex-wrap gap-2">
                  {detail.myLinkedTickets.map((tk) => (
                    <span
                      key={tk.id}
                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-medium text-stone-800"
                    >
                      {tk.code} · {tk.status}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-semibold text-stone-800">
                Dòng thời gian cập nhật công khai
              </h3>
              {detail.updates.length === 0 ? (
                <p className="text-stone-500">Chưa có cập nhật.</p>
              ) : (
                detail.updates.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-xl border border-white/70 bg-white/80 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] text-stone-500">
                      <span className="font-semibold text-stone-800">
                        #{u.sequence} · {INCIDENT_KIND_LABEL[u.kind]}
                      </span>
                      <span>{formatTicketDateTime(u.occurredAt)}</span>
                    </div>
                    <p className="text-stone-800 whitespace-pre-wrap">
                      {u.message}
                    </p>
                  </div>
                ))
              )}
            </div>

            {detail.updateOverdue && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Bản cập nhật tiếp theo đang quá hạn, đội vận hành đang xử lý.
                </span>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
