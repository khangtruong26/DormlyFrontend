// Mappers between Phase 3 Backend Ticket DTOs and Platform Operations Ticket view models
import { ticketService } from '@/services/ticketService';
import { formatCloseReason, parseIsoUtc } from '@/lib/ticketUtils';
import type { LanguageCode } from '@/i18n/types';
import type {
  TicketDetailResponseDto,
  TicketSummaryResponseDto,
  TicketStatus as BackendTicketStatus,
} from '@/types/models';
import type {
  Attachment,
  Ticket,
  TicketAssigneeInfo,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketTimeline,
} from '../_components/types';

function toIsoString(dateStr?: string | null): string {
  const parsed = parseIsoUtc(dateStr);
  return parsed ? parsed.toISOString() : new Date().toISOString();
}

export function mapBackendStatusToUiStatus(
  status: BackendTicketStatus,
  hasAssignees: boolean
): TicketStatus {
  switch (status) {
    case 'OPEN':
      return hasAssignees ? 'assigned' : 'pending';
    case 'IN_PROGRESS':
      return 'in_progress';
    case 'RESOLVED':
      return 'done';
    case 'CLOSED':
      return 'closed';
    case 'REJECTED':
      return 'rejected';
    default:
      return 'pending';
  }
}

export function mapBackendPriorityToUiPriority(priority?: string): TicketPriority {
  if (priority === 'CRITICAL' || priority === 'URGENT' || priority === 'HIGH') {
    return 'high';
  }
  if (priority === 'LOW') {
    return 'low';
  }
  return 'medium';
}

function mapAssignees(
  assignees?: TicketSummaryResponseDto['assignees']
): TicketAssigneeInfo[] {
  return (assignees || []).map((a) => ({
    id: a.id || a.userId || '',
    name: a.fullName || a.email || 'Staff',
    email: a.email,
    role: 'manager',
  }));
}

export type MapperTranslator = (keyPath: string, defaultText?: string) => string;

const defaultMapperT: MapperTranslator = (_k, fallback) => fallback ?? _k;

function parseBuildingNodeLocation(
  rawNodeName: string | null | undefined,
  dormFallback: string
): {
  blockId: string;
  blockName: string;
  floorLevel: number;
  roomNumber: string;
} {
  const nodeName = (rawNodeName || '').trim();
  if (!nodeName) {
    return {
      blockId: '',
      blockName: dormFallback,
      floorLevel: 1,
      roomNumber: '—',
    };
  }

  // Strip common prefix words ("Room C201", "Phòng 201", "Floor B3", "Tầng 2", "Block A")
  const cleaned = nodeName
    .replace(/^(?:room|phòng|floor|tầng|block|khu|building|tòa)\s+/i, '')
    .trim();

  // Match patterns like "C201", "B3", "A102"
  const codeMatch = cleaned.match(/^([A-Za-z]+)\s*(\d+)/);
  if (codeMatch) {
    const blockCode = codeMatch[1].toUpperCase();
    const firstDigit = parseInt(codeMatch[2].charAt(0), 10);
    return {
      blockId: blockCode,
      blockName: `Block ${blockCode}`,
      floorLevel: Number.isNaN(firstDigit) || firstDigit <= 0 ? 1 : firstDigit,
      roomNumber: cleaned,
    };
  }

  // Numeric-only room/floor like "201"
  const numMatch = cleaned.match(/^(\d+)/);
  if (numMatch) {
    const firstDigit = parseInt(numMatch[1].charAt(0), 10);
    return {
      blockId: '',
      blockName: dormFallback,
      floorLevel: Number.isNaN(firstDigit) || firstDigit <= 0 ? 1 : firstDigit,
      roomNumber: cleaned,
    };
  }

  return {
    blockId: '',
    blockName: dormFallback,
    floorLevel: 1,
    roomNumber: cleaned || nodeName,
  };
}

export function mapSummaryDtoToTicket(
  dto: TicketSummaryResponseDto,
  t: MapperTranslator = defaultMapperT
): Ticket {
  const assignees = mapAssignees(dto.assignees);
  const status = mapBackendStatusToUiStatus(dto.status, assignees.length > 0);
  const priority = mapBackendPriorityToUiPriority(dto.priority);
  const creationTime = toIsoString(dto.createdAt);

  const location = parseBuildingNodeLocation(
    dto.buildingNodeName,
    t('opsTickets.mapperDormFallback', 'Ký túc xá')
  );
  const studentFallback = t('opsTickets.mapperStudentFallback', 'Sinh viên');

  return {
    id: dto.id,
    code: dto.code || dto.id.slice(0, 8).toUpperCase(),
    title: dto.title || 'Untitled Ticket',
    description: '',
    category: ((dto.category || 'other').toLowerCase() as TicketCategory) || 'other',
    priority,
    status,
    backendStatus: dto.status,
    blockId: location.blockId,
    blockName: location.blockName,
    floorLevel: location.floorLevel,
    roomNumber: location.roomNumber,
    createdBy: {
      id: dto.reporterId || dto.reporterName || 'resident',
      name: dto.reporterName || studentFallback,
      studentId: dto.reporterName || 'SV',
    },
    assignedTo: assignees[0],
    assignees,
    attachments: [],
    comments: [],
    timeline: [
      {
        id: `t-created-${dto.id}`,
        action: t('opsTickets.mapperCreatedAction', 'Tạo phiếu hỗ trợ'),
        description: t('opsTickets.mapperCreatedSummaryDesc', 'Phiếu đã được tiếp nhận vào hệ thống'),
        author: dto.reporterName || studentFallback,
        authorRole: 'student',
        timestamp: creationTime,
        icon: 'FileText',
      },
    ],
    createdAt: creationTime,
    updatedAt: toIsoString(dto.updatedAt || dto.createdAt),
    deadline: dto.resolutionDueAt
      ? toIsoString(dto.resolutionDueAt)
      : dto.dueDate
      ? toIsoString(dto.dueDate)
      : undefined,
    version: dto.version ?? 1,
    cycleNo: dto.cycleNo,
    allowedActions: dto.allowedActions,
    responseDueAt: dto.responseDueAt,
    resolutionDueAt: dto.resolutionDueAt,
    closeReason: dto.closeReason,
    pendingReopenRequest: dto.pendingReopenRequest,
    needsReassignment: dto.needsReassignment,
  };
}

export function mapDetailDtoToTicket(
  dto: TicketDetailResponseDto,
  t: MapperTranslator = defaultMapperT,
  language: LanguageCode = 'vi'
): Ticket {
  const assignees = mapAssignees(dto.assignees);
  const status = mapBackendStatusToUiStatus(dto.status, assignees.length > 0);
  const priority = mapBackendPriorityToUiPriority(dto.priority);
  const creationTime = toIsoString(dto.createdAt);

  const location = parseBuildingNodeLocation(
    dto.buildingNodeName,
    t('opsTickets.mapperDormFallback', 'Ký túc xá')
  );
  const studentFallback = t('opsTickets.mapperStudentFallback', 'Sinh viên');
  const staffFallback = t('opsTickets.mapperStaffFallback', 'Nhân viên');
  const userFallback = t('opsTickets.mapperUserFallback', 'Người dùng');

  const mappedAttachments: Attachment[] = (dto.attachments || []).map((att) => {
    const fileName =
      att.originalFilename || att.originalFileName || att.storedFileName || 'attachment';
    const isImg =
      att.contentType?.startsWith('image/') ||
      /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
    const isVid =
      att.contentType?.startsWith('video/') || /\.(mp4|webm|ogg)$/i.test(fileName);
    const rawUrl = att.url || att.fileUrl || att.storedFileName || '';

    return {
      id: att.id,
      fileName,
      fileSize: att.sizeBytes ?? att.fileSize ?? 0,
      fileType: isImg ? 'image' : isVid ? 'video' : 'document',
      fileUrl: ticketService.getAttachmentUrl(rawUrl),
      uploadedAt: toIsoString(att.createdAt || dto.createdAt),
    };
  });

  const mappedComments = (dto.comments || []).map((c) => ({
    id: c.id,
    authorId: c.authorId,
    authorName: c.authorName || userFallback,
    authorRole: (c.authorId === dto.reporterId ? 'student' : 'staff') as
      | 'student'
      | 'staff',
    content: c.body ?? c.content ?? '',
    internal: c.internal,
    createdAt: toIsoString(c.createdAt),
  }));

  const timeline: TicketTimeline[] = [
    {
      id: `t-created-${dto.id}`,
      action: t('opsTickets.mapperCreatedAction', 'Tạo phiếu hỗ trợ'),
      description: t('opsTickets.mapperCreatedDetailDesc', 'Sinh viên gửi yêu cầu vào hệ thống'),
      author: dto.reporterName || studentFallback,
      authorRole: 'student',
      timestamp: creationTime,
      icon: 'FileText',
    },
  ];

  if (dto.firstResponseAt) {
    timeline.push({
      id: `t-first-response-${dto.id}`,
      action: t('opsTickets.mapperFirstResponseAction', 'Phản hồi đầu tiên'),
      description: t('opsTickets.mapperFirstResponseDesc', 'Nhân viên bắt đầu tiếp nhận xử lý phiếu'),
      author: assignees[0]?.name || staffFallback,
      authorRole: 'manager',
      timestamp: toIsoString(dto.firstResponseAt),
      icon: 'Wrench',
    });
  }

  if (dto.latestResolvedAt || dto.resolvedAt) {
    timeline.push({
      id: `t-resolved-${dto.id}`,
      action:
        dto.status === 'REJECTED'
          ? t('opsTickets.mapperRejectedAction', 'Đã từ chối phiếu')
          : t('opsTickets.mapperResolvedAction', 'Hoàn tất xử lý'),
      description:
        dto.resolutionNote ||
        t('opsTickets.mapperResolvedDesc', 'Nhân viên đã đánh dấu xử lý xong'),
      author: assignees[0]?.name || staffFallback,
      authorRole: 'manager',
      timestamp: toIsoString(dto.latestResolvedAt || dto.resolvedAt),
      icon: dto.status === 'REJECTED' ? 'XCircle' : 'CheckCircle',
    });
  }

  if (dto.closedAt) {
    timeline.push({
      id: `t-closed-${dto.id}`,
      action: t('opsTickets.mapperClosedAction', 'Đóng phiếu hỗ trợ'),
      description: formatCloseReason(dto.closeReason, language),
      author:
        dto.closeReason === 'STUDENT_CONFIRMED'
          ? dto.reporterName || studentFallback
          : t('opsTickets.mapperSystemAdminActor', 'Hệ thống / Ban quản lý'),
      authorRole: dto.closeReason === 'STUDENT_CONFIRMED' ? 'student' : 'admin',
      timestamp: toIsoString(dto.closedAt),
      icon: 'CheckCircle',
    });
  }

  if (dto.reopenRequest) {
    timeline.push({
      id: `t-reopen-${dto.reopenRequest.id}`,
      action:
        dto.reopenRequest.status === 'PENDING'
          ? t('opsTickets.mapperReopenPending', 'Yêu cầu mở lại (Chờ duyệt)')
          : dto.reopenRequest.status === 'APPROVED'
          ? t('opsTickets.mapperReopenApproved', 'Đã phê duyệt mở lại')
          : t('opsTickets.mapperReopenRejected', 'Đã từ chối mở lại'),
      description:
        dto.reopenRequest.decisionReason ||
        dto.reopenRequest.reviewNote ||
        dto.reopenRequest.reason,
      author:
        dto.reopenRequest.reviewerName ||
        dto.reopenRequest.requesterName ||
        dto.reporterName ||
        studentFallback,
      authorRole: dto.reopenRequest.status === 'PENDING' ? 'student' : 'admin',
      timestamp: toIsoString(
        dto.reopenRequest.reviewedAt || dto.reopenRequest.requestedAt
      ),
      icon: dto.reopenRequest.status === 'REJECTED' ? 'XCircle' : 'UserCheck',
    });
  }

  return {
    id: dto.id,
    code: dto.code || dto.id.slice(0, 8).toUpperCase(),
    title: dto.title || 'Untitled Ticket',
    description: dto.description || '',
    category: ((dto.category || 'other').toLowerCase() as TicketCategory) || 'other',
    priority,
    status,
    backendStatus: dto.status,
    blockId: location.blockId,
    blockName: location.blockName,
    floorLevel: location.floorLevel,
    roomNumber: location.roomNumber,
    createdBy: {
      id: dto.reporterId || 'resident',
      name: dto.reporterName || studentFallback,
      studentId: dto.reporterName || 'SV',
    },
    assignedTo: assignees[0],
    assignees,
    attachments: mappedAttachments,
    comments: mappedComments,
    timeline,
    createdAt: creationTime,
    updatedAt: toIsoString(dto.latestResolvedAt || dto.resolvedAt || dto.createdAt),
    completedAt: dto.resolvedAt ? toIsoString(dto.resolvedAt) : undefined,
    closedAt: dto.closedAt ? toIsoString(dto.closedAt) : undefined,
    deadline: dto.resolutionDueAt
      ? toIsoString(dto.resolutionDueAt)
      : dto.dueDate
      ? toIsoString(dto.dueDate)
      : undefined,
    resolutionNote: dto.resolutionNote ?? undefined,
    rejectedReason:
      dto.status === 'REJECTED' ? dto.resolutionNote ?? undefined : undefined,

    // Phase 3
    version: dto.version ?? 1,
    cycleNo: dto.cycleNo,
    allowedActions: dto.allowedActions,
    responseDueAt: dto.responseDueAt,
    resolutionDueAt: dto.resolutionDueAt,
    confirmationDueAt: dto.confirmationDueAt,
    confirmationRemindedAt: dto.confirmationRemindedAt,
    reopenEligibleUntil: dto.reopenEligibleUntil,
    closeReason: dto.closeReason,
    pendingReopenRequest: dto.pendingReopenRequest,
    needsReassignment: dto.needsReassignment,
    reopenRequest: dto.reopenRequest,
    replayed: dto.replayed,
  };
}
