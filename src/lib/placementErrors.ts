import axios from "axios";
import type { PlacementFailureCode } from "@/types/models";
import type { LanguageCode } from "@/i18n/types";

export const PLACEMENT_FAILURE_MESSAGES: Record<PlacementFailureCode, string> = {
  ROOM_NOT_CONFIGURED: "Phòng chưa được cấu hình sức chứa.",
  ROOM_UNAVAILABLE: "Phòng hiện không mở nhận sinh viên.",
  ROOM_FULL: "Phòng đã hết chỗ trống trong khoảng thời gian yêu cầu.",
  GENDER_NOT_ALLOWED: "Giới tính của sinh viên không phù hợp với chính sách phòng hoặc cư dân hiện tại.",
  GENDER_UNVERIFIABLE: "Chưa xác minh được giới tính của sinh viên hoặc người đang ở cùng phòng.",
  STUDENT_ALREADY_ASSIGNED: "Sinh viên đã được xếp phòng trong khoảng thời gian này.",
  INVALID_PERIOD: "Ngày kết thúc phải sau ngày bắt đầu.",
  NO_ELIGIBLE_ROOM: "Không tìm thấy phòng phù hợp để xếp tự động.",
  SAME_ROOM: "Phòng đích trùng với phòng hiện tại của sinh viên.",
  STUDENT_NOT_IN_SOURCE_ROOM: "Sinh viên không còn ở phòng nguồn trong yêu cầu chuyển.",
  ALLOCATION_BUSY: "Hệ thống xếp phòng đang bận xử lý yêu cầu khác, vui lòng thử lại.",
  UNEXPECTED_ERROR: "Đã xảy ra lỗi không xác định khi xếp/chuyển phòng, vui lòng thử lại.",
};

export const PLACEMENT_FAILURE_MESSAGES_EN: Record<PlacementFailureCode, string> = {
  ROOM_NOT_CONFIGURED: "Room capacity is not configured.",
  ROOM_UNAVAILABLE: "Room is currently unavailable for student placement.",
  ROOM_FULL: "Room is full for the requested period.",
  GENDER_NOT_ALLOWED: "Student's gender does not match the room policy or current residents.",
  GENDER_UNVERIFIABLE: "Unable to verify gender of the student or current roommates.",
  STUDENT_ALREADY_ASSIGNED: "Student is already assigned to a room during this period.",
  INVALID_PERIOD: "End date must be after start date.",
  NO_ELIGIBLE_ROOM: "No eligible room found for automatic placement.",
  SAME_ROOM: "Target room is the same as the student's current room.",
  STUDENT_NOT_IN_SOURCE_ROOM: "Student is no longer in the source room for this transfer request.",
  ALLOCATION_BUSY: "Allocation system is busy processing another request, please try again.",
  UNEXPECTED_ERROR: "An unexpected error occurred during placement/transfer, please try again.",
};

export function getPlacementFailureMessage(
  code?: PlacementFailureCode | string | null,
  fallback?: string | null,
  language: LanguageCode = "vi"
): string {
  const map = language === "en" ? PLACEMENT_FAILURE_MESSAGES_EN : PLACEMENT_FAILURE_MESSAGES;
  if (code && code in map) {
    return map[code as PlacementFailureCode];
  }
  return fallback || map.UNEXPECTED_ERROR;
}

interface BackendFieldError {
  field?: string;
  message?: string;
  rejectedValue?: string;
}

interface BackendErrorPayload {
  code?: number;
  message?: string;
  result?: BackendFieldError[] | unknown;
}

export interface ParsedPlacementError {
  status?: number;
  code?: PlacementFailureCode | string;
  message: string;
  isBusy: boolean;
  isConflict: boolean;
}

export function extractPlacementError(
  err: unknown,
  defaultMessage?: string,
  language: LanguageCode = "vi"
): ParsedPlacementError {
  const resolvedDefault =
    defaultMessage ??
    (language === "en"
      ? "Unable to perform room placement/transfer."
      : "Không thể thực hiện xếp/chuyển phòng.");

  if (!axios.isAxiosError<BackendErrorPayload>(err)) {
    return {
      message: err instanceof Error ? err.message : resolvedDefault,
      isBusy: false,
      isConflict: false,
    };
  }

  const status = err.response?.status;
  const data = err.response?.data;

  const firstError = Array.isArray(data?.result)
    ? (data.result[0] as BackendFieldError | undefined)
    : undefined;
  const rejectedCode = firstError?.rejectedValue;

  if (status === 409) {
    const backendMsg = firstError?.message || data?.message || "";
    const isLockBusy =
      rejectedCode === "ALLOCATION_BUSY" ||
      /busy|lock|bận/i.test(backendMsg);
    const conflictFallback =
      language === "en"
        ? "Request status has changed or a data conflict occurred; reloading."
        : "Yêu cầu đã thay đổi trạng thái hoặc xung đột dữ liệu, hệ thống sẽ tải lại.";

    return {
      status,
      code: isLockBusy ? "ALLOCATION_BUSY" : rejectedCode,
      message:
        backendMsg ||
        (isLockBusy
          ? getPlacementFailureMessage("ALLOCATION_BUSY", undefined, language)
          : conflictFallback),
      isBusy: isLockBusy,
      isConflict: true,
    };
  }

  if (rejectedCode && rejectedCode in PLACEMENT_FAILURE_MESSAGES) {
    return {
      status,
      code: rejectedCode as PlacementFailureCode,
      message: getPlacementFailureMessage(rejectedCode, firstError?.message, language),
      isBusy: rejectedCode === "ALLOCATION_BUSY",
      isConflict: false,
    };
  }

  return {
    status,
    code: rejectedCode,
    message: firstError?.message || data?.message || err.message || resolvedDefault,
    isBusy: false,
    isConflict: false,
  };
}
