import axios from "axios";
import type { LanguageCode } from "@/i18n/types";

export const INCIDENT_CONFLICT_RELOAD_MESSAGE =
  "Dữ liệu sự cố đã thay đổi. Đang tải lại phiên bản mới nhất...";

export const INCIDENT_CONFLICT_RELOAD_MESSAGE_EN =
  "Incident data has changed. Reloading the latest version...";

export function getIncidentConflictReloadMessage(language: LanguageCode = "vi"): string {
  return language === "en"
    ? INCIDENT_CONFLICT_RELOAD_MESSAGE_EN
    : INCIDENT_CONFLICT_RELOAD_MESSAGE;
}

export const INCIDENT_ERROR_CODE_MAP: Record<string, string> = {
  "ICD-001":
    "Dữ liệu đầu vào, khóa Idempotency-Key hoặc phiên bản không hợp lệ.",
  "ICD-002":
    "Bạn không có quyền truy cập sự cố hoặc thông báo này.",
  "ICD-003":
    "Không tìm thấy sự cố, khu vực, phiếu hỗ trợ, liên kết hoặc thông báo.",
  "ICD-004":
    "Phiên bản sự cố đã thay đổi bởi thao tác khác. Đang tải lại chi tiết sự cố...",
  "ICD-005":
    "Trạng thái hiện tại hoặc thời hạn mở lại (24 giờ) không cho phép thực hiện thao tác này.",
  "ICD-006":
    "Phiếu hỗ trợ bị từ chối hoặc đã được liên kết với một sự cố khác.",
  "ICD-007":
    "Mã giao dịch Idempotency-Key đã được sử dụng cho hành động hoặc nội dung khác.",
};

export const INCIDENT_ERROR_CODE_MAP_EN: Record<string, string> = {
  "ICD-001":
    "Invalid input data, Idempotency-Key, or version.",
  "ICD-002":
    "You do not have permission to access this incident or notification.",
  "ICD-003":
    "Incident, area, support ticket, link, or notification not found.",
  "ICD-004":
    "Incident version was modified by another operation. Reloading incident details...",
  "ICD-005":
    "Current status or reopen window (24 hours) does not allow this action.",
  "ICD-006":
    "Support ticket was rejected or is already linked to another incident.",
  "ICD-007":
    "Idempotency-Key has already been used for a different action or payload.",
};

interface MessageMatcher {
  code: keyof typeof INCIDENT_ERROR_CODE_MAP;
  pattern: RegExp;
}

const MESSAGE_MATCHERS: MessageMatcher[] = [
  { code: "ICD-004", pattern: /version/i },
  { code: "ICD-005", pattern: /reopen|cancelled|restored|state/i },
  { code: "ICD-006", pattern: /ticket|linked elsewhere|rejected/i },
  { code: "ICD-007", pattern: /idempotency/i },
  { code: "ICD-002", pattern: /forbidden|access denied/i },
  { code: "ICD-003", pattern: /not found/i },
];

export interface ParsedIncidentError {
  httpStatus?: number;
  errorCode?: string;
  rawMessage?: string;
}

export function parseIncidentError(error: unknown): ParsedIncidentError {
  if (axios.isAxiosError(error)) {
    const httpStatus = error.response?.status;
    const data = error.response?.data as
      | {
          code?: string | number;
          errorCode?: string;
          message?: string;
          result?: Array<{ field?: string; message?: string }> | null;
        }
      | undefined;

    const rawMessage =
      data?.message ||
      (Array.isArray(data?.result) && data.result[0]?.message) ||
      error.message;

    const explicitCandidates = [
      typeof data?.errorCode === "string" ? data.errorCode : "",
      typeof data?.code === "string" ? data.code : "",
      rawMessage || "",
    ];
    for (const candidate of explicitCandidates) {
      const match = candidate.match(/\b(ICD-\d{3})\b/i);
      if (match) {
        return {
          httpStatus,
          errorCode: match[1].toUpperCase(),
          rawMessage,
        };
      }
    }

    if (rawMessage) {
      for (const matcher of MESSAGE_MATCHERS) {
        if (matcher.pattern.test(rawMessage)) {
          return {
            httpStatus,
            errorCode: matcher.code,
            rawMessage,
          };
        }
      }
    }

    return { httpStatus, rawMessage };
  }

  if (error instanceof Error) {
    const match = error.message.match(/\b(ICD-\d{3})\b/i);
    return {
      errorCode: match ? match[1].toUpperCase() : undefined,
      rawMessage: error.message,
    };
  }

  return {};
}

/**
 * Returns true when HTTP 409 conflict occurred (ICD-004, ICD-005, ICD-006, ICD-007 or generic 409),
 * signaling the UI should reload the latest incident detail.
 */
export function isIncidentConflictError(error: unknown): boolean {
  const parsed = parseIncidentError(error);
  if (parsed.httpStatus === 409) return true;
  return (
    parsed.errorCode === "ICD-004" ||
    parsed.errorCode === "ICD-005" ||
    parsed.errorCode === "ICD-006" ||
    parsed.errorCode === "ICD-007"
  );
}

export function mapIncidentErrorMessage(
  error: unknown,
  fallback?: string,
  language: LanguageCode = "vi"
): string {
  const errorMap = language === "en" ? INCIDENT_ERROR_CODE_MAP_EN : INCIDENT_ERROR_CODE_MAP;
  const resolvedFallback =
    fallback ??
    (language === "en"
      ? "An error occurred while processing the incident."
      : "Đã xảy ra lỗi khi xử lý sự cố.");
  const parsed = parseIncidentError(error);
  if (parsed.errorCode && errorMap[parsed.errorCode]) {
    return errorMap[parsed.errorCode];
  }
  if (parsed.httpStatus === 400) {
    return parsed.rawMessage || errorMap["ICD-001"];
  }
  if (parsed.httpStatus === 403) {
    return errorMap["ICD-002"];
  }
  if (parsed.httpStatus === 404) {
    return errorMap["ICD-003"];
  }
  if (parsed.httpStatus === 409) {
    return errorMap["ICD-004"];
  }
  return parsed.rawMessage || resolvedFallback;
}
