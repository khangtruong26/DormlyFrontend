import type { LinkedIncidentSummaryDto } from "@/types/incident";
import type {
  TicketAllowedAction,
  TicketCategory as SharedTicketCategory,
  TicketCloseReason,
  TicketPriority as SharedTicketPriority,
  TicketReopenRequestDto,
  TicketStatus as SharedTicketStatus,
} from "@/types/models";

export type TicketCategory =
  | "MAINTENANCE"
  | "FACILITY"
  | "ROOMMATE"
  | "SECURITY"
  | "BILLING"
  | "TRANSFER"
  | "OTHER";

export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type TicketStatus = SharedTicketStatus;

export type { TicketAllowedAction, TicketCloseReason, TicketReopenRequestDto };

export type TabType = "open" | "in_progress" | "completed";

export interface TicketAssignee {
  id: string;
  fullName: string;
  email: string;
}

export interface TicketAttachment {
  id: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  url: string;
  uploadedById: string;
  createdAt: string;
}

export interface TicketComment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  internal: boolean;
  attachments: TicketAttachment[];
  createdAt: string;
}

export interface TicketSummary {
  id: string;
  code: string;
  title: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  dueDate: string | null;
  reporterId: string;
  reporterName: string;
  assignees: TicketAssignee[];
  createdAt: string;

  // Phase 3 fields
  version: number;
  cycleNo?: number | null;
  allowedActions?: TicketAllowedAction[];
  responseDueAt?: string | null;
  resolutionDueAt?: string | null;
  closeReason?: TicketCloseReason | null;
  pendingReopenRequest?: boolean;
  needsReassignment?: boolean;
  overdueSource?: string | null;
  phase3EnabledAt?: string | null;
}

export interface TicketDetail extends TicketSummary {
  description: string;
  buildingNodeId: string | null;
  buildingNodeName: string | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  attachments: TicketAttachment[];
  comments: TicketComment[];

  // Phase 3 detail fields
  responseStartedAt?: string | null;
  firstResponseAt?: string | null;
  baselineResponseDueAt?: string | null;
  responseBreachedAt?: string | null;
  responseOutcome?: string | null;
  baselineResolutionDueAt?: string | null;
  resolutionBreachedAt?: string | null;
  firstResolvedAt?: string | null;
  latestResolvedAt?: string | null;
  confirmationDueAt?: string | null;
  confirmationRemindedAt?: string | null;
  linkedIncident?: LinkedIncidentSummaryDto | null;
  reopenEligibleUntil?: string | null;
  reopenRequest?: TicketReopenRequestDto | null;
  replayed?: boolean | null;
}

export interface CreateTicketPayload {
  category: SharedTicketCategory;
  title: string;
  description: string;
  buildingNodeId?: string | null;
}

export interface CreateCommentPayload {
  body: string;
  internal?: boolean;
}

export interface ConfirmTicketPayload {
  expectedVersion: number;
}

export interface ReworkTicketPayload {
  expectedVersion: number;
  reason: string;
}

export interface ReopenTicketPayload {
  expectedVersion: number;
  reason: string;
}

export type StudentTicketPriority = SharedTicketPriority;
