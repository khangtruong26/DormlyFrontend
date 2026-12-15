import axios from "axios";
import type { LanguageCode } from "@/i18n/types";

export const TICKET_CONFLICT_RELOAD_MESSAGE =
  "Nội dung phiếu đã thay đổi bởi người dùng khác. Đang tải lại dữ liệu mới nhất...";

export const TICKET_CONFLICT_RELOAD_MESSAGE_EN =
  "Ticket data was modified by another user. Reloading the latest version...";

export function getTicketConflictReloadMessage(
  language: LanguageCode = "vi"
): string {
  return language === "en"
    ? TICKET_CONFLICT_RELOAD_MESSAGE_EN
    : TICKET_CONFLICT_RELOAD_MESSAGE;
}

export const TICKET_ERROR_CODE_MAP: Record<string, string> = {
  "TKT-001": "Không tìm thấy phiếu hỗ trợ hoặc bạn không có quyền xem.",
  "TKT-002": "Thao tác chuyển trạng thái không hợp lệ.",
  "TKT-003": "Vui lòng nhập ghi chú kết quả xử lý (tối thiểu 10 ký tự).",
  "TKT-004": "Người được phân công phải là nhân viên kỹ thuật hoặc quản trị viên.",
  "TKT-005": "Chỉ được đính kèm tối đa 5 tệp tin mỗi lần.",
  "TKT-006": "Định dạng tệp không được hỗ trợ. Chỉ chấp nhận ảnh (PNG, JPG, WEBP) và PDF.",
  "TKT-007": "Dung lượng mỗi tệp không được vượt quá 10MB.",
  "TKT-008": "Phiếu đã đóng hoặc bị từ chối, không thể bình luận thêm.",
  "TKT-009": "Bạn không có quyền truy cập tệp hoặc phiếu này.",
  "TKT-010": "Lý do phải có độ dài từ 10 đến 4000 ký tự.",
  "TKT-011": "Thiếu thông tin phiên bản dữ liệu (expectedVersion).",
  "TKT-012": "Lỗi hệ thống: thiếu mã kiểm tra trùng lặp (Idempotency-Key).",
  "TKT-013": "Bạn không có quyền thực hiện thao tác này trên phiếu.",
  "TKT-014": "Dữ liệu phiếu đã được cập nhật bởi thao tác khác. Vui lòng tải lại trang.",
  "TKT-015": "Trạng thái phiếu hoặc phân công đã thay đổi, vui lòng làm mới trang.",
  "TKT-016": "Đã quá thời hạn 7 ngày cho phép yêu cầu mở lại phiếu.",
  "TKT-017": "Đã có yêu cầu mở lại đang chờ xử lý cho lần đóng này.",
  "TKT-018": "Mã giao dịch bị trùng lặp với thông tin khác nhau.",
  "TKT-019": "Tệp đính kèm này đã được khóa làm minh chứng xử lý, không thể xóa.",
};

export const TICKET_ERROR_CODE_MAP_EN: Record<string, string> = {
  "TKT-001": "Support ticket not found or you do not have permission to view it.",
  "TKT-002": "Invalid ticket status transition.",
  "TKT-003": "Please enter a resolution note (at least 10 characters).",
  "TKT-004": "Assignee must be a technical staff member or administrator.",
  "TKT-005": "You can attach a maximum of 5 files at a time.",
  "TKT-006": "Unsupported file format. Only images (PNG, JPG, WEBP) and PDF are accepted.",
  "TKT-007": "Each file must not exceed 10MB.",
  "TKT-008": "Ticket is closed or rejected and cannot accept further comments.",
  "TKT-009": "You do not have permission to access this file or ticket.",
  "TKT-010": "Reason must be between 10 and 4000 characters.",
  "TKT-011": "Missing version information (expectedVersion).",
  "TKT-012": "System error: missing Idempotency-Key header.",
  "TKT-013": "You do not have permission to perform this action on this ticket.",
  "TKT-014": "Ticket data was updated by another operation. Please reload the page.",
  "TKT-015": "Ticket status or assignment has changed. Please refresh the page.",
  "TKT-016": "The 7-day window to request reopening this ticket has expired.",
  "TKT-017": "A reopen request is already pending for this closure.",
  "TKT-018": "Idempotency key was reused with different parameters.",
  "TKT-019": "This attachment is locked as resolution evidence and cannot be deleted.",
};

interface MessageMatcher {
  code: keyof typeof TICKET_ERROR_CODE_MAP;
  pattern: RegExp;
}

/**
 * Matches backend ErrorCode.java formatted English messages because GlobalExceptionHandler
 * returns numeric HTTP status in `code` and the formatted template in `message`.
 */
const MESSAGE_MATCHERS: MessageMatcher[] = [
  { code: "TKT-001", pattern: /ticket not found/i },
  { code: "TKT-002", pattern: /cannot move a ticket from/i },
  { code: "TKT-003", pattern: /resolution note is required/i },
  { code: "TKT-004", pattern: /is not an admin or staff member/i },
  { code: "TKT-005", pattern: /at most \d+ attachments are allowed/i },
  { code: "TKT-006", pattern: /unsupported attachment type/i },
  { code: "TKT-007", pattern: /attachment exceeds|upload payload size limit exceeded/i },
  { code: "TKT-008", pattern: /ticket is settled and takes no further comments/i },
  { code: "TKT-009", pattern: /do not have access to this ticket/i },
  { code: "TKT-010", pattern: /reason is required and must be 10-4000 characters/i },
  { code: "TKT-011", pattern: /expectedVersion is required/i },
  { code: "TKT-012", pattern: /idempotency-key header is required/i },
  { code: "TKT-013", pattern: /action is forbidden for current role or assignment/i },
  { code: "TKT-014", pattern: /ticket version conflict/i },
  { code: "TKT-015", pattern: /ticket state or assignment has changed/i },
  { code: "TKT-016", pattern: /reopen window has expired/i },
  { code: "TKT-017", pattern: /reopen request was already submitted/i },
  { code: "TKT-018", pattern: /idempotency key reused with different parameters/i },
  { code: "TKT-019", pattern: /attachment is locked as resolution\/rework\/reopen evidence/i },
];

export interface ParsedTicketError {
  httpStatus?: number;
  errorCode?: string;
  rawMessage?: string;
}

export function parseTicketError(error: unknown): ParsedTicketError {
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

    // 1. Check explicit TKT-xxx code in errorCode, code, or message
    const explicitCandidates = [
      typeof data?.errorCode === "string" ? data.errorCode : "",
      typeof data?.code === "string" ? data.code : "",
      rawMessage || "",
    ];
    for (const candidate of explicitCandidates) {
      const match = candidate.match(/\b(TKT-\d{3})\b/i);
      if (match) {
        return {
          httpStatus,
          errorCode: match[1].toUpperCase(),
          rawMessage,
        };
      }
    }

    // 2. Match backend ErrorCode.java message templates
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
    const match = error.message.match(/\b(TKT-\d{3})\b/i);
    return {
      errorCode: match ? match[1].toUpperCase() : undefined,
      rawMessage: error.message,
    };
  }

  return {};
}

/**
 * Returns true when the error is an optimistic locking / stale state 409 conflict
 * (`TKT-014`, `TKT-015`, or uncategorized HTTP 409) that requires reloading ticket detail.
 */
export function isTicketConflictError(error: unknown): boolean {
  const parsed = parseTicketError(error);
  if (parsed.errorCode === "TKT-014" || parsed.errorCode === "TKT-015") {
    return true;
  }
  if (parsed.httpStatus === 409) {
    const nonVersionConflictCodes = new Set([
      "TKT-016",
      "TKT-017",
      "TKT-018",
      "TKT-019",
    ]);
    return !parsed.errorCode || !nonVersionConflictCodes.has(parsed.errorCode);
  }
  return false;
}

/**
 * Maps backend ticket error codes (TKT-001..TKT-019) and HTTP statuses (400/403/404/409/413)
 * to the exact Vietnamese display messages from Section 6 of the Phase 3 Handoff Spec.
 */
export function mapTicketErrorMessage(
  error: unknown,
  fallback?: string,
  language: LanguageCode = "vi"
): string {
  const parsed = parseTicketError(error);
  const errorMap =
    language === "en" ? TICKET_ERROR_CODE_MAP_EN : TICKET_ERROR_CODE_MAP;
  const resolvedFallback =
    fallback ??
    (language === "en"
      ? "An error occurred. Please try again."
      : "Đã có lỗi xảy ra. Vui lòng thử lại.");

  if (parsed.errorCode && errorMap[parsed.errorCode]) {
    return errorMap[parsed.errorCode];
  }

  switch (parsed.httpStatus) {
    case 404:
      return errorMap["TKT-001"];
    case 403:
      return errorMap["TKT-013"];
    case 413:
      return errorMap["TKT-007"];
    case 409:
      return getTicketConflictReloadMessage(language);
    case 400:
      return (
        parsed.rawMessage ||
        (language === "en"
          ? "Submitted data is invalid. Please check and try again."
          : "Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại.")
      );
    default:
      return parsed.rawMessage || resolvedFallback;
  }
}
