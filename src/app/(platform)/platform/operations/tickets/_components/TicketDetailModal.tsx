// app/(platform)/platform/operations/tickets/_components/TicketDetailModal.tsx
'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  User,
  MapPin,
  Clock,
  AlertCircle,
  FileText,
  MessageCircle,
  Paperclip,
  Send,
  UserCheck,
  Wrench,
  CheckCircle,
  XCircle,
  Download,
  Video,
  File as FileIcon,
  Eye,
  ChevronDown,
  Flag,
  Save,
  Play,
  AlertTriangle,
  Loader2,
  RefreshCw,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';
import { fileServeService } from '@/services/fileServeService';
import {
  formatCloseReason,
  formatTicketDateTime,
  isPastTimestamp,
  TICKET_NOTE_MAX_LENGTH,
  TICKET_NOTE_MIN_LENGTH,
  validateTicketNote,
} from '@/lib/ticketUtils';
import type { UserResponseDto } from '@/types/models';
import type { Ticket, Attachment, TicketPriority, TicketTimeline, TicketComment } from './types';
import { StatusBadge } from './StatusBadge';
import {
  AdminReopenReviewPanel,
  ResolveTicketModal,
  StartWorkModal,
} from './StaffPhase3Modals';

interface TicketDetailModalProps {
  isOpen: boolean;
  ticket: Ticket | null;
  isDetailLoading?: boolean;
  isActionLoading?: boolean;
  onClose: () => void;
  onClaim: (ticketId: string, expectedVersion: number) => Promise<unknown>;
  onStartWork: (ticketId: string, expectedVersion: number, note: string) => Promise<unknown>;
  onResolve: (
    ticketId: string,
    expectedVersion: number,
    note: string,
    files: File[]
  ) => Promise<unknown>;
  onReject: (ticketId: string, expectedVersion: number, reason: string) => Promise<unknown>;
  onReviewReopen: (
    ticketId: string,
    requestId: string,
    payload: {
      expectedVersion: number;
      approved: boolean;
      reviewNote: string;
      assigneeIds?: string[];
    }
  ) => Promise<unknown>;
  onAddComment: (
    ticketId: string,
    comment: string,
    internal?: boolean
  ) => Promise<unknown>;
  onUpdateTicket: (
    ticketId: string,
    expectedVersion: number,
    params: {
      priority?: TicketPriority;
      assignedToId?: string;
      deadline?: string;
    }
  ) => Promise<unknown>;
  currentUser: { id: string; name: string; role: string };
  assignableUsers?: UserResponseDto[];
}

const priorityOptions: { value: TicketPriority; labelKey: string; defaultLabel: string; color: string }[] = [
  { value: 'high', labelKey: 'opsTickets.priorityHigh', defaultLabel: 'Cao', color: 'text-red-700 bg-red-100 border-red-200' },
  { value: 'medium', labelKey: 'opsTickets.priorityMedium', defaultLabel: 'Trung bình', color: 'text-amber-700 bg-amber-100 border-amber-200' },
  { value: 'low', labelKey: 'opsTickets.priorityLow', defaultLabel: 'Thấp', color: 'text-emerald-700 bg-emerald-100 border-emerald-200' },
];

// Secure Authenticated Image Component
function SecureImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const { t } = useLanguage();
  const [loaded, setLoaded] = useState<{ src: string; url: string; failed: boolean }>({
    src: '',
    url: '',
    failed: false,
  });

  useEffect(() => {
    let active = true;
    let createdUrl = '';
    if (!src) return;

    fileServeService
      .fetchSecureBlob(src)
      .then((url) => {
        createdUrl = url;
        if (active) {
          setLoaded({ src, url, failed: false });
        } else {
          URL.revokeObjectURL(url);
        }
      })
      .catch((err) => {
        console.error('Failed to load secure image:', err);
        if (active) setLoaded({ src, url: '', failed: true });
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [src]);

  const isCurrent = loaded.src === src;
  const loading = Boolean(src) && !isCurrent;
  const objectUrl = isCurrent ? loaded.url : '';

  if (loading) {
    return (
      <div className="flex items-center justify-center bg-stone-100/50 w-full h-full min-h-[80px]">
        <Loader2 className="h-4 w-4 animate-spin text-[#c3a26c]" />
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div className="flex items-center justify-center bg-stone-100/50 w-full h-full min-h-[80px] text-xs text-stone-400">
        {t('opsTickets.imageLoadError', 'Không tải được ảnh')}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={objectUrl} alt={alt} className={className} />
  );
}

// Attachment Viewer Modal
function AttachmentViewer({
  attachment,
  onClose,
}: {
  attachment: Attachment | null;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  if (!attachment) return null;

  const isImage = attachment.fileType === 'image';
  const isVideo = attachment.fileType === 'video';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-stone-950/90 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        className="relative max-w-5xl max-h-[90vh] rounded-2xl overflow-hidden bg-stone-900 w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 transition"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="p-3 border-b border-white/10 bg-stone-800">
          <p className="text-sm text-white truncate pr-10">{attachment.fileName}</p>
        </div>
        <div className="p-4 flex items-center justify-center bg-stone-900 min-h-[350px]">
          {isImage && (
            <SecureImage
              src={attachment.fileUrl}
              alt={attachment.fileName}
              className="max-w-full max-h-[70vh] object-contain rounded-lg"
            />
          )}
          {isVideo && (
            <video
              src={attachment.fileUrl}
              controls
              autoPlay
              className="max-w-full max-h-[70vh] rounded-lg"
            />
          )}
          {!isImage && !isVideo && (
            <div className="flex flex-col items-center gap-3 text-stone-300">
              <FileIcon className="h-12 w-12 text-stone-400" />
              <p className="text-sm">{attachment.fileName}</p>
            </div>
          )}
        </div>
        <div className="p-3 border-t border-white/10 bg-stone-800 flex justify-end">
          <a
            href={attachment.fileUrl}
            target="_blank"
            rel="noreferrer"
            download={attachment.fileName}
            className="flex items-center gap-2 rounded-lg bg-[#c3a26c] px-4 py-2 text-sm text-white hover:bg-[#b08f5a] transition"
          >
            <Download className="h-4 w-4" />
            {t('opsTickets.downloadBtn', 'Tải xuống')}
          </a>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Attachment Gallery
function AttachmentGallery({
  attachments,
  onView,
}: {
  attachments: Attachment[];
  onView: (attachment: Attachment) => void;
}) {
  const { t } = useLanguage();
  if (attachments.length === 0) {
    return (
      <div className="text-center py-6 text-stone-400 text-sm border border-dashed border-stone-300 rounded-lg bg-white/20">
        {t('opsTickets.noAttachments', 'Chưa có tệp đính kèm')}
      </div>
    );
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {attachments.map((att) => (
        <div
          key={att.id}
          className="group relative rounded-lg border border-white/40 bg-white/40 overflow-hidden cursor-pointer hover:shadow-md transition"
          onClick={() => onView(att)}
        >
          {att.fileType === 'image' && (
            <div className="aspect-video bg-stone-100 flex items-center justify-center overflow-hidden">
              <SecureImage
                src={att.fileUrl}
                alt={att.fileName}
                className="w-full h-full object-cover hover:scale-105 transition duration-300"
              />
            </div>
          )}
          {att.fileType === 'video' && (
            <div className="aspect-video bg-stone-800 flex items-center justify-center relative">
              <video src={att.fileUrl} className="w-full h-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <div className="rounded-full bg-white/20 p-2">
                  <Video className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
          )}
          {att.fileType === 'document' && (
            <div className="aspect-video bg-stone-100 flex flex-col items-center justify-center gap-1">
              <FileIcon className="h-7 w-7 text-stone-400" />
              <p className="text-xs text-stone-600 text-center px-1 truncate max-w-full">
                {att.fileName}
              </p>
            </div>
          )}
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
            <Eye className="h-5 w-5 text-white" />
            <span className="text-xs text-white">{t('opsTickets.viewBtn', 'Xem')}</span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
            <p className="text-[10px] text-white truncate">{att.fileName}</p>
            <p className="text-[9px] text-white/70">{formatFileSize(att.fileSize)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// Timeline Item
function TimelineItem({ event, isLast }: { event: TicketTimeline; isLast: boolean }) {
  const { t } = useLanguage();
  const getIcon = (iconName?: string) => {
    switch (iconName) {
      case 'FileText':
        return <FileText className="h-4 w-4" />;
      case 'UserCheck':
        return <UserCheck className="h-4 w-4" />;
      case 'Wrench':
        return <Wrench className="h-4 w-4" />;
      case 'CheckCircle':
        return <CheckCircle className="h-4 w-4" />;
      case 'XCircle':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-stone-600 border border-white/60">
          {getIcon(event.icon)}
        </div>
        {!isLast && <div className="h-full w-px bg-stone-300/60 my-1" />}
      </div>
      <div className="flex-1 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-stone-950">{event.action}</span>
          <span className="text-xs text-stone-500">
            {formatTicketDateTime(event.timestamp)}
          </span>
        </div>
        <p className="text-sm text-stone-600 mt-0.5 leading-relaxed">{event.description}</p>
        <p className="text-xs text-stone-400 mt-1">{t('opsTickets.byAuthorPrefix', 'bởi')} {event.author}</p>
      </div>
    </div>
  );
}

// Comment Item
function CommentItem({ comment }: { comment: TicketComment }) {
  const { t } = useLanguage();
  return (
    <div
      className={cn(
        'rounded-lg p-3 border',
        comment.internal
          ? 'border-amber-200/80 bg-amber-50/70'
          : 'border-white/50 bg-white/50'
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#c3a26c]/20 text-xs font-semibold text-[#9d7443]">
            {(comment.authorName || 'U').charAt(0).toUpperCase()}
          </div>
          <span className="text-sm font-medium text-stone-950">
            {comment.authorName}
          </span>
          {comment.internal && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
              <Lock className="h-2.5 w-2.5" />
              {t('opsTickets.internalBadge', 'Nội bộ')}
            </span>
          )}
        </div>
        <span className="text-xs text-stone-500 shrink-0">
          {formatTicketDateTime(comment.createdAt)}
        </span>
      </div>
      <p className="text-sm text-stone-700 ml-9 leading-relaxed">{comment.content}</p>
    </div>
  );
}

// Assign Manager Dropdown
function AssignManagerDropdown({
  isOpen,
  onClose,
  onSelect,
  selectedId,
  managersList,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (id: string, name: string) => void;
  selectedId: string;
  managersList: { id: string; name: string; role: string; avatar: string; department: string }[];
}) {
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredManagers = managersList.filter(
    (m) =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-20" onClick={onClose} />
      <div className="absolute right-0 top-full mt-1 z-30 w-full rounded-lg border border-white/60 bg-[#ebe4d8] shadow-lg overflow-hidden">
        <div className="p-2 border-b border-white/40 bg-[#ebe4d8]">
          <input
            type="text"
            placeholder={t('opsTickets.searchStaffPlaceholder', 'Tìm nhân viên...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-md border border-white/55 bg-white/60 px-2.5 py-1.5 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-[#c3a26c]/40"
            autoFocus
          />
        </div>
        <div className="max-h-56 overflow-y-auto overscroll-contain">
          {filteredManagers.map((manager) => (
            <button
              key={manager.id}
              type="button"
              onClick={() => {
                onSelect(manager.id, manager.name);
                onClose();
              }}
              className={cn(
                'w-full px-3 py-2.5 text-left transition hover:bg-white/50 flex items-center gap-3',
                selectedId === manager.id && 'bg-[#c3a26c]/15'
              )}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#c3a26c]/20 text-sm font-semibold text-[#9d7443] flex-shrink-0">
                {manager.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-stone-950 truncate">{manager.name}</p>
                <p className="text-xs text-stone-500 truncate">{manager.role}</p>
              </div>
              {selectedId === manager.id && (
                <CheckCircle className="h-4 w-4 text-[#9d7443] flex-shrink-0" />
              )}
            </button>
          ))}
          {filteredManagers.length === 0 && (
            <div className="px-3 py-8 text-center text-sm text-stone-400">
              {t('opsTickets.noStaffFound', 'Không tìm thấy nhân viên phù hợp')}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function TicketDetailModal({
  isOpen,
  ticket,
  isDetailLoading = false,
  isActionLoading = false,
  onClose,
  onClaim,
  onStartWork,
  onResolve,
  onReject,
  onReviewReopen,
  onAddComment,
  onUpdateTicket,
  currentUser,
  assignableUsers,
}: TicketDetailModalProps) {
  const { language, t } = useLanguage();
  const [newComment, setNewComment] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [showAssignDropdown, setShowAssignDropdown] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [viewingAttachment, setViewingAttachment] = useState<Attachment | null>(null);

  // Admin assignment form state (syncs when ticket id/version changes without useEffect)
  const ticketFormKey = ticket ? `${ticket.id}:${ticket.version}` : '';
  const [formSyncKey, setFormSyncKey] = useState(ticketFormKey);
  const [selectedPriority, setSelectedPriority] = useState<TicketPriority>(
    ticket?.priority || 'medium'
  );
  const [selectedManagerId, setSelectedManagerId] = useState(
    ticket?.assignedTo?.id || ''
  );
  const [deadline, setDeadline] = useState(() => {
    if (!ticket?.deadline) return '';
    const d = new Date(ticket.deadline);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
  });

  if (ticket && ticketFormKey !== formSyncKey) {
    setFormSyncKey(ticketFormKey);
    setSelectedPriority(ticket.priority || 'medium');
    setSelectedManagerId(ticket.assignedTo?.id || '');
    const rawDate = ticket.deadline;
    if (rawDate) {
      const d = new Date(rawDate);
      setDeadline(Number.isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0]);
    } else {
      setDeadline('');
    }
  }

  const assignButtonRef = useRef<HTMLDivElement>(null);

  const managersList = useMemo(() => {
    if (assignableUsers && assignableUsers.length > 0) {
      return assignableUsers
        .filter(
          (u) =>
            u.roles &&
            u.roles.some((role) =>
              ['ADMIN', 'STAFF', 'MANAGER'].includes(
                role.toUpperCase().replace(/^ROLE_/, '')
              )
            )
        )
        .map((u) => ({
          id: u.id,
          name: u.fullName || u.email,
          role: u.roles.join(', '),
          avatar: u.fullName
            ? u.fullName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()
            : 'ST',
          department: t('opsTickets.deptDormOps', 'Vận hành KTX'),
        }));
    }
    return [];
  }, [assignableUsers, t]);

  useEffect(() => {
    if (!isOpen) return;

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = `${scrollbarWidth}px`;

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [isOpen]);

  if (!isOpen || !ticket) return null;

  const isAdmin = currentUser.role === 'admin';
  const hasAllowedActions =
    Array.isArray(ticket.allowedActions) && ticket.allowedActions.length > 0;
  const isAlreadyAssignedToMe = ticket.assignees.some((a) => a.id === currentUser.id);
  const isSettled =
    ticket.backendStatus === 'CLOSED' || ticket.backendStatus === 'REJECTED';

  const canClaim = hasAllowedActions
    ? ticket.allowedActions!.includes('CLAIM')
    : ticket.backendStatus === 'OPEN' && !isAlreadyAssignedToMe;

  const canStart = hasAllowedActions
    ? ticket.allowedActions!.includes('START')
    : ticket.backendStatus === 'OPEN';

  const canResolve = hasAllowedActions
    ? ticket.allowedActions!.includes('RESOLVE')
    : ticket.backendStatus === 'OPEN' || ticket.backendStatus === 'IN_PROGRESS';

  const canReject = hasAllowedActions
    ? ticket.allowedActions!.includes('REJECT')
    : ticket.backendStatus === 'OPEN' || ticket.backendStatus === 'IN_PROGRESS';

  const canUpdateAssign =
    isAdmin &&
    (hasAllowedActions
      ? ticket.allowedActions!.includes('ASSIGN') ||
        ticket.allowedActions!.includes('UPDATE_PRIORITY') ||
        ticket.allowedActions!.includes('UPDATE_DEADLINES')
      : ticket.backendStatus === 'OPEN' || ticket.backendStatus === 'IN_PROGRESS');

  const canComment = hasAllowedActions
    ? ticket.allowedActions!.includes('COMMENT')
    : !isSettled;

  const isOverdue =
    !isSettled &&
    ticket.backendStatus !== 'RESOLVED' &&
    Boolean(ticket.resolutionDueAt || ticket.deadline) &&
    isPastTimestamp(ticket.resolutionDueAt || ticket.deadline);

  const selectedManager = managersList.find((m) => m.id === selectedManagerId);

  const handleSaveAssignment = async () => {
    const params: {
      priority?: TicketPriority;
      assignedToId?: string;
      deadline?: string;
    } = {};

    if (selectedManagerId && selectedManagerId !== ticket.assignedTo?.id) {
      params.assignedToId = selectedManagerId;
    }
    if (selectedPriority && selectedPriority !== ticket.priority) {
      params.priority = selectedPriority;
    }
    const existingDeadline = ticket.deadline
      ? new Date(ticket.deadline).toISOString().split('T')[0]
      : '';
    if (deadline && deadline !== existingDeadline) {
      params.deadline = deadline;
    }

    // If user clicked save with current selections and nothing diffed, still allow assigning selectedManagerId
    if (Object.keys(params).length === 0 && selectedManagerId) {
      params.assignedToId = selectedManagerId;
    }

    if (Object.keys(params).length > 0) {
      await onUpdateTicket(ticket.id, ticket.version, params);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim() || isSendingComment) return;
    setIsSendingComment(true);
    try {
      await onAddComment(ticket.id, newComment.trim(), isInternalComment);
      setNewComment('');
    } finally {
      setIsSendingComment(false);
    }
  };

  const handleRejectConfirm = async () => {
    const err = validateTicketNote(rejectReason, language);
    if (err) {
      setRejectError(err);
      return;
    }
    setRejectError(null);
    await onReject(ticket.id, ticket.version, rejectReason.trim());
    setShowRejectModal(false);
    setRejectReason('');
  };

  const rejectTrimmedLen = rejectReason.trim().length;
  const isRejectValid =
    rejectTrimmedLen >= TICKET_NOTE_MIN_LENGTH &&
    rejectTrimmedLen <= TICKET_NOTE_MAX_LENGTH;

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm"
            onClick={onClose}
          >
            <motion.div
              initial={{ scale: 0.96, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 18 }}
              className="relative w-full max-w-[1120px] max-h-[90vh] rounded-2xl border border-white/60 bg-[#ebe4d8] shadow-2xl overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-[#c3a26c]/20 to-[#c3a26c]/5 px-6 py-4 border-b border-white/40 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute right-4 top-4 rounded-full p-1.5 text-stone-500 hover:bg-white/50 transition z-10"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="flex items-center justify-between flex-wrap gap-3 pr-10">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#c3a26c]/20">
                      <AlertCircle className="h-5 w-5 text-[#9d7443]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-semibold text-stone-700">
                          {ticket.code}
                        </span>
                        <span className="rounded bg-white/60 px-1.5 py-0.5 font-mono text-[11px] text-stone-500 border border-white/70">
                          v{ticket.version}
                        </span>
                        <StatusBadge type="status" value={ticket.status} size="md" />
                        {ticket.priority && (
                          <StatusBadge type="priority" value={ticket.priority} size="sm" />
                        )}
                        {ticket.cycleNo && ticket.cycleNo > 1 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                            <RefreshCw className="h-3 w-3" />
                            {t('opsTickets.cyclePrefix', 'Chu kỳ #')}{ticket.cycleNo}
                          </span>
                        )}
                        {ticket.pendingReopenRequest && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                            <RotateCcw className="h-3 w-3" />
                            {t('opsTickets.pendingReopenBadge', 'Chờ duyệt mở lại')}
                          </span>
                        )}
                        {isOverdue && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold border border-red-200">
                            <AlertTriangle className="h-3 w-3" />
                            {t('opsTickets.statusOverdue', 'Quá hạn SLA')}
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl font-semibold text-stone-950 mt-1 line-clamp-2 break-words">
                        {ticket.title}
                      </h2>
                    </div>
                  </div>

                  {/* Phase 3 Command Actions */}
                  <div className="flex gap-2 flex-wrap items-center">
                    {canClaim && (
                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={() => onClaim(ticket.id, ticket.version)}
                        className="rounded-xl bg-[#2f2a24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#40382f] transition flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
                      >
                        {isActionLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <UserCheck className="h-4 w-4" />
                        )}
                        {t('opsTickets.claimBtn', 'Nhận việc')}
                      </button>
                    )}

                    {canStart && (
                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={() => setShowStartModal(true)}
                        className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
                      >
                        <Play className="h-4 w-4" />
                        {t('opsTickets.startWorkBtn', 'Bắt đầu xử lý')}
                      </button>
                    )}

                    {canResolve && (
                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={() => setShowResolveModal(true)}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
                      >
                        <CheckCircle className="h-4 w-4" />
                        {t('opsTickets.resolveBtn', 'Hoàn tất xử lý')}
                      </button>
                    )}

                    {canReject && (
                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={() => {
                          setRejectReason('');
                          setRejectError(null);
                          setShowRejectModal(true);
                        }}
                        className="rounded-xl border border-red-300 bg-white/50 px-3.5 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 transition flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        {t('opsTickets.rejectBtn', 'Từ chối')}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto overscroll-contain">
                {isDetailLoading ? (
                  <div className="flex items-center justify-center py-20 gap-2 text-stone-500">
                    <Loader2 className="h-5 w-5 animate-spin text-[#9d7443]" />
                    <span className="text-sm">{t('opsTickets.loadingDetail', 'Đang tải chi tiết phiếu...')}</span>
                  </div>
                ) : (
                  <div className="p-6 space-y-5">
                    {/* Admin Reopen Request Review Panel */}
                    {(ticket.pendingReopenRequest || ticket.reopenRequest) && (
                      <AdminReopenReviewPanel
                        ticket={ticket}
                        isAdmin={isAdmin}
                        isSubmitting={isActionLoading}
                        staffOptions={managersList}
                        onReview={async (requestId, payload) => {
                          await onReviewReopen(ticket.id, requestId, {
                            expectedVersion: ticket.version,
                            ...payload,
                          });
                        }}
                      />
                    )}

                    {/* Phase 3 SLA & Lifecycle Metadata Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-white/50 bg-white/40 p-4">
                      <div>
                        <p className="text-xs text-stone-500">{t('opsTickets.slaResponseDue', 'Hạn phản hồi (SLA)')}</p>
                        <p className="mt-0.5 text-sm font-semibold text-stone-900">
                          {formatTicketDateTime(ticket.responseDueAt)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-stone-500">{t('opsTickets.slaResolutionDue', 'Hạn xử lý (SLA)')}</p>
                        <p
                          className={cn(
                            'mt-0.5 text-sm font-semibold',
                            isOverdue ? 'text-red-700' : 'text-stone-900'
                          )}
                        >
                          {formatTicketDateTime(ticket.resolutionDueAt || ticket.deadline)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-stone-500">
                          {ticket.backendStatus === 'RESOLVED'
                            ? t('opsTickets.autoCloseAfter', 'Tự động đóng sau')
                            : ticket.backendStatus === 'CLOSED'
                            ? t('opsTickets.reopenUntil', 'Mở lại đến trước')
                            : t('opsTickets.processingCycle', 'Chu kỳ xử lý')}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-stone-900">
                          {ticket.backendStatus === 'RESOLVED'
                            ? formatTicketDateTime(ticket.confirmationDueAt)
                            : ticket.backendStatus === 'CLOSED'
                            ? formatTicketDateTime(ticket.reopenEligibleUntil)
                            : `${t('opsTickets.cyclePrefix', 'Chu kỳ #')}${ticket.cycleNo ?? 1}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-stone-500">
                          {ticket.closeReason ? t('opsTickets.closeReasonLabel', 'Lý do đóng phiếu') : t('opsTickets.updatedAtLabel', 'Cập nhật lúc')}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-stone-900">
                          {ticket.closeReason
                            ? formatCloseReason(ticket.closeReason, language)
                            : formatTicketDateTime(ticket.updatedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* LEFT COLUMN */}
                      <div className="space-y-5">
                        {/* Location Box */}
                        <div className="rounded-xl border border-white/40 bg-white/35 p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <MapPin className="h-4 w-4 text-stone-500" />
                            <h3 className="text-sm font-semibold text-stone-700">{t('opsTickets.locationTitle', 'Vị trí')}</h3>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pl-6">
                            <div className="text-sm text-stone-600">
                              {t('opsTickets.blockLabel', 'Khu:')}{' '}
                              <span className="font-medium text-stone-800">
                                {ticket.blockName}
                              </span>
                            </div>
                            <div className="text-sm text-stone-600">
                              {t('opsTickets.floorLabel', 'Tầng:')}{' '}
                              <span className="font-medium text-stone-800">
                                {ticket.floorLevel}
                              </span>
                            </div>
                            <div className="text-sm text-stone-600">
                              {t('opsTickets.roomLabel', 'Phòng:')}{' '}
                              <span className="font-medium text-stone-800">
                                {ticket.roomNumber}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Description Box */}
                        <div className="rounded-xl border border-white/40 bg-white/35 p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <FileText className="h-4 w-4 text-stone-500" />
                            <h3 className="text-sm font-semibold text-stone-700">
                              {t('opsTickets.descriptionTitle', 'Mô tả sự cố')}
                            </h3>
                          </div>
                          <div className="pl-6 space-y-3">
                            <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">
                              {ticket.description || t('opsTickets.noDescription', 'Không có mô tả chi tiết.')}
                            </p>
                            {ticket.resolutionNote && ticket.backendStatus !== 'REJECTED' && (
                              <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3">
                                <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">
                                  {t('opsTickets.resolutionNoteTitle', 'Ghi chú kết quả xử lý')}
                                </p>
                                <p className="mt-1 text-sm text-emerald-950">
                                  {ticket.resolutionNote}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Reported By Box */}
                        <div className="rounded-xl border border-white/40 bg-white/35 p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <User className="h-4 w-4 text-stone-500" />
                            <h3 className="text-sm font-semibold text-stone-700">
                              {t('opsTickets.reportedByTitle', 'Người báo cáo')}
                            </h3>
                          </div>
                          <div className="pl-6 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c3a26c]/20">
                              <User className="h-5 w-5 text-[#9d7443]" />
                            </div>
                            <div>
                              <p className="font-medium text-stone-950">
                                {ticket.createdBy.name}
                              </p>
                              <p className="text-xs text-stone-500">
                                {ticket.createdBy.studentId}
                              </p>
                            </div>
                            <div className="ml-auto text-right">
                              <p className="text-xs text-stone-500">{t('opsTickets.createdAtLabel', 'Tạo lúc')}</p>
                              <p className="text-sm font-medium text-stone-700">
                                {formatTicketDateTime(ticket.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Attachments Box */}
                        <div className="rounded-xl border border-white/40 bg-white/35 p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Paperclip className="h-4 w-4 text-stone-500" />
                            <h3 className="text-sm font-semibold text-stone-700">
                              {t('opsTickets.attachmentsTitle', 'Tệp đính kèm & minh chứng')} ({ticket.attachments.length})
                            </h3>
                          </div>
                          <div className="pl-6">
                            <AttachmentGallery
                              attachments={ticket.attachments}
                              onView={setViewingAttachment}
                            />
                          </div>
                        </div>
                      </div>

                      {/* RIGHT COLUMN */}
                      <div className="space-y-5">
                        {/* Assignment & Priority Box */}
                        {canUpdateAssign ? (
                          <div className="rounded-xl border border-white/40 bg-white/35 p-4 space-y-4">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <UserCheck className="h-4 w-4 text-stone-500" />
                                <h3 className="text-sm font-semibold text-stone-700">
                                  {t('opsTickets.assignPriorityAdminTitle', 'Phân công & Mức ưu tiên (Admin)')}
                                </h3>
                              </div>
                              <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={handleSaveAssignment}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#9d7443] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#876237] transition disabled:opacity-50"
                              >
                                {isActionLoading ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Save className="h-3.5 w-3.5" />
                                )}
                                {t('opsTickets.saveChangesBtn', 'Lưu thay đổi')}
                              </button>
                            </div>

                            {/* Priority Selection */}
                            <div>
                              <label className="text-xs font-semibold text-stone-600 block mb-1.5">
                                {t('opsTickets.labelPriority', 'Mức ưu tiên')}
                              </label>
                              <div className="grid grid-cols-3 gap-2">
                                {priorityOptions.map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setSelectedPriority(opt.value)}
                                    className={cn(
                                      'px-3 py-2 rounded-lg text-xs font-semibold transition border',
                                      selectedPriority === opt.value
                                        ? opt.color + ' border-current shadow-xs'
                                        : 'bg-white/50 text-stone-600 border-white/60 hover:bg-white/80'
                                    )}
                                  >
                                    {t(opt.labelKey, opt.defaultLabel)}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Assign Manager */}
                            <div className="relative" ref={assignButtonRef}>
                              <label className="text-xs font-semibold text-stone-600 block mb-1.5">
                                {t('opsTickets.assignedStaffLabel', 'Nhân viên phụ trách')}
                              </label>
                              <button
                                type="button"
                                onClick={() => setShowAssignDropdown(!showAssignDropdown)}
                                className="w-full flex items-center justify-between rounded-lg border border-white/60 bg-white/50 px-3.5 py-2 text-sm text-stone-700 hover:bg-white/80 transition"
                              >
                                <span className="truncate">
                                  {selectedManager?.name ||
                                    ticket.assignedTo?.name ||
                                    t('opsTickets.selectStaffPlaceholder', 'Chọn nhân viên phụ trách')}
                                </span>
                                <ChevronDown
                                  className={cn(
                                    'h-4 w-4 flex-shrink-0 transition',
                                    showAssignDropdown && 'rotate-180'
                                  )}
                                />
                              </button>
                              <AssignManagerDropdown
                                isOpen={showAssignDropdown}
                                onClose={() => setShowAssignDropdown(false)}
                                onSelect={(id) => setSelectedManagerId(id)}
                                selectedId={selectedManagerId}
                                managersList={managersList}
                              />
                            </div>

                            {/* Deadline */}
                            <div>
                              <label className="text-xs font-semibold text-stone-600 block mb-1.5">
                                {t('opsTickets.dueDateLabel', 'Hạn xử lý (Due Date)')}
                              </label>
                              <input
                                type="date"
                                value={deadline}
                                onChange={(e) => setDeadline(e.target.value)}
                                className="w-full rounded-lg border border-white/60 bg-white/50 px-3.5 py-2 text-sm text-stone-700 hover:bg-white/80 focus:outline-none focus:ring-2 focus:ring-[#c3a26c]/40"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-white/40 bg-white/35 p-4">
                            <div className="flex items-center gap-2 mb-3">
                              <UserCheck className="h-4 w-4 text-stone-500" />
                              <h3 className="text-sm font-semibold text-stone-700">
                                {t('opsTickets.assignmentSectionTitle', 'Phân công xử lý')}
                              </h3>
                            </div>
                            <div className="pl-6 space-y-2.5">
                              {ticket.assignees.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {ticket.assignees.map((assignee) => (
                                    <div
                                      key={assignee.id || assignee.name}
                                      className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5"
                                    >
                                      <UserCheck className="h-4 w-4 text-emerald-700" />
                                      <div>
                                        <p className="text-xs font-semibold text-stone-900">
                                          {assignee.name}
                                        </p>
                                        {assignee.email && (
                                          <p className="text-[11px] text-stone-500">
                                            {assignee.email}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm text-stone-500">
                                  {t('opsTickets.noAssigneeYet', 'Chưa có nhân viên nhận xử lý.')}
                                </p>
                              )}
                              {ticket.priority && (
                                <div className="flex items-center gap-2 pt-1">
                                  <Flag className="h-4 w-4 text-stone-400" />
                                  <span className="text-xs text-stone-600">{t('opsTickets.priorityShortLabel', 'Ưu tiên:')}</span>
                                  <StatusBadge type="priority" value={ticket.priority} size="sm" />
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Timeline Box */}
                        <div className="rounded-xl border border-white/40 bg-white/35 p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Clock className="h-4 w-4 text-stone-500" />
                            <h3 className="text-sm font-semibold text-stone-700">
                              {t('opsTickets.timelineTitle', 'Lịch sử xử lý')}
                            </h3>
                          </div>
                          <div className="max-h-[220px] overflow-y-auto pr-2 space-y-0 overscroll-contain">
                            {ticket.timeline.map((event, idx) => (
                              <TimelineItem
                                key={event.id}
                                event={event}
                                isLast={idx === ticket.timeline.length - 1}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Comments Box */}
                        <div className="rounded-xl border border-white/40 bg-white/35 p-4 flex flex-col">
                          <div className="flex items-center gap-2 mb-3">
                            <MessageCircle className="h-4 w-4 text-stone-500" />
                            <h3 className="text-sm font-semibold text-stone-700">
                              {t('opsTickets.commentsTitle', 'Trao đổi & Ghi chú')} ({ticket.comments.length})
                            </h3>
                          </div>
                          <div className="space-y-3 flex-1 overflow-y-auto mb-4 overscroll-contain max-h-[240px]">
                            {ticket.comments.map((comment) => (
                              <CommentItem key={comment.id} comment={comment} />
                            ))}
                            {ticket.comments.length === 0 && (
                              <p className="text-sm text-stone-400 text-center py-4">
                                {t('opsTickets.noCommentsYet', 'Chưa có bình luận nào.')}
                              </p>
                            )}
                          </div>

                          {canComment ? (
                            <div className="space-y-2 pt-3 border-t border-white/40">
                              <label className="inline-flex items-center gap-2 text-xs text-stone-600 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isInternalComment}
                                  onChange={(e) => setIsInternalComment(e.target.checked)}
                                  className="rounded border-stone-300 text-[#9d7443] focus:ring-[#9d7443]"
                                />
                                <Lock className="h-3 w-3 text-amber-700" />
                                <span>{t('opsTickets.internalCommentLabel', 'Ghi chú nội bộ (chỉ nhân viên/Admin thấy)')}</span>
                              </label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={newComment}
                                  onChange={(e) => setNewComment(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                      e.preventDefault();
                                      handleSubmitComment();
                                    }
                                  }}
                                  placeholder={
                                    isInternalComment
                                      ? t('opsTickets.internalCommentPlaceholder', 'Nhập ghi chú nội bộ...')
                                      : t('opsTickets.publicCommentPlaceholder', 'Nhập phản hồi cho sinh viên...')
                                  }
                                  className="flex-1 rounded-lg border border-white/60 bg-white/60 px-3 py-2 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#c3a26c]/40"
                                />
                                <button
                                  type="button"
                                  onClick={handleSubmitComment}
                                  disabled={!newComment.trim() || isSendingComment}
                                  className="rounded-lg bg-[#9d7443] px-3.5 py-2 text-white hover:bg-[#876237] transition disabled:opacity-50"
                                >
                                  {isSendingComment ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Send className="h-4 w-4" />
                                  )}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="pt-3 border-t border-white/40 text-center text-xs text-stone-500">
                              {t('opsTickets.closedCommentNotice', 'Phiếu đã đóng hoặc bị từ chối, không thể bình luận thêm.')}
                            </p>
                          )}
                        </div>

                        {/* Rejection Reason Box */}
                        {ticket.backendStatus === 'REJECTED' && ticket.rejectedReason && (
                          <div className="rounded-xl border border-red-200 bg-red-50/80 p-4">
                            <div className="flex items-center gap-2 mb-1.5">
                              <XCircle className="h-4 w-4 text-red-600" />
                              <h3 className="text-sm font-semibold text-red-800">
                                {t('opsTickets.rejectionReasonTitle', 'Lý do từ chối')}
                              </h3>
                            </div>
                            <p className="text-sm text-red-700 pl-6">
                              {ticket.rejectedReason}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Phase 3 Start Work Modal */}
        <StartWorkModal
          isOpen={showStartModal}
          isSubmitting={isActionLoading}
          ticketCode={ticket.code}
          onClose={() => setShowStartModal(false)}
          onSubmit={async (note) => {
            await onStartWork(ticket.id, ticket.version, note);
          }}
        />

        {/* Phase 3 Resolve Ticket Modal (Note + Evidence Files) */}
        <ResolveTicketModal
          isOpen={showResolveModal}
          isSubmitting={isActionLoading}
          ticketCode={ticket.code}
          onClose={() => setShowResolveModal(false)}
          onSubmit={async (note, files) => {
            await onResolve(ticket.id, ticket.version, note, files);
          }}
        />

        {/* Reject Modal (10-4000 char validation + expectedVersion) */}
        {showRejectModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm"
            onClick={() => setShowRejectModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="relative w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-white/60 bg-[#f3eee6] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-red-100/60 to-red-50/30 px-5 py-4 border-b border-white/40 shrink-0">
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-600" />
                  <h2 className="text-base font-semibold text-stone-950">
                    {t('opsTickets.rejectModalTitle', 'Từ chối phiếu')} ({ticket.code})
                  </h2>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  {t('opsTickets.rejectModalSubtitle', 'Nhập lý do từ chối cụ thể để thông báo cho sinh viên (tối thiểu 10 ký tự)')}
                </p>
              </div>
              <div className="p-5 space-y-3 overflow-y-auto">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-700">{t('opsTickets.rejectReasonLabel', 'Lý do từ chối *')}</span>
                  <span
                    className={cn(
                      rejectTrimmedLen > 0 && !isRejectValid
                        ? 'text-red-600 font-medium'
                        : 'text-stone-500'
                    )}
                  >
                    {rejectTrimmedLen}/{TICKET_NOTE_MAX_LENGTH} ({t('opsTickets.minCharsPrefix', 'tối thiểu')}{' '}
                    {TICKET_NOTE_MIN_LENGTH})
                  </span>
                </div>
                <textarea
                  value={rejectReason}
                  onChange={(e) => {
                    setRejectReason(e.target.value);
                    if (rejectError) setRejectError(null);
                  }}
                  placeholder={t('opsTickets.rejectReasonPlaceholder', 'Nhập lý do từ chối phiếu hỗ trợ...')}
                  rows={4}
                  maxLength={TICKET_NOTE_MAX_LENGTH}
                  className="w-full rounded-xl border border-stone-300/80 bg-white/80 px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-red-400/40 resize-none"
                  autoFocus
                />
                {rejectError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {rejectError}
                  </p>
                )}
                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowRejectModal(false)}
                    disabled={isActionLoading}
                    className="flex-1 rounded-xl border border-stone-300 bg-white/60 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-white transition"
                  >
                    {t('opsTickets.cancelBtn', 'Hủy')}
                  </button>
                  <button
                    type="button"
                    onClick={handleRejectConfirm}
                    disabled={!isRejectValid || isActionLoading}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-50"
                  >
                    {isActionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t('opsTickets.confirmRejectBtn', 'Xác nhận từ chối')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attachment Viewer */}
      <AnimatePresence>
        {viewingAttachment && (
          <AttachmentViewer
            attachment={viewingAttachment}
            onClose={() => setViewingAttachment(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
