import { api } from "@/lib/axios";
import { generateIdempotencyKey } from "@/lib/ticketUtils";
import type { ApiResponse, PageResponse } from "@/types/api";
import type {
  ChangeIncidentAreasRequest,
  ChangeIncidentStatusRequest,
  CreateIncidentRequest,
  EditIncidentDetailsRequest,
  IncidentDeliveryChannel,
  IncidentDeliveryResponseDto,
  IncidentDeliveryStatus,
  IncidentDetailResponseDto,
  IncidentListParams,
  IncidentMetricRecordDto,
  IncidentMetricsParams,
  IncidentMetricsResponseDto,
  IncidentMetricType,
  IncidentPersonDto,
  IncidentPreviewRequest,
  IncidentPreviewResponseDto,
  IncidentStudentState,
  IncidentSummaryResponseDto,
  IncidentTicketLinkResponseDto,
  IncidentUpdateResponseDto,
  LinkIncidentTicketsRequest,
  PostIncidentUpdateRequest,
  StudentIncidentDetailResponseDto,
  StudentIncidentSummaryResponseDto,
  UnlinkIncidentTicketRequest,
} from "@/types/incident";

function idempotencyHeaders(idempotencyKey?: string): Record<string, string> {
  return {
    "Idempotency-Key": idempotencyKey || generateIdempotencyKey(),
  };
}

export const incidentService = {
  /** GET /api/incidents/owner-candidates — Lấy danh sách Admin/Staff làm người phụ trách. */
  async getOwnerCandidates(): Promise<IncidentPersonDto[]> {
    const { data } = await api.get<ApiResponse<IncidentPersonDto[]>>(
      "/api/incidents/owner-candidates"
    );
    return data.result;
  },

  /** POST /api/incidents/recipient-preview — Xem trước số phòng và cư dân bị ảnh hưởng. */
  async previewRecipients(
    payload: IncidentPreviewRequest
  ): Promise<IncidentPreviewResponseDto> {
    const { data } = await api.post<ApiResponse<IncidentPreviewResponseDto>>(
      "/api/incidents/recipient-preview",
      payload
    );
    return data.result;
  },

  /** POST /api/incidents — Tạo sự cố mới và phát thông báo mở đầu. */
  async createIncident(
    payload: CreateIncidentRequest,
    idempotencyKey?: string
  ): Promise<IncidentDetailResponseDto> {
    const { data } = await api.post<ApiResponse<IncidentDetailResponseDto>>(
      "/api/incidents",
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /** GET /api/incidents — Lấy danh sách sự cố phân trang theo bộ lọc. */
  async listIncidents(
    params?: IncidentListParams
  ): Promise<PageResponse<IncidentSummaryResponseDto>> {
    const searchParams = new URLSearchParams();
    if (params?.status) {
      for (const st of params.status) {
        searchParams.append("status", st);
      }
    }
    if (params?.type) searchParams.set("type", params.type);
    if (params?.areaNodeId) searchParams.set("areaNodeId", params.areaNodeId);
    if (params?.ownerId) searchParams.set("ownerId", params.ownerId);
    if (params?.updateOverdue !== undefined) {
      searchParams.set("updateOverdue", String(params.updateOverdue));
    }
    searchParams.set("page", String(params?.page ?? 0));
    searchParams.set("size", String(params?.size ?? 20));

    const { data } = await api.get<
      ApiResponse<PageResponse<IncidentSummaryResponseDto>>
    >("/api/incidents", { params: searchParams });
    return data.result;
  },

  /** GET /api/incidents/{id} — Lấy chi tiết sự cố kèm version và allowedActions. */
  async getIncidentDetail(id: string): Promise<IncidentDetailResponseDto> {
    const { data } = await api.get<ApiResponse<IncidentDetailResponseDto>>(
      `/api/incidents/${id}`
    );
    return data.result;
  },

  /** GET /api/incidents/{id}/updates — Lấy dòng thời gian cập nhật (mới nhất trước). */
  async getIncidentUpdates(
    id: string,
    params?: { page?: number; size?: number }
  ): Promise<PageResponse<IncidentUpdateResponseDto>> {
    const { data } = await api.get<
      ApiResponse<PageResponse<IncidentUpdateResponseDto>>
    >(`/api/incidents/${id}/updates`, {
      params: {
        page: params?.page ?? 0,
        size: params?.size ?? 20,
      },
    });
    return data.result;
  },

  /** POST /api/incidents/{id}/updates — Đăng cập nhật công khai hoặc ghi chú nội bộ. */
  async postUpdate(
    id: string,
    payload: PostIncidentUpdateRequest,
    idempotencyKey?: string
  ): Promise<IncidentDetailResponseDto> {
    const { data } = await api.post<ApiResponse<IncidentDetailResponseDto>>(
      `/api/incidents/${id}/updates`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /** POST /api/incidents/{id}/status — Chuyển trạng thái sự cố (IN_PROGRESS, RESTORED, CANCELLED, REOPEN). */
  async changeStatus(
    id: string,
    payload: ChangeIncidentStatusRequest,
    idempotencyKey?: string
  ): Promise<IncidentDetailResponseDto> {
    const { data } = await api.post<ApiResponse<IncidentDetailResponseDto>>(
      `/api/incidents/${id}/status`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /** PUT /api/incidents/{id}/areas — Cập nhật khu vực ảnh hưởng của sự cố. */
  async changeAreas(
    id: string,
    payload: ChangeIncidentAreasRequest,
    idempotencyKey?: string
  ): Promise<IncidentDetailResponseDto> {
    const { data } = await api.put<ApiResponse<IncidentDetailResponseDto>>(
      `/api/incidents/${id}/areas`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /** PATCH /api/incidents/{id} — Chỉnh sửa người phụ trách, mức độ hoặc tiêu đề sự cố. */
  async editDetails(
    id: string,
    payload: EditIncidentDetailsRequest,
    idempotencyKey?: string
  ): Promise<IncidentDetailResponseDto> {
    const { data } = await api.patch<ApiResponse<IncidentDetailResponseDto>>(
      `/api/incidents/${id}`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /** GET /api/incidents/{id}/ticket-links — Lấy danh sách phiếu hỗ trợ đang liên kết. */
  async getTicketLinks(id: string): Promise<IncidentTicketLinkResponseDto[]> {
    const { data } = await api.get<ApiResponse<IncidentTicketLinkResponseDto[]>>(
      `/api/incidents/${id}/ticket-links`
    );
    return data.result;
  },

  /** POST /api/incidents/{id}/ticket-links — Liên kết thêm phiếu hỗ trợ vào sự cố. */
  async linkTickets(
    id: string,
    payload: LinkIncidentTicketsRequest,
    idempotencyKey?: string
  ): Promise<IncidentTicketLinkResponseDto[]> {
    const { data } = await api.post<ApiResponse<IncidentTicketLinkResponseDto[]>>(
      `/api/incidents/${id}/ticket-links`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /** POST /api/incidents/{id}/ticket-links/{ticketId}/unlink — Hủy liên kết phiếu hỗ trợ kèm lý do. */
  async unlinkTicket(
    id: string,
    ticketId: string,
    payload: UnlinkIncidentTicketRequest,
    idempotencyKey?: string
  ): Promise<IncidentTicketLinkResponseDto[]> {
    const { data } = await api.post<ApiResponse<IncidentTicketLinkResponseDto[]>>(
      `/api/incidents/${id}/ticket-links/${ticketId}/unlink`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /** GET /api/incidents/{id}/deliveries — Lấy nhật ký gửi thông báo sự cố. */
  async getDeliveries(
    id: string,
    params?: {
      updateId?: string;
      channel?: IncidentDeliveryChannel;
      status?: IncidentDeliveryStatus;
      page?: number;
      size?: number;
    }
  ): Promise<PageResponse<IncidentDeliveryResponseDto>> {
    const { data } = await api.get<
      ApiResponse<PageResponse<IncidentDeliveryResponseDto>>
    >(`/api/incidents/${id}/deliveries`, {
      params: {
        ...(params?.updateId ? { updateId: params.updateId } : {}),
        ...(params?.channel ? { channel: params.channel } : {}),
        ...(params?.status ? { status: params.status } : {}),
        page: params?.page ?? 0,
        size: params?.size ?? 20,
      },
    });
    return data.result;
  },

  /** GET /api/users/me/incidents — Sinh viên: lấy danh sách sự cố liên quan. */
  async getMyIncidents(params?: {
    state?: IncidentStudentState;
    page?: number;
    size?: number;
  }): Promise<PageResponse<StudentIncidentSummaryResponseDto>> {
    const { data } = await api.get<
      ApiResponse<PageResponse<StudentIncidentSummaryResponseDto>>
    >("/api/users/me/incidents", {
      params: {
        ...(params?.state ? { state: params.state } : {}),
        page: params?.page ?? 0,
        size: params?.size ?? 20,
      },
    });
    return data.result;
  },

  /** GET /api/users/me/incidents/{id} — Sinh viên: lấy chi tiết sự cố và cập nhật công khai. */
  async getMyIncidentDetail(
    id: string
  ): Promise<StudentIncidentDetailResponseDto> {
    const { data } = await api.get<ApiResponse<StudentIncidentDetailResponseDto>>(
      `/api/users/me/incidents/${id}`
    );
    return data.result;
  },

  /** GET /api/incidents/metrics — Lấy tổng hợp KPI sự cố (Admin, Staff, Manager). */
  async getMetrics(
    params: IncidentMetricsParams
  ): Promise<IncidentMetricsResponseDto> {
    const { data } = await api.get<ApiResponse<IncidentMetricsResponseDto>>(
      "/api/incidents/metrics",
      {
        params: {
          from: params.from,
          to: params.to,
          ...(params.asOf ? { asOf: params.asOf } : {}),
          ...(params.type ? { type: params.type } : {}),
          ...(params.areaNodeId ? { areaNodeId: params.areaNodeId } : {}),
        },
      }
    );
    return data.result;
  },

  /** GET /api/incidents/metrics/records — Đối soát bản ghi KPI sự cố (Admin, Staff). */
  async getMetricRecords(
    params: IncidentMetricsParams & { metric: IncidentMetricType }
  ): Promise<PageResponse<IncidentMetricRecordDto>> {
    const { data } = await api.get<
      ApiResponse<PageResponse<IncidentMetricRecordDto>>
    >("/api/incidents/metrics/records", {
      params: {
        metric: params.metric,
        from: params.from,
        to: params.to,
        ...(params.asOf ? { asOf: params.asOf } : {}),
        ...(params.type ? { type: params.type } : {}),
        ...(params.areaNodeId ? { areaNodeId: params.areaNodeId } : {}),
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
    });
    return data.result;
  },
};
