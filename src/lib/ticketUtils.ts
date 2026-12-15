// Shared Phase 3 Ticket protocol utilities: idempotency, validation, and Asia/Ho_Chi_Minh formatting
import type { LanguageCode } from "@/i18n/types";

export const TICKET_TIMEZONE = "Asia/Ho_Chi_Minh";
export const TICKET_NOTE_MIN_LENGTH = 10;
export const TICKET_NOTE_MAX_LENGTH = 4000;
export const TICKET_MAX_FILES = 5;
export const TICKET_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const TICKET_ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
] as const;

export const TICKET_ACCEPT_ATTRIBUTE =
  "image/png,image/jpeg,image/webp,application/pdf";

/**
 * Generates a unique UUID v4 for the `Idempotency-Key` HTTP header.
 * Uses `crypto.randomUUID()` when available and falls back safely in non-secure contexts.
 */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
    return [
      hex.slice(0, 4).join(""),
      hex.slice(4, 6).join(""),
      hex.slice(6, 8).join(""),
      hex.slice(8, 10).join(""),
      hex.slice(10, 16).join(""),
    ].join("-");
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0;
    const v = char === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Safely parses backend ISO-8601 UTC timestamps (with or without trailing Z).
 */
export function parseIsoUtc(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  // Date-only ISO string (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00+07:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const normalized = hasZone ? trimmed : `${trimmed}Z`;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats an ISO-8601 UTC timestamp in `Asia/Ho_Chi_Minh` local time (DD/MM/YYYY HH:mm).
 */
export function formatTicketDateTime(dateStr?: string | null): string {
  const date = parseIsoUtc(dateStr);
  if (!date) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: TICKET_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/**
 * Formats an ISO-8601 UTC date in `Asia/Ho_Chi_Minh` local time (DD/MM/YYYY).
 */
export function formatTicketDate(dateStr?: string | null): string {
  const date = parseIsoUtc(dateStr);
  if (!date) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: TICKET_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/**
 * Computes remaining whole hours (ceiling) until an ISO-8601 UTC deadline.
 */
export function getRemainingHours(dueAt?: string | null, nowMs = Date.now()): number {
  const date = parseIsoUtc(dueAt);
  if (!date) return 0;
  const diffMs = date.getTime() - nowMs;
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (1000 * 60 * 60));
}

export function isPastTimestamp(iso?: string | null, nowMs = Date.now()): boolean {
  const date = parseIsoUtc(iso);
  if (!date) return false;
  return nowMs >= date.getTime();
}

export function isFutureTimestamp(iso?: string | null, nowMs = Date.now()): boolean {
  const date = parseIsoUtc(iso);
  if (!date) return false;
  return date.getTime() > nowMs;
}

/**
 * Validates reason / resolution note length (10..4000 chars) on client side.
 */
export function validateTicketNote(text: string, language: LanguageCode = "vi"): string | null {
  const trimmed = text.trim();
  if (trimmed.length < TICKET_NOTE_MIN_LENGTH || trimmed.length > TICKET_NOTE_MAX_LENGTH) {
    return language === "en"
      ? "Note must be between 10 and 4000 characters."
      : "Lý do phải có độ dài từ 10 đến 4000 ký tự.";
  }
  return null;
}

/**
 * Validates evidence attachment list against Phase 3 rules (max 5 files, <= 10MB each, PNG/JPG/WEBP/PDF).
 */
export function validateTicketFiles(
  incomingFiles: File[],
  existingCount = 0,
  language: LanguageCode = "vi"
): string | null {
  if (existingCount + incomingFiles.length > TICKET_MAX_FILES) {
    return language === "en"
      ? "You can attach a maximum of 5 files at a time."
      : "Chỉ được đính kèm tối đa 5 tệp tin mỗi lần.";
  }

  for (const file of incomingFiles) {
    const isAllowedMime = (TICKET_ALLOWED_MIME_TYPES as readonly string[]).includes(
      file.type
    );
    const isAllowedExt = /\.(png|jpe?g|webp|pdf)$/i.test(file.name);
    if (!isAllowedMime && !isAllowedExt) {
      return language === "en"
        ? "Unsupported file format. Only images (PNG, JPG, WEBP) and PDF are accepted."
        : "Định dạng tệp không được hỗ trợ. Chỉ chấp nhận ảnh (PNG, JPG, WEBP) và PDF.";
    }
    if (file.size > TICKET_MAX_FILE_SIZE_BYTES) {
      return language === "en"
        ? "Each file must not exceed 10MB."
        : "Dung lượng mỗi tệp không được vượt quá 10MB.";
    }
  }

  return null;
}

export function formatCloseReason(
  closeReason?: string | null,
  language: LanguageCode = "vi"
): string {
  switch (closeReason) {
    case "STUDENT_CONFIRMED":
      return language === "en"
        ? "Student confirmed completion"
        : "Sinh viên đã xác nhận hoàn thành";
    case "AUTO_CLOSED":
      return language === "en"
        ? "Auto-closed after 72 hours awaiting confirmation"
        : "Tự động đóng sau 72 giờ chờ xác nhận";
    case "ADMIN_CLOSED":
      return language === "en"
        ? "Closed by management"
        : "Ban quản lý đóng phiếu";
    default:
      return closeReason || "—";
  }
}

export function formatDurationMinutes(
  minutes?: number | null,
  language: LanguageCode = "vi"
): string {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) {
    return language === "en" ? "Insufficient data." : "Chưa đủ dữ liệu.";
  }
  if (minutes < 60) {
    return language === "en" ? `${Math.round(minutes)} min` : `${Math.round(minutes)} phút`;
  }
  const hours = minutes / 60;
  if (hours < 24) {
    return language === "en" ? `${hours.toFixed(1)} hr` : `${hours.toFixed(1)} giờ`;
  }
  return language === "en" ? `${(hours / 24).toFixed(1)} days` : `${(hours / 24).toFixed(1)} ngày`;
}

export function formatPercentRate(
  rate?: number | null,
  language: LanguageCode = "vi"
): string {
  if (rate === null || rate === undefined || Number.isNaN(rate)) {
    return language === "en" ? "Insufficient data." : "Chưa đủ dữ liệu.";
  }
  // Backend expresses rates as 0..1 ratio
  const pct = rate <= 1 ? rate * 100 : rate;
  return `${pct.toFixed(1)}%`;
}
