import { api, apiWithFile, baseUrl } from "@/lib/axios";
import { generateIdempotencyKey } from "@/lib/ticketUtils";
import {
  mapTicketErrorMessage,
  isTicketConflictError,
  TICKET_CONFLICT_RELOAD_MESSAGE,
} from "@/lib/ticketErrors";
import type { ApiResponse, PageResponse } from "@/types/api";
import type {
  TicketSummaryResponseDto,
  TicketDetailResponseDto,
  TicketCommentResponseDto,
  TicketReopenRequestDto,
  TicketStatus,
  CreateTicketRequest,
  CreateTicketCommentRequest,
  TicketVersionRequest,
  TicketReasonRequest,
  TicketStartRequest,
  TicketResolveRequest,
  TicketReopenReviewRequestPayload,
  TicketStatusUpdateRequest,
  TicketPriorityUpdateRequest,
  TicketDueDateUpdateRequest,
  TicketAssigneesUpdateRequest,
  TicketFilterParams,
  TicketBoardResponse,
  TicketMetricsParams,
  TicketMetricsResponseDto,
  TicketMetricRecordDto,
  TicketMetricType,
} from "@/types/models";

export {
  mapTicketErrorMessage,
  isTicketConflictError,
  TICKET_CONFLICT_RELOAD_MESSAGE,
};

function buildMultipart(data: unknown, files?: File[]): FormData {
  const formData = new FormData();
  // Backend reads part "data" using @RequestPart -> send as application/json Blob
  formData.append(
    "data",
    new Blob([JSON.stringify(data)], { type: "application/json" })
  );
  if (files && files.length > 0) {
    files.forEach((file) => formData.append("files", file));
  }
  return formData;
}

function idempotencyHeaders(idempotencyKey?: string): Record<string, string> {
  return {
    "Idempotency-Key": idempotencyKey || generateIdempotencyKey(),
  };
}

function normalizeBackendMetric(metric?: TicketMetricType): string | undefined {
  if (!metric) return undefined;
  const map: Record<string, string> = {
    FIRST_RESPONSE_TIME: "FIRST_RESPONSE",
    RESOLUTION_TIME: "FIRST_RESOLUTION",
    REOPEN_RATE: "CLOSED_REOPEN",
    REWORK_RATE: "REWORK",
    BREACH_RATE: "TICKET_SLA",
    AUTO_CLOSE_RATE: "CLOSURE",
  };
  return map[metric] ?? metric;
}

function normalizeBoard(
  raw?: Partial<Record<TicketStatus, TicketSummaryResponseDto[]>>
): TicketBoardResponse {
  return {
    OPEN: raw?.OPEN ?? [],
    IN_PROGRESS: raw?.IN_PROGRESS ?? [],
    RESOLVED: raw?.RESOLVED ?? [],
    CLOSED: raw?.CLOSED ?? [],
    REJECTED: raw?.REJECTED ?? [],
  };
}

export const ticketService = {
  // ================= STUDENT ME ENDPOINTS (/api/users/me/tickets) =================

  /**
   * Student: Create a new support ticket (with optional file attachments)
   */
  async createTicket(
    payload: CreateTicketRequest,
    files?: File[]
  ): Promise<TicketDetailResponseDto> {
    const formData = buildMultipart(payload, files);
    const { data } = await apiWithFile.post<ApiResponse<TicketDetailResponseDto>>(
      "/api/users/me/tickets",
      formData,
      { headers: { "Content-Type": undefined } }
    );
    return data.result;
  },

  /**
   * Student: Get my ticket list (optional filter by status)
   */
  async getMyTickets(status?: TicketStatus): Promise<TicketSummaryResponseDto[]> {
    const { data } = await api.get<ApiResponse<TicketSummaryResponseDto[]>>(
      "/api/users/me/tickets",
      { params: status ? { status } : undefined }
    );
    return data.result;
  },

  /**
   * Student: Get ticket details by ID
   */
  async getMyTicketDetail(ticketId: string): Promise<TicketDetailResponseDto> {
    const { data } = await api.get<ApiResponse<TicketDetailResponseDto>>(
      `/api/users/me/tickets/${ticketId}`
    );
    return data.result;
  },

  /**
   * Student: Add comment to own ticket (with optional attachments)
   */
  async addComment(
    ticketId: string,
    payload: CreateTicketCommentRequest,
    files?: File[]
  ): Promise<TicketCommentResponseDto> {
    const bodyPayload = {
      body: payload.body ?? payload.content ?? "",
      internal: false,
    };
    const formData = buildMultipart(bodyPayload, files);
    const { data } = await apiWithFile.post<ApiResponse<TicketCommentResponseDto>>(
      `/api/users/me/tickets/${ticketId}/comments`,
      formData,
      { headers: { "Content-Type": undefined } }
    );
    return data.result;
  },

  /**
   * Student Phase 3: Confirm ticket resolution (RESOLVED -> CLOSED)
   */
  async confirmTicket(
    ticketId: string,
    payload: TicketVersionRequest,
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const { data } = await api.post<ApiResponse<TicketDetailResponseDto>>(
      `/api/users/me/tickets/${ticketId}/confirm`,
      { expectedVersion: payload.expectedVersion },
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /**
   * Student Phase 3: Request rework on a RESOLVED ticket (RESOLVED -> IN_PROGRESS, cycleNo + 1)
   */
  async requestRework(
    ticketId: string,
    payload: TicketReasonRequest,
    files?: File[],
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const formData = buildMultipart(
      {
        expectedVersion: payload.expectedVersion,
        reason: payload.reason.trim(),
      },
      files
    );
    const { data } = await apiWithFile.post<ApiResponse<TicketDetailResponseDto>>(
      `/api/users/me/tickets/${ticketId}/request-rework`,
      formData,
      {
        headers: {
          "Content-Type": undefined,
          ...idempotencyHeaders(idempotencyKey),
        },
      }
    );
    return data.result;
  },

  /**
   * Student Phase 3: Submit a reopen request on a CLOSED ticket (within 7-day window)
   */
  async submitReopenRequest(
    ticketId: string,
    payload: TicketReasonRequest,
    files?: File[],
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const formData = buildMultipart(
      {
        expectedVersion: payload.expectedVersion,
        reason: payload.reason.trim(),
      },
      files
    );
    const { data } = await apiWithFile.post<ApiResponse<TicketDetailResponseDto>>(
      `/api/users/me/tickets/${ticketId}/reopen-requests`,
      formData,
      {
        headers: {
          "Content-Type": undefined,
          ...idempotencyHeaders(idempotencyKey),
        },
      }
    );
    return data.result;
  },

  /**
   * Student Phase 3: List reopen requests for own ticket
   */
  async getMyReopenRequests(ticketId: string): Promise<TicketReopenRequestDto[]> {
    const { data } = await api.get<ApiResponse<TicketReopenRequestDto[]>>(
      `/api/users/me/tickets/${ticketId}/reopen-requests`
    );
    return data.result;
  },

  // ================= STAFF & ADMIN ENDPOINTS (/api/tickets) =================

  /**
   * Admin/Staff: List tickets with pagination and filtering
   */
  async listTickets(
    params?: TicketFilterParams
  ): Promise<PageResponse<TicketSummaryResponseDto>> {
    const { data } = await api.get<ApiResponse<PageResponse<TicketSummaryResponseDto>>>(
      "/api/tickets",
      { params }
    );
    return data.result;
  },

  /**
   * Admin/Staff Phase 3: Get 5-column Kanban Board grouped by status
   */
  async getBoard(): Promise<TicketBoardResponse> {
    const { data } = await api.get<
      ApiResponse<Partial<Record<TicketStatus, TicketSummaryResponseDto[]>>>
    >("/api/tickets/board");
    return normalizeBoard(data.result);
  },

  /**
   * Admin/Staff: Get ticket detail
   */
  async getTicketDetail(ticketId: string): Promise<TicketDetailResponseDto> {
    const { data } = await api.get<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}`
    );
    return data.result;
  },

  /**
   * Staff Phase 3: Claim ticket (adds current staff to assignees)
   */
  async claimTicket(
    ticketId: string,
    payload: TicketVersionRequest,
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const { data } = await api.post<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}/claim`,
      { expectedVersion: payload.expectedVersion },
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /**
   * Staff Phase 3: Start working on an OPEN ticket (OPEN -> IN_PROGRESS)
   * Calls TicketAdminController PATCH /api/tickets/{ticketId}/status which delegates to lifecycleService.start().
   */
  async startTicket(
    ticketId: string,
    payload: TicketStartRequest,
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const { data } = await api.patch<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}/status`,
      {
        status: "IN_PROGRESS",
        expectedVersion: payload.expectedVersion,
        reason: payload.note.trim(),
      },
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /**
   * Staff Phase 3: Resolve ticket with mandatory resolutionNote (10-4000 chars) and optional evidence files
   */
  async resolveTicket(
    ticketId: string,
    payload: TicketResolveRequest,
    files?: File[],
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const formData = buildMultipart(
      {
        expectedVersion: payload.expectedVersion,
        resolutionNote: payload.note.trim(),
      },
      files
    );
    const { data } = await apiWithFile.post<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}/resolve`,
      formData,
      {
        headers: {
          "Content-Type": undefined,
          ...idempotencyHeaders(idempotencyKey),
        },
      }
    );
    return data.result;
  },

  /**
   * Admin Phase 3: List reopen requests for a ticket
   */
  async getReopenRequests(ticketId: string): Promise<TicketReopenRequestDto[]> {
    const { data } = await api.get<ApiResponse<TicketReopenRequestDto[]>>(
      `/api/tickets/${ticketId}/reopen-requests`
    );
    return data.result;
  },

  /**
   * Admin Phase 3: Approve or reject a pending reopen request
   */
  async reviewReopenRequest(
    ticketId: string,
    requestId: string,
    payload: TicketReopenReviewRequestPayload,
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const body = {
      expectedVersion: payload.expectedVersion,
      decision: payload.approved ? "APPROVE" : "REJECT",
      reason: payload.reviewNote.trim(),
      ...(payload.assigneeIds && payload.assigneeIds.length > 0
        ? { assigneeIds: payload.assigneeIds }
        : {}),
    };
    const { data } = await api.post<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}/reopen-requests/${requestId}/review`,
      body,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /**
   * Admin/Staff/Manager Phase 3: Get SLA & operational metrics summary
   * GET /api/tickets/metrics
   */
  async getMetrics(
    params?: TicketMetricsParams
  ): Promise<TicketMetricsResponseDto> {
    const queryParams: Record<string, unknown> = {};
    if (params?.from) queryParams.from = params.from;
    if (params?.to) queryParams.to = params.to;
    if (params?.asOf) queryParams.asOf = params.asOf;
    if (params?.category) queryParams.category = params.category;
    if (params?.priority) queryParams.priority = params.priority;
    if (params?.buildingNodeId) queryParams.buildingNodeId = params.buildingNodeId;
    if (params?.unassigned) {
      queryParams.unassigned = true;
    } else if (params?.assigneeId) {
      queryParams.assigneeId = params.assigneeId;
    }
    if (params?.cohort) queryParams.cohort = params.cohort;

    const { data } = await api.get<ApiResponse<TicketMetricsResponseDto>>(
      "/api/tickets/metrics",
      { params: queryParams }
    );
    return data.result;
  },

  /**
   * Admin/Staff Phase 3: Get paginated drill-down records for a specific SLA metric
   * GET /api/tickets/metrics/records
   */
  async getMetricRecords(
    params: TicketMetricsParams & { metric: TicketMetricType }
  ): Promise<PageResponse<TicketMetricRecordDto>> {
    const queryParams: Record<string, unknown> = {
      metric: normalizeBackendMetric(params.metric),
      page: params.page ?? 0,
      size: params.size ?? 20,
    };
    if (params.from) queryParams.from = params.from;
    if (params.to) queryParams.to = params.to;
    if (params.asOf) queryParams.asOf = params.asOf;
    if (params.category) queryParams.category = params.category;
    if (params.priority) queryParams.priority = params.priority;
    if (params.buildingNodeId) queryParams.buildingNodeId = params.buildingNodeId;
    if (params.unassigned) {
      queryParams.unassigned = true;
    } else if (params.assigneeId) {
      queryParams.assigneeId = params.assigneeId;
    }
    if (params.cohort) queryParams.cohort = params.cohort;

    const { data } = await api.get<ApiResponse<PageResponse<TicketMetricRecordDto>>>(
      "/api/tickets/metrics/records",
      { params: queryParams }
    );
    return data.result;
  },

  /**
   * Admin/Staff: Update ticket status (Phase 3 optimistic locking + Idempotency-Key)
   */
  async updateStatus(
    ticketId: string,
    payload: TicketStatusUpdateRequest,
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const { data } = await api.patch<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}/status`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /**
   * Admin: Update ticket priority (Phase 3 optimistic locking + Idempotency-Key)
   */
  async updatePriority(
    ticketId: string,
    payload: TicketPriorityUpdateRequest,
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const { data } = await api.patch<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}/priority`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /**
   * Admin: Update ticket due date (Phase 3 optimistic locking + Idempotency-Key)
   */
  async updateDueDate(
    ticketId: string,
    payload: TicketDueDateUpdateRequest,
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const { data } = await api.patch<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}/due-date`,
      payload,
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /**
   * Admin: Update assigned staff (Phase 3 optimistic locking + Idempotency-Key)
   */
  async updateAssignees(
    ticketId: string,
    payload: TicketAssigneesUpdateRequest,
    idempotencyKey?: string
  ): Promise<TicketDetailResponseDto> {
    const userIds = payload.userIds ?? payload.assigneeIds ?? [];
    const { data } = await api.put<ApiResponse<TicketDetailResponseDto>>(
      `/api/tickets/${ticketId}/assignees`,
      {
        userIds,
        expectedVersion: payload.expectedVersion,
        reason: payload.reason,
      },
      { headers: idempotencyHeaders(idempotencyKey) }
    );
    return data.result;
  },

  /**
   * Admin/Staff: Add staff comment to ticket (supports internal notes and attachments)
   */
  async addAdminComment(
    ticketId: string,
    payload: CreateTicketCommentRequest,
    files?: File[]
  ): Promise<TicketCommentResponseDto> {
    const bodyPayload = {
      body: payload.body ?? payload.content ?? "",
      internal: payload.internal ?? false,
    };
    const formData = buildMultipart(bodyPayload, files);
    const { data } = await apiWithFile.post<ApiResponse<TicketCommentResponseDto>>(
      `/api/tickets/${ticketId}/comments`,
      formData,
      { headers: { "Content-Type": undefined } }
    );
    return data.result;
  },

  // ================= ATTACHMENTS =================

  /**
   * Resolve full URL for downloading/viewing a ticket attachment.
   * Supports both backend relative URLs (`/api/ticket-attachments/...`) and stored filenames.
   */
  getAttachmentUrl(urlOrFileName: string): string {
    if (!urlOrFileName) return "";
    if (/^https?:\/\//i.test(urlOrFileName)) return urlOrFileName;
    if (urlOrFileName.startsWith("/")) return `${baseUrl}${urlOrFileName}`;
    return `${baseUrl}/api/ticket-attachments/${urlOrFileName}`;
  },

  /**
   * Delete ticket attachment
   */
  async deleteAttachment(id: string): Promise<void> {
    await api.delete<ApiResponse<void>>(`/api/ticket-attachments/${id}`);
  },
};
