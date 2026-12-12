import type { TicketPriority, TicketStatus } from "./models";

export type IncidentType = "ELECTRICITY" | "WATER" | "WIFI";
export type IncidentSeverity = "LOW" | "MEDIUM" | "HIGH";
export type IncidentVisibility = "PUBLIC" | "INTERNAL";
export type IncidentStatus =
  | "INVESTIGATING"
  | "IN_PROGRESS"
  | "RESTORED"
  | "CANCELLED";

export type IncidentKind =
  | "OPENED"
  | "PROGRESS"
  | "STATUS_CHANGED"
  | "AREA_CHANGED"
  | "RESTORED"
  | "REOPENED"
  | "CANCELLED"
  | "DETAILS_CHANGED"
  | "INTERNAL_NOTE";

export type IncidentAction =
  | "POST_UPDATE"
  | "ADD_INTERNAL_NOTE"
  | "START_PROGRESS"
  | "RESTORE"
  | "CANCEL"
  | "REOPEN"
  | "CHANGE_AREAS"
  | "EDIT_DETAILS"
  | "LINK_TICKETS";

export type IncidentStudentState = "ACTIVE" | "ENDED";
export type IncidentDeliveryChannel = "IN_APP" | "EMAIL";
export type IncidentDeliveryStatus =
  | "PENDING"
  | "SENDING"
  | "SENT"
  | "RETRY_SCHEDULED"
  | "FAILED"
  | "SKIPPED";

export interface IncidentAreaDto {
  nodeId: string;
  name: string;
  path: string[];
}

export interface IncidentPersonDto {
  id: string;
  fullName: string;
}

export interface IncidentSummaryResponseDto {
  id: string;
  code: string;
  type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  title: string;
  areas: IncidentAreaDto[];
  owner: IncidentPersonDto | null;
  nextUpdateDueAt?: string | null;
  updateOverdue: boolean;
  estimatedRestoreAt?: string | null;
  linkedTicketCount: number;
  createdAt: string;
}

export interface IncidentDetailResponseDto {
  id: string;
  code: string;
  version: number;
  type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  title: string;
  workaround?: string | null;
  areas: IncidentAreaDto[];
  owner: IncidentPersonDto | null;
  needsReassignment: boolean;
  detectedAt: string;
  createdAt: string;
  nextUpdateDueAt?: string | null;
  updateOverdue: boolean;
  estimatedRestoreAt?: string | null;
  restoredAt?: string | null;
  cancelledAt?: string | null;
  linkedTicketCount: number;
  lastRecipientCount: number;
  allowedActions: IncidentAction[];
  replayed: boolean;
}

export interface IncidentUpdateResponseDto {
  id: string;
  sequence: number;
  kind: IncidentKind;
  visibility: IncidentVisibility;
  message: string;
  fromStatus?: IncidentStatus | null;
  toStatus?: IncidentStatus | null;
  nextUpdateDueAt?: string | null;
  estimatedRestoreAt?: string | null;
  workaround?: string | null;
  areas: IncidentAreaDto[];
  actor: IncidentPersonDto | null;
  occurredAt: string;
  recipientCount: number;
}

export interface IncidentPreviewRequest {
  areaNodeIds: string[];
}

export interface IncidentPreviewResponseDto {
  areas: IncidentAreaDto[];
  roomCount: number;
  recipientCount: number;
}

export interface CreateIncidentRequest {
  type: IncidentType;
  severity: IncidentSeverity;
  title: string;
  areaNodeIds: string[];
  ownerId: string;
  detectedAt: string;
  message: string;
  workaround?: string | null;
  nextUpdateDueAt: string;
  estimatedRestoreAt?: string | null;
}

export interface PostIncidentUpdateRequest {
  expectedVersion: number;
  visibility: IncidentVisibility;
  message: string;
  nextUpdateDueAt?: string | null;
  estimatedRestoreAt?: string | null;
  workaround?: string | null;
}

export interface ChangeIncidentStatusRequest {
  expectedVersion: number;
  targetStatus: IncidentStatus;
  message: string;
  nextUpdateDueAt?: string | null;
  estimatedRestoreAt?: string | null;
  workaround?: string | null;
}

export interface ChangeIncidentAreasRequest {
  expectedVersion: number;
  areaNodeIds: string[];
  message: string;
  nextUpdateDueAt?: string | null;
  estimatedRestoreAt?: string | null;
  workaround?: string | null;
}

export interface EditIncidentDetailsRequest {
  expectedVersion: number;
  ownerId?: string | null;
  severity?: IncidentSeverity | null;
  title?: string | null;
  reason: string;
}

export interface IncidentTicketLinkResponseDto {
  ticketId: string;
  code: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  reporterName: string;
  roomName?: string | null;
  outsideArea: boolean;
  linkedBy: string;
  linkedAt: string;
}

export interface LinkIncidentTicketsRequest {
  ticketIds: string[];
}

export interface UnlinkIncidentTicketRequest {
  reason: string;
}

export interface IncidentDeliveryResponseDto {
  userId: string;
  fullName: string;
  roomName?: string | null;
  updateSequence: number;
  channel: IncidentDeliveryChannel;
  status: IncidentDeliveryStatus;
  attempts: number;
  lastError?: string | null;
  sentAt?: string | null;
}

export interface LinkedIncidentSummaryDto {
  id: string;
  code: string;
  title: string;
  status: IncidentStatus;
  nextUpdateDueAt?: string | null;
  estimatedRestoreAt?: string | null;
}

export interface IncidentOwnTicketDto {
  id: string;
  code: string;
  status: TicketStatus;
}

export interface StudentIncidentSummaryResponseDto {
  id: string;
  code: string;
  type: IncidentType;
  status: IncidentStatus;
  title: string;
  areas: IncidentAreaDto[];
  nextUpdateDueAt?: string | null;
  updateOverdue: boolean;
  estimatedRestoreAt?: string | null;
  affectsMyRoom: boolean;
}

export interface StudentIncidentPublicUpdateDto {
  id: string;
  sequence: number;
  kind: IncidentKind;
  message: string;
  toStatus?: IncidentStatus | null;
  occurredAt: string;
}

export interface StudentIncidentDetailResponseDto {
  id: string;
  code: string;
  type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  title: string;
  workaround?: string | null;
  areas: IncidentAreaDto[];
  contactName: string;
  createdAt: string;
  nextUpdateDueAt?: string | null;
  updateOverdue: boolean;
  estimatedRestoreAt?: string | null;
  restoredAt?: string | null;
  cancelledAt?: string | null;
  affectsMyRoom: boolean;
  myLinkedTickets: IncidentOwnTicketDto[];
  updates: StudentIncidentPublicUpdateDto[];
}

export interface IncidentListParams {
  status?: IncidentStatus[];
  type?: IncidentType;
  areaNodeId?: string;
  ownerId?: string;
  updateOverdue?: boolean;
  page?: number;
  size?: number;
}

// ================= INCIDENT METRICS =================

export type IncidentMetricType =
  | "FIRST_NOTICE"
  | "CREATED_TO_FIRST_NOTICE"
  | "FIRST_TICKET_TO_NOTICE"
  | "UPDATE_PROMISES"
  | "RESTORE";

export interface IncidentDurationMetricDto {
  medianSeconds?: number | null;
  sampleCount: number;
}

export interface IncidentPromisesMetricDto {
  met: number;
  missed: number;
  rate?: number | null;
  eligibleCount: number;
}

export interface IncidentNoticeCountDto {
  channel: IncidentDeliveryChannel;
  status: IncidentDeliveryStatus;
  count: number;
}

export interface IncidentMetricsResponseDto {
  asOf: string;
  incidentCount: number;
  cancelledCount: number;
  firstNotice: IncidentDurationMetricDto;
  firstTicketToNotice: IncidentDurationMetricDto;
  updatePromises: IncidentPromisesMetricDto;
  restore: IncidentDurationMetricDto;
  notifiedResidentCount: number;
  notices: IncidentNoticeCountDto[];
  createdToFirstNotice: IncidentDurationMetricDto;
  affectedResidentCount?: number | null;
  affectedResidentSampleCount: number;
  readResidentCount: number;
}

export interface IncidentMetricRecordDto {
  incidentId: string;
  code: string;
  status: IncidentStatus;
  updateId?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  dueAt?: string | null;
  seconds?: number | null;
  included: boolean;
  reason: string;
  affectedResidentCount?: number | null;
}

export interface IncidentMetricsParams {
  from: string;
  to: string;
  asOf?: string;
  type?: IncidentType;
  areaNodeId?: string;
  page?: number;
  size?: number;
}
