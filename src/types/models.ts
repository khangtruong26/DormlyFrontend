// Complete data models mapping from Dormly Backend (Spring Boot 3.5)
import type { LinkedIncidentSummaryDto } from "./incident";

// ================= AUTH MODELS =================
export interface LoginRequest {
  email: string;
  password?: string;
}

export interface RegisterRequest {
  email: string;
  password?: string;
  fullName: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | string;
  code?: string;
}

export interface ForgotPasswordRequest {
  email: string;
  newPassword?: string;
  confirmPassword?: string;
  code?: string;
}

export interface FirebaseLoginRequest {
  token: string;
  idToken?: string;
}

export interface AuthTokensResponse {
  accessToken: string;
  fullName: string;
  roles: string[];
}

// ================= USER MODELS =================
export interface UserResponseDto {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  isActive: boolean;
  roles: string[];
  gender?: string;
  avatar?: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface UserRequest {
  email: string;
  password?: string;
  fullName: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  roles?: string[];
  avatar?: string;
}

export interface ChangePasswordRequest {
  oldPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export interface ResidentResponseDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  dateOfBirth?: string | null;
  studentCode?: string | null;
  isActive: boolean;
  createdAt?: string | null;
}

export interface MyProfileUpdateRequest {
  fullName?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  email?: string;
}

// ================= STUDENT PROFILE MODELS =================
export interface StudentProfileResponseDto {
  id: string;
  studentCode?: string;
  major?: string;
  identityNumber?: string;
  startYear?: number;
  endYear?: number;
  sleepTime?: string;
  wakeUpTime?: string;
  sleepScore?: number;
  wakeScore?: number;
  quietPreference?: number;
  quietPreferenceScore?: number;
  socialPreference?: number;
  socialPreferenceScore?: number;
  studyHabit?: number;
  studyHabitScore?: number;
  routineStrictness?: number;
  routineStrictnessScore?: number;
  adaptability?: number;
  adaptabilityScore?: number;
  roommatePreference?: string;
  friendName?: string;
  friendStudentId?: string;
  friendBlock?: string;
  friendFloor?: string;
  friendRoom?: string;
  sleepRhythmScore?: number;
  wakeRhythmScore?: number;
  calculationVersion?: string;
  calculatedAt?: string;
  traits?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentProfileRequest {
  studentCode?: string;
  major?: string;
  identityNumber?: string;
  startYear?: number;
  endYear?: number;
  sleepTime?: string;
  wakeUpTime?: string;
  quietPreference?: number;
  socialPreference?: number;
  studyHabit?: number;
  routineStrictness?: number;
  adaptability?: number;
  roommatePreference?: string;
  friendName?: string;
  friendStudentId?: string;
  friendBlock?: string;
  friendFloor?: string;
  friendRoom?: string;
  traits?: string[];
}

// ================= USER DOCUMENT MODELS =================
export type DocumentType = "CITIZEN_ID" | "STUDENT_CARD" | "OTHER" | string;
export type DocumentStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface UserDocumentResponseDto {
  id: string;
  userId: string;
  documentType: DocumentType;
  fileName: string;
  originalFileName: string;
  fileSize: number;
  contentType: string;
  fileUrl: string;
  status: DocumentStatus;
  rejectReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminDocumentStatusRequest {
  status: DocumentStatus;
  rejectReason?: string;
}

// ================= BUILDING & NODE MODELS =================
export type GenderPolicy = "MALE" | "FEMALE" | "COED" | "ALL" | string;

export interface BuildingNodeResponseDto {
  id: string;
  parentId?: string;
  nodeTypeId: string;
  name: string;
  description?: string;
  maxCapacity?: number;
  currentOccupancy?: number;
  genderPolicy?: GenderPolicy;
  status?: string;
  children?: BuildingNodeResponseDto[];
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface BuildingNodeRequest {
  parentId?: string;
  nodeTypeId: string;
  name: string;
  description?: string;
  maxCapacity?: number;
  genderPolicy?: GenderPolicy;
  status?: string;
}

export interface NodeTypeResponseDto {
  id: string;
  name: string;
  level: number;
  description?: string;
}

export interface NodeTypeRequest {
  name: string;
  level: number;
  description?: string;
}

// ================= ROOM ASSIGNMENT MODELS =================
export interface RoomAssignmentResponseDto {
  id: string;
  userId: string;
  roomNodeId: string;
  startDate: string;
  endDate?: string;
  status: string;
  assignedBy?: string;
  contractUrl?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoomAssignmentRequest {
  userId: string;
  roomNodeId: string;
  startDate: string;
  endDate?: string;
  assignedBy?: string;
  contractUrl?: string;
  notes?: string;
}

export interface CurrentRoomResponseDto {
  roomAssignmentId: string;
  roomNodeId: string;
  startDate: string;
  endDate?: string;
  assignedBy?: string;
  contractUrl?: string;
  notes?: string;
}

export interface RoomHistoryResponseDto {
  id: string;
  roomNodeId: string;
  roomName?: string;
  startDate: string;
  endDate?: string;
  status: string;
  contractUrl?: string;
  notes?: string;
}

export interface RoommateResponseDto {
  fullName: string;
  avatar?: string | null;
}

// ================= TRANSFER REQUEST MODELS =================
export type TransferRequestStatus = "PENDING" | "APPROVED" | "REJECTED";
export type TransferExecutionStatus = "WAITING" | "MOVED" | "FAILED";

export type PlacementFailureCode =
  | "ROOM_NOT_CONFIGURED"
  | "ROOM_UNAVAILABLE"
  | "ROOM_FULL"
  | "GENDER_NOT_ALLOWED"
  | "GENDER_UNVERIFIABLE"
  | "STUDENT_ALREADY_ASSIGNED"
  | "INVALID_PERIOD"
  | "NO_ELIGIBLE_ROOM"
  | "SAME_ROOM"
  | "STUDENT_NOT_IN_SOURCE_ROOM"
  | "ALLOCATION_BUSY"
  | "UNEXPECTED_ERROR";

export interface TransferRequestResponseDto {
  id: string;
  userId: string;
  fromRoomId?: string | null;
  toRoomId?: string | null;
  reason: string;
  status: TransferRequestStatus;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  createdAt: string;
  executionStatus?: TransferExecutionStatus | null;
  failureCode?: PlacementFailureCode | null;
  failureReason?: string | null;
  executedAt?: string | null;
  resultingAssignmentId?: string | null;
}

export interface RoomTransferRequest {
  reason: string;
}

export interface TransferRequestStatusUpdateRequest {
  status: TransferRequestStatus;
  reviewNote?: string;
  adminNotes?: string;
  toRoomId?: string;
}

export interface TransferExecutionRequest {
  toRoomId?: string;
}

// ================= TICKET MODELS (PHASE 3) =================
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" | "REJECTED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT" | "CRITICAL";
export type TicketCategory =
  | "MAINTENANCE"
  | "FACILITY"
  | "ROOMMATE"
  | "SECURITY"
  | "BILLING"
  | "TRANSFER"
  | "ELECTRICITY"
  | "WATER"
  | "INTERNET"
  | "CLEANLINESS"
  | "NOISE"
  | "OTHER";

export type TicketAllowedAction =
  | "VIEW"
  | "COMMENT"
  | "CONFIRM"
  | "REQUEST_REWORK"
  | "REQUEST_REOPEN"
  | "CLAIM"
  | "ASSIGN"
  | "START"
  | "RESOLVE"
  | "REJECT"
  | "ADMIN_CLOSE"
  | "REVIEW_REOPEN"
  | "UPDATE_PRIORITY"
  | "UPDATE_DEADLINES"
  | string;

export type TicketCloseReason =
  | "STUDENT_CONFIRMED"
  | "AUTO_CLOSED"
  | "ADMIN_CLOSED"
  | string;

export type TicketReopenStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface TicketReopenRequestDto {
  id: string;
  ticketId: string;
  closureEventId?: string | null;
  requesterId?: string | null;
  requesterName?: string | null;
  reason: string;
  status: TicketReopenStatus;
  reviewerId?: string | null;
  reviewerName?: string | null;
  reviewNote?: string | null;
  decisionReason?: string | null;
  requestedAt: string;
  reviewedAt?: string | null;
}

export interface TicketSummaryResponseDto {
  id: string;
  code: string;
  title: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate?: string | null;
  reporterId?: string;
  reporterName?: string;
  buildingNodeName?: string | null;
  assignees?: TicketAssigneeResponseDto[];
  commentCount?: number;
  attachmentCount?: number;
  createdAt: string;
  updatedAt?: string;

  // Phase 3 fields
  version: number;
  allowedActions?: TicketAllowedAction[];
  cycleNo?: number | null;
  responseDueAt?: string | null;
  resolutionDueAt?: string | null;
  closeReason?: TicketCloseReason | null;
  pendingReopenRequest?: boolean;
  needsReassignment?: boolean;
  overdueSource?: string | null;
  phase3EnabledAt?: string | null;
}

export interface TicketDetailResponseDto {
  id: string;
  code: string;
  title: string;
  description: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate?: string | null;
  reporterId: string;
  reporterName?: string;
  buildingNodeId?: string | null;
  buildingNodeName?: string | null;
  assignees?: TicketAssigneeResponseDto[];
  resolutionNote?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  attachments?: TicketAttachmentResponseDto[];
  comments?: TicketCommentResponseDto[];
  createdAt: string;

  // Phase 3 fields
  version: number;
  cycleNo?: number | null;
  allowedActions?: TicketAllowedAction[];
  phase3EnabledAt?: string | null;
  responseStartedAt?: string | null;
  firstResponseAt?: string | null;
  responseDueAt?: string | null;
  baselineResponseDueAt?: string | null;
  responseBreachedAt?: string | null;
  responseOutcome?: string | null;
  resolutionDueAt?: string | null;
  baselineResolutionDueAt?: string | null;
  resolutionBreachedAt?: string | null;
  firstResolvedAt?: string | null;
  latestResolvedAt?: string | null;
  confirmationDueAt?: string | null;
  confirmationRemindedAt?: string | null;
  reopenEligibleUntil?: string | null;
  closeReason?: TicketCloseReason | null;
  pendingReopenRequest?: boolean;
  needsReassignment?: boolean;
  overdueSource?: string | null;
  reopenRequest?: TicketReopenRequestDto | null;
  replayed?: boolean | null;
  linkedIncident?: LinkedIncidentSummaryDto | null;
}

export interface TicketAssigneeResponseDto {
  id?: string;
  userId?: string;
  fullName: string;
  email?: string;
  assignedAt?: string;
}

export interface TicketAttachmentResponseDto {
  id: string;
  originalFilename?: string;
  originalFileName?: string;
  storedFileName?: string;
  sizeBytes?: number;
  fileSize?: number;
  contentType: string;
  url?: string;
  fileUrl?: string;
  uploadedById?: string;
  createdAt: string;
}

export interface TicketCommentResponseDto {
  id: string;
  authorId: string;
  authorName: string;
  body?: string;
  content?: string;
  internal?: boolean;
  attachments?: TicketAttachmentResponseDto[];
  createdAt: string;
}

export interface CreateTicketRequest {
  title: string;
  description: string;
  category: TicketCategory;
  buildingNodeId?: string | null;
}

export interface CreateTicketCommentRequest {
  body?: string;
  content?: string;
  internal?: boolean;
}

export interface TicketVersionRequest {
  expectedVersion: number;
}

export interface TicketReasonRequest {
  expectedVersion: number;
  reason: string;
}

export interface TicketStartRequest {
  expectedVersion: number;
  note: string;
}

export interface TicketResolveRequest {
  expectedVersion: number;
  note: string;
}

export interface TicketReopenReviewRequestPayload {
  expectedVersion: number;
  approved: boolean;
  reviewNote: string;
  assigneeIds?: string[];
}

export interface TicketStatusUpdateRequest {
  status: TicketStatus;
  expectedVersion?: number;
  resolutionNote?: string;
  reason?: string;
}

export interface TicketPriorityUpdateRequest {
  priority: TicketPriority;
  expectedVersion?: number;
  reason?: string;
}

export interface TicketDueDateUpdateRequest {
  dueDate: string; // ISO format date (YYYY-MM-DD)
  expectedVersion?: number;
  reason?: string;
}

export interface TicketAssigneesUpdateRequest {
  userIds?: string[];
  assigneeIds?: string[];
  expectedVersion?: number;
  reason?: string;
}

export interface TicketFilterParams {
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  reporterId?: string;
  code?: string;
  assigneeId?: string;
  overdue?: boolean;
  slaType?: string;
  needsAction?: string;
  buildingNodeId?: string;
  createdFrom?: string;
  createdTo?: string;
  page?: number;
  size?: number;
}

export type TicketBoardResponse = Record<TicketStatus, TicketSummaryResponseDto[]>;

export type TicketMetricType =
  | "FIRST_RESPONSE_TIME"
  | "RESOLUTION_TIME"
  | "REOPEN_RATE"
  | "REWORK_RATE"
  | "BREACH_RATE"
  | "AUTO_CLOSE_RATE"
  | "FIRST_RESPONSE"
  | "FIRST_RESOLUTION"
  | "LATEST_RESOLUTION"
  | "RESPONSE_SLA"
  | "RESOLUTION_SLA"
  | "TICKET_SLA"
  | "REWORK"
  | "CLOSED_REOPEN"
  | "CLOSURE"
  | "BACKLOG";

export interface TicketMetricsParams {
  metric?: TicketMetricType;
  from?: string;
  to?: string;
  asOf?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  buildingNodeId?: string;
  assigneeId?: string;
  unassigned?: boolean;
  cycleType?: string;
  cohort?: "LIVE" | "DEMO" | string;
  page?: number;
  size?: number;
}

export interface TicketDurationMetricDto {
  medianMinutes?: number | null;
  sampleCount: number;
  respondedCount?: number | null;
  unrespondedCount?: number | null;
}

export interface TicketSlaMetricDto {
  breachRate?: number | null;
  eligibleCount: number;
  breachedCount: number;
  excludedCount: number;
}

export interface TicketOverallSlaMetricDto {
  breachRate?: number | null;
  eligibleTicketCount: number;
  breachedTicketCount: number;
  obligationCount: number;
  breachedObligationCount: number;
}

export interface TicketReworkMetricDto {
  reworkRate?: number | null;
  eligibleTicketCount: number;
  reworkTicketCount: number;
  reworkEventCount: number;
}

export interface TicketReopenMetricDto {
  reopenRate?: number | null;
  approvedReopenRate?: number | null;
  eligibleTicketCount?: number;
  requestedTicketCount?: number;
  approvedTicketCount?: number;
  eligibleClosureCount: number;
  reopenRequestCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  distinctTicketCount: number;
}

export interface TicketClosureMetricDto {
  totalClosures: number;
  studentConfirmedCount: number;
  autoClosedCount: number;
  adminClosedCount: number;
  unknownCount?: number;
  distinctTicketCount: number;
}

export interface TicketBacklogGroupDto {
  id: string | null;
  count: number;
}

export interface TicketBacklogMetricDto {
  openCount: number;
  inProgressCount: number;
  unassignedCount: number;
  byPriority?: Partial<Record<TicketPriority, number>>;
  byAge?: Record<string, number>;
  byArea?: TicketBacklogGroupDto[];
  byAssignee?: TicketBacklogGroupDto[];
  resolvedAwaitingConfirmationCount: number;
  closedAwaitingReviewCount: number;
}

export interface TicketMetricsResponseDto {
  asOf?: string;
  timezone?: string;
  firstResponse?: TicketDurationMetricDto;
  firstResolution?: TicketDurationMetricDto;
  latestResolution?: TicketDurationMetricDto;
  responseSla?: TicketSlaMetricDto;
  resolutionSla?: TicketSlaMetricDto;
  ticketSla?: TicketOverallSlaMetricDto;
  rework?: TicketReworkMetricDto;
  closedReopen?: TicketReopenMetricDto;
  closure?: TicketClosureMetricDto;
  backlog?: TicketBacklogMetricDto;
}

export interface TicketMetricRecordDto {
  ticketId: string;
  ticketCode: string;
  cycleId?: string | null;
  closureId?: string | null;
  createdAt?: string | null;
  openedAt?: string | null;
  respondedAt?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  baselineDueAt?: string | null;
  endedAt?: string | null;
  calculatedValue?: number | null;
  included: boolean;
  exclusionReason?: string | null;
  breached: boolean;
  obligationCount?: number | null;
  breachedObligationCount?: number | null;
  closeReason?: TicketCloseReason | null;
  closeNote?: string | null;
  reopenRequestId?: string | null;
  reopenStatus?: string | null;
  status?: TicketStatus | null;
  priority?: TicketPriority | null;
  buildingNodeId?: string | null;
  assigneeIds?: string[] | null;
  ageBucket?: string | null;
}

// ================= INVOICE MODELS =================
export type FeeCategory = "ROOM_FEE" | "ELECTRICITY" | "WATER" | "INTERNET" | "SERVICE" | "PENALTY" | "OTHER";
export type InvoiceStatus = "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";
export type PaymentMethod = "BANK_TRANSFER" | "CASH";

export interface InvoicePaymentConfirmationRequest {
  method: PaymentMethod;
  reference?: string;
  note?: string;
}

export interface InvoiceResponseDto {
  id: string;
  roomAssignmentId?: string;
  roomId?: string;
  roomName?: string;
  blockName?: string;
  studentId?: string;
  studentName?: string;
  feeCategory: FeeCategory;
  amount: number;
  status: InvoiceStatus;
  month?: string;
  dueDate?: string;
  paidAt?: string;
  paymentQrCodeUrl?: string;
  notes?: string;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  paymentNote?: string;
  confirmedByName?: string;
}

export interface InvoiceRequestDto {
  roomAssignmentId: string;
  feeCategory: FeeCategory;
  amount: number;
  month: string;
  dueDate?: string;
  notes?: string;
}

// ================= ANNOUNCEMENT MODELS =================
export interface AnnouncementResponseDto {
  id: string;
  title: string;
  content: string;
  priority?: "NORMAL" | "IMPORTANT" | "URGENT" | string;
  author?: string;
  createdAt: string;
}

export interface AnnouncementRequestDto {
  title: string;
  content: string;
  priority?: string;
}

// ================= NOTIFICATION MODELS =================
export type ChannelType = "EMAIL" | "SMS" | "PUSH" | "WEBSOCKET" | "FCM";

export interface NotificationRequest {
  recipient: string;
  subject: string;
  message: string;
  channel: ChannelType;
  metadata?: string;
}

export interface NotificationLog {
  id: string;
  eventId: string;
  recipient: string;
  channel: ChannelType;
  subject: string;
  message?: string;
  status: "QUEUED" | "SENT" | "FAILED";
  errorMessage?: string;
  createdAt: string;
  updatedAt?: string;
}

export type InboxNotificationType = "GENERAL" | "INCIDENT" | string;

export interface InboxNotificationResponseDto {
  id: string;
  type: InboxNotificationType;
  title?: string | null;
  message?: string | null;
  createdAt: string;
  incidentId?: string;
  incidentCode?: string;
  status?: string;
  kind?: string;
  readAt?: string | null;
}

// ================= AUDIT LOG MODELS =================
export interface AuditLogResponseDto {
  id: string;
  userId?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  oldValue?: string;
  newValue?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface AuditLogCreateRequest {
  action: string;
  entityType?: string;
  entityId?: string;
  oldValue?: string;
  newValue?: string;
}

// ================= RBAC & NAVIGATION MODELS =================
export interface RoleResponseDto {
  id: string;
  name: string;
  description?: string;
  permissions?: PermissionResponseDto[];
}

export interface RoleRequest {
  name: string;
  description?: string;
  permissionIds?: string[];
}

export interface PermissionResponseDto {
  id: string;
  name: string;
  description?: string;
}

export interface PermissionRequest {
  name: string;
  description?: string;
}

export interface NavigationResponseDto {
  id: string;
  parentId?: string;
  name: string;
  path: string;
  icon?: string;
  orderNumber?: number;
  roles?: string[];
  children?: NavigationResponseDto[];
}

export interface NavigationRequest {
  parentId?: string;
  name: string;
  path: string;
  icon?: string;
  orderNumber?: number;
  roleIds?: string[];
}
