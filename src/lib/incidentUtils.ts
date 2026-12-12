import type {
  IncidentDeliveryChannel,
  IncidentDeliveryStatus,
  IncidentKind,
  IncidentSeverity,
  IncidentStatus,
  IncidentType,
} from "@/types/incident";

export const INCIDENT_TYPE_LABEL: Record<IncidentType, string> = {
  ELECTRICITY: "Điện",
  WATER: "Nước",
  WIFI: "Wi-Fi",
};

export const INCIDENT_SEVERITY_LABEL: Record<IncidentSeverity, string> = {
  LOW: "Thấp",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
};

export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = {
  INVESTIGATING: "Đang kiểm tra",
  IN_PROGRESS: "Đang khắc phục",
  RESTORED: "Đã khôi phục",
  CANCELLED: "Đã hủy",
};

export const INCIDENT_KIND_LABEL: Record<IncidentKind, string> = {
  OPENED: "Khởi tạo sự cố",
  PROGRESS: "Cập nhật tiến độ",
  STATUS_CHANGED: "Chuyển trạng thái",
  AREA_CHANGED: "Cập nhật khu vực",
  RESTORED: "Đã khôi phục",
  REOPENED: "Mở lại sự cố",
  CANCELLED: "Đã hủy sự cố",
  DETAILS_CHANGED: "Cập nhật thông tin",
  INTERNAL_NOTE: "Ghi chú nội bộ",
};

export const INCIDENT_DELIVERY_CHANNEL_LABEL: Record<
  IncidentDeliveryChannel,
  string
> = {
  IN_APP: "Trong ứng dụng",
  EMAIL: "Email",
};

export const INCIDENT_DELIVERY_STATUS_LABEL: Record<
  IncidentDeliveryStatus,
  string
> = {
  PENDING: "Chờ gửi",
  SENDING: "Đang gửi",
  SENT: "Đã gửi",
  RETRY_SCHEDULED: "Chờ thử lại",
  FAILED: "Thất bại",
  SKIPPED: "Bỏ qua",
};

export const INCIDENT_STATUS_BADGE: Record<IncidentStatus, string> = {
  INVESTIGATING: "border-amber-200 bg-amber-50 text-amber-800",
  IN_PROGRESS: "border-sky-200 bg-sky-50 text-sky-800",
  RESTORED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  CANCELLED: "border-stone-200 bg-stone-100 text-stone-600",
};

export const INCIDENT_SEVERITY_BADGE: Record<IncidentSeverity, string> = {
  LOW: "border-stone-200 bg-stone-100 text-stone-700",
  MEDIUM: "border-amber-200 bg-amber-50 text-amber-800",
  HIGH: "border-red-200 bg-red-50 text-red-700",
};

/**
 * Formats elapsed seconds into human-readable Vietnamese duration, or "Chưa đủ dữ liệu." when null.
 */
export function formatDurationSeconds(seconds?: number | null): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) {
    return "Chưa đủ dữ liệu.";
  }
  if (seconds < 60) {
    return `${Math.round(seconds)} giây`;
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} phút`;
  }
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  return remMinutes > 0 ? `${hours} giờ ${remMinutes} phút` : `${hours} giờ`;
}

/**
 * Converts a local `datetime-local` input value (interpreted as Asia/Ho_Chi_Minh UTC+7) to UTC ISO-8601 string.
 */
export function localDateTimeInputToIsoUtc(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const withSeconds = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
  return new Date(`${withSeconds}+07:00`).toISOString();
}

/**
 * Converts an ISO-8601 UTC timestamp to `YYYY-MM-DDTHH:mm` in Asia/Ho_Chi_Minh for `<input type="datetime-local">`.
 */
export function isoUtcToLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const formatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return formatter.format(date).replace(" ", "T");
}

/**
 * Converts a YYYY-MM-DD date picker string in Asia/Ho_Chi_Minh to UTC ISO-8601 midnight.
 * For `to` (exclusive end), pass `nextDay = true` so `2026-12-12` becomes `2026-12-13T00:00:00+07:00`.
 */
export function hoChiMinhDateToUtcIso(
  dateStr: string,
  nextDay = false
): string | undefined {
  if (!dateStr) return undefined;
  const base = new Date(`${dateStr}T00:00:00+07:00`);
  if (Number.isNaN(base.getTime())) return undefined;
  if (nextDay) {
    base.setUTCDate(base.getUTCDate() + 1);
  }
  return base.toISOString();
}
