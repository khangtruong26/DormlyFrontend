import type {
  IncidentDeliveryChannel,
  IncidentDeliveryStatus,
  IncidentKind,
  IncidentSeverity,
  IncidentStatus,
  IncidentType,
} from "@/types/incident";
import type { LanguageCode } from "@/i18n/types";

export const INCIDENT_TYPE_LABEL: Record<IncidentType, string> = {
  ELECTRICITY: "Điện",
  WATER: "Nước",
  WIFI: "Wi-Fi",
};

export const INCIDENT_TYPE_LABEL_EN: Record<IncidentType, string> = {
  ELECTRICITY: "Electricity",
  WATER: "Water",
  WIFI: "Wi-Fi",
};

export function getIncidentTypeLabel(type: IncidentType, language: LanguageCode = "vi"): string {
  return (language === "en" ? INCIDENT_TYPE_LABEL_EN : INCIDENT_TYPE_LABEL)[type] ?? type;
}

export const INCIDENT_SEVERITY_LABEL: Record<IncidentSeverity, string> = {
  LOW: "Thấp",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
};

export const INCIDENT_SEVERITY_LABEL_EN: Record<IncidentSeverity, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export function getIncidentSeverityLabel(severity: IncidentSeverity, language: LanguageCode = "vi"): string {
  return (language === "en" ? INCIDENT_SEVERITY_LABEL_EN : INCIDENT_SEVERITY_LABEL)[severity] ?? severity;
}

export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = {
  INVESTIGATING: "Đang kiểm tra",
  IN_PROGRESS: "Đang khắc phục",
  RESTORED: "Đã khôi phục",
  CANCELLED: "Đã hủy",
};

export const INCIDENT_STATUS_LABEL_EN: Record<IncidentStatus, string> = {
  INVESTIGATING: "Investigating",
  IN_PROGRESS: "In Progress",
  RESTORED: "Restored",
  CANCELLED: "Cancelled",
};

export function getIncidentStatusLabel(status: IncidentStatus, language: LanguageCode = "vi"): string {
  return (language === "en" ? INCIDENT_STATUS_LABEL_EN : INCIDENT_STATUS_LABEL)[status] ?? status;
}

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

export const INCIDENT_KIND_LABEL_EN: Record<IncidentKind, string> = {
  OPENED: "Incident Opened",
  PROGRESS: "Progress Update",
  STATUS_CHANGED: "Status Changed",
  AREA_CHANGED: "Area Updated",
  RESTORED: "Restored",
  REOPENED: "Incident Reopened",
  CANCELLED: "Incident Cancelled",
  DETAILS_CHANGED: "Details Updated",
  INTERNAL_NOTE: "Internal Note",
};

export function getIncidentKindLabel(kind: IncidentKind, language: LanguageCode = "vi"): string {
  return (language === "en" ? INCIDENT_KIND_LABEL_EN : INCIDENT_KIND_LABEL)[kind] ?? kind;
}

export const INCIDENT_DELIVERY_CHANNEL_LABEL: Record<
  IncidentDeliveryChannel,
  string
> = {
  IN_APP: "Trong ứng dụng",
  EMAIL: "Email",
};

export const INCIDENT_DELIVERY_CHANNEL_LABEL_EN: Record<
  IncidentDeliveryChannel,
  string
> = {
  IN_APP: "In-App",
  EMAIL: "Email",
};

export function getIncidentDeliveryChannelLabel(
  channel: IncidentDeliveryChannel,
  language: LanguageCode = "vi"
): string {
  return (language === "en" ? INCIDENT_DELIVERY_CHANNEL_LABEL_EN : INCIDENT_DELIVERY_CHANNEL_LABEL)[channel] ?? channel;
}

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

export const INCIDENT_DELIVERY_STATUS_LABEL_EN: Record<
  IncidentDeliveryStatus,
  string
> = {
  PENDING: "Pending",
  SENDING: "Sending",
  SENT: "Sent",
  RETRY_SCHEDULED: "Retry Scheduled",
  FAILED: "Failed",
  SKIPPED: "Skipped",
};

export function getIncidentDeliveryStatusLabel(
  status: IncidentDeliveryStatus,
  language: LanguageCode = "vi"
): string {
  return (language === "en" ? INCIDENT_DELIVERY_STATUS_LABEL_EN : INCIDENT_DELIVERY_STATUS_LABEL)[status] ?? status;
}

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
 * Formats elapsed seconds into human-readable duration, or insufficient data label when null.
 */
export function formatDurationSeconds(
  seconds?: number | null,
  language: LanguageCode = "vi"
): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) {
    return language === "en" ? "Insufficient data." : "Chưa đủ dữ liệu.";
  }
  if (seconds < 60) {
    return language === "en"
      ? `${Math.round(seconds)} seconds`
      : `${Math.round(seconds)} giây`;
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return language === "en" ? `${minutes} minutes` : `${minutes} phút`;
  }
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  if (language === "en") {
    return remMinutes > 0
      ? `${hours} hours ${remMinutes} minutes`
      : `${hours} hours`;
  }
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
