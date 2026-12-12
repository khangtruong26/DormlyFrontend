import axios from "axios";
import type { PlacementFailureCode } from "@/types/models";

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

export function getPlacementFailureMessage(
  code?: PlacementFailureCode | string | null,
  fallback?: string | null
): string {
  if (code && code in PLACEMENT_FAILURE_MESSAGES) {
    return PLACEMENT_FAILURE_MESSAGES[code as PlacementFailureCode];
  }
  return fallback || PLACEMENT_FAILURE_MESSAGES.UNEXPECTED_ERROR;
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
  defaultMessage = "Không thể thực hiện xếp/chuyển phòng."
): ParsedPlacementError {
  if (!axios.isAxiosError<BackendErrorPayload>(err)) {
    return {
      message: err instanceof Error ? err.message : defaultMessage,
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

    return {
      status,
      code: isLockBusy ? "ALLOCATION_BUSY" : rejectedCode,
      message:
        backendMsg ||
        (isLockBusy
          ? PLACEMENT_FAILURE_MESSAGES.ALLOCATION_BUSY
          : "Yêu cầu đã thay đổi trạng thái hoặc xung đột dữ liệu, hệ thống sẽ tải lại."),
      isBusy: isLockBusy,
      isConflict: true,
    };
  }

  if (rejectedCode && rejectedCode in PLACEMENT_FAILURE_MESSAGES) {
    return {
      status,
      code: rejectedCode as PlacementFailureCode,
      message: getPlacementFailureMessage(rejectedCode, firstError?.message),
      isBusy: rejectedCode === "ALLOCATION_BUSY",
      isConflict: false,
    };
  }

  return {
    status,
    code: rejectedCode,
    message: firstError?.message || data?.message || err.message || defaultMessage,
    isBusy: false,
    isConflict: false,
  };
}
