import { api } from "@/lib/axios";
import type { ApiResponse, PageResponse } from "@/types/api";
import type {
  NotificationRequest,
  NotificationLog,
  ChannelType,
  InboxNotificationResponseDto,
} from "@/types/models";

export interface SendNotificationResult {
  eventId: string;
  status: string;
}

export interface SendMultiNotificationResult {
  eventIds: string[];
  channels: ChannelType[];
  status: string;
}

export const notificationService = {
  /**
   * Send notification via single channel (Kafka async)
   */
  async send(payload: NotificationRequest): Promise<SendNotificationResult> {
    const { data } = await api.post<SendNotificationResult>(
      "/api/notifications",
      payload
    );
    return data;
  },

  /**
   * Send notification via multiple channels (Kafka async)
   */
  async sendMulti(
    payload: NotificationRequest,
    channels: ChannelType[]
  ): Promise<SendMultiNotificationResult> {
    const { data } = await api.post<SendMultiNotificationResult>(
      "/api/notifications/multi",
      payload,
      { params: { channels: channels.join(",") } }
    );
    return data;
  },

  /**
   * Query notification history logs
   */
  async getLogs(params?: {
    recipient?: string;
    channel?: ChannelType;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<NotificationLog>> {
    const { data } = await api.get<PageResponse<NotificationLog>>(
      "/api/notifications/logs",
      { params }
    );
    return data;
  },

  /**
   * Check status of a single notification event
   */
  async getLog(eventId: string): Promise<NotificationLog> {
    const { data } = await api.get<NotificationLog>(
      `/api/notifications/logs/${eventId}`
    );
    return data;
  },

  /** GET /api/users/me/notifications — Student: get own inbox notifications. */
  async getMyNotifications(params?: {
    page?: number;
    size?: number;
    unreadOnly?: boolean;
  }): Promise<PageResponse<InboxNotificationResponseDto>> {
    const { data } = await api.get<
      ApiResponse<PageResponse<InboxNotificationResponseDto>>
    >("/api/users/me/notifications", {
      params: {
        page: params?.page ?? 0,
        size: params?.size ?? 20,
        ...(params?.unreadOnly !== undefined
          ? { unreadOnly: params.unreadOnly }
          : {}),
      },
    });
    return data.result;
  },

  /** GET /api/users/me/notifications/unread-count — Student: get unread incident notice count. */
  async getUnreadCount(): Promise<{ count: number }> {
    const { data } = await api.get<ApiResponse<{ count: number }>>(
      "/api/users/me/notifications/unread-count"
    );
    return data.result;
  },

  /** POST /api/users/me/notifications/{noticeId}/read — Student: mark an incident notice as read. */
  async markRead(noticeId: string): Promise<InboxNotificationResponseDto> {
    const { data } = await api.post<ApiResponse<InboxNotificationResponseDto>>(
      `/api/users/me/notifications/${encodeURIComponent(noticeId)}/read`
    );
    return data.result;
  },
};
