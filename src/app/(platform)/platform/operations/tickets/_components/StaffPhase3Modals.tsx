'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle,
  Loader2,
  Paperclip,
  Play,
  RotateCcw,
  ShieldAlert,
  Upload,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  formatTicketDateTime,
  TICKET_ACCEPT_ATTRIBUTE,
  TICKET_MAX_FILES,
  TICKET_NOTE_MAX_LENGTH,
  TICKET_NOTE_MIN_LENGTH,
  validateTicketFiles,
  validateTicketNote,
} from '@/lib/ticketUtils';
import type { Ticket } from './types';

interface StaffOption {
  id: string;
  name: string;
  role: string;
}

interface StartWorkModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  ticketCode: string;
  onClose: () => void;
  onSubmit: (note: string) => Promise<void>;
}

export function StartWorkModal(props: StartWorkModalProps) {
  if (!props.isOpen) return null;
  return <StartWorkModalContent {...props} />;
}

function StartWorkModalContent({
  isSubmitting,
  ticketCode,
  onClose,
  onSubmit,
}: StartWorkModalProps) {
  const { language, t } = useLanguage();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const trimmedLen = note.trim().length;
  const isValid =
    trimmedLen >= TICKET_NOTE_MIN_LENGTH && trimmedLen <= TICKET_NOTE_MAX_LENGTH;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateTicketNote(note, language);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    await onSubmit(note.trim());
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 16 }}
        className="relative w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-white/60 bg-[#f3eee6] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-white/50 bg-sky-50/70 px-5 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Play className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-950">
                {t('opsTickets.startModalTitle', 'Bắt đầu xử lý')} ({ticketCode})
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                {t('opsTickets.startModalSubtitle', 'Ghi nhận thời điểm phản hồi đầu tiên và chuyển sang Đang xử lý')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-stone-400 hover:bg-white/60 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4 overflow-y-auto">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-stone-800">
                {t('opsTickets.startNoteLabel', 'Ghi chú bắt đầu xử lý')} <span className="text-red-500">*</span>
              </label>
              <span
                className={cn(
                  'text-xs',
                  trimmedLen > 0 && !isValid ? 'text-red-600 font-medium' : 'text-stone-500'
                )}
              >
                {trimmedLen}/{TICKET_NOTE_MAX_LENGTH} ({t('opsTickets.minCharsPrefix', 'tối thiểu')} {TICKET_NOTE_MIN_LENGTH})
              </span>
            </div>
            <textarea
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t('opsTickets.startNotePlaceholder', 'Ví dụ: Bắt đầu kiểm tra và sửa chữa đường ống tại phòng...')}
              rows={4}
              maxLength={TICKET_NOTE_MAX_LENGTH}
              className="w-full resize-none rounded-xl border border-stone-300/80 bg-white/80 px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-sky-500 focus:outline-none"
              autoFocus
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 rounded-xl border border-stone-300 bg-white/60 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-white transition"
            >
              {t('opsTickets.cancelBtn', 'Hủy')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isValid}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {t('opsTickets.startSubmitBtn', 'Bắt đầu xử lý')}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

interface ResolveTicketModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  ticketCode: string;
  onClose: () => void;
  onSubmit: (note: string, files: File[]) => Promise<void>;
}

export function ResolveTicketModal(props: ResolveTicketModalProps) {
  if (!props.isOpen) return null;
  return <ResolveTicketModalContent {...props} />;
}

function ResolveTicketModalContent({
  isSubmitting,
  ticketCode,
  onClose,
  onSubmit,
}: ResolveTicketModalProps) {
  const { language, t } = useLanguage();
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    previewUrlsRef.current = previewUrls;
  }, [previewUrls]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const trimmedLen = note.trim().length;
  const isValid =
    trimmedLen >= TICKET_NOTE_MIN_LENGTH && trimmedLen <= TICKET_NOTE_MAX_LENGTH;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    if (incoming.length === 0) return;

    const fileErr = validateTicketFiles(incoming, files.length, language);
    if (fileErr) {
      setError(fileErr);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setError(null);
    setFiles((prev) => [...prev, ...incoming]);
    setPreviewUrls((prev) => [
      ...prev,
      ...incoming.map((f) => URL.createObjectURL(f)),
    ]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveFile = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateTicketNote(note, language);
    if (validationError) {
      setError(t('opsTickets.resolveNoteMinError', 'Vui lòng nhập ghi chú kết quả xử lý (tối thiểu 10 ký tự).'));
      return;
    }
    setError(null);
    await onSubmit(note.trim(), files);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 16 }}
        className="relative w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-white/60 bg-[#f3eee6] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-white/50 bg-emerald-50/70 px-5 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-950">
                {t('opsTickets.resolveModalTitle', 'Hoàn tất xử lý')} ({ticketCode})
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                {t('opsTickets.resolveModalSubtitle', 'Phiếu sẽ chuyển sang Đã xử lý và chờ sinh viên xác nhận trong 72 giờ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-stone-400 hover:bg-white/60 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4 overflow-y-auto">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-stone-800">
                {t('opsTickets.resolveNoteLabel', 'Ghi chú kết quả xử lý')} <span className="text-red-500">*</span>
              </label>
              <span
                className={cn(
                  'text-xs',
                  trimmedLen > 0 && !isValid ? 'text-red-600 font-medium' : 'text-stone-500'
                )}
              >
                {trimmedLen}/{TICKET_NOTE_MAX_LENGTH} ({t('opsTickets.minCharsPrefix', 'tối thiểu')} {TICKET_NOTE_MIN_LENGTH})
              </span>
            </div>
            <textarea
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t('opsTickets.resolveNotePlaceholder', 'Ví dụ: Đã thay thế van khóa và kiểm tra áp lực nước ổn định...')}
              rows={4}
              maxLength={TICKET_NOTE_MAX_LENGTH}
              className="w-full resize-none rounded-xl border border-stone-300/80 bg-white/80 px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-stone-800">
                {t('opsTickets.evidenceLabel', 'Ảnh / Tài liệu minh chứng (tùy chọn)')}
              </label>
              <span className="text-xs text-stone-500">
                {t('opsTickets.evidenceLimitPrefix', 'Tối đa')} {TICKET_MAX_FILES} {t('opsTickets.evidenceLimitSuffix', 'tệp (PNG, JPG, WEBP, PDF ≤ 10MB)')}
              </span>
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-white/60 px-4 py-3 text-sm font-medium text-stone-600 hover:border-emerald-500 hover:bg-white transition">
              <Upload className="h-4 w-4" />
              <span>{t('opsTickets.uploadEvidence', 'Tải lên minh chứng')} ({files.length}/{TICKET_MAX_FILES})</span>
              <input
                ref={fileInputRef}
                type="file"
                accept={TICKET_ACCEPT_ATTRIBUTE}
                multiple
                disabled={files.length >= TICKET_MAX_FILES}
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="relative flex items-center gap-2 rounded-lg border border-stone-200 bg-white/80 p-1.5 pr-6"
                  >
                    {file.type.startsWith('image/') ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewUrls[idx]}
                        alt={file.name}
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded bg-stone-100 text-stone-500">
                        <Paperclip className="h-4 w-4" />
                      </div>
                    )}
                    <div className="max-w-[140px]">
                      <p className="truncate text-xs font-medium text-stone-700">
                        {file.name}
                      </p>
                      <p className="text-[10px] text-stone-400">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(idx)}
                      className="absolute right-1 top-1 text-stone-400 hover:text-red-600"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 rounded-xl border border-stone-300 bg-white/60 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-white transition"
            >
              {t('opsTickets.cancelBtn', 'Hủy')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isValid}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4" />
              )}
              {t('opsTickets.confirmResolveBtn', 'Xác nhận hoàn tất')}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

interface AdminReopenReviewPanelProps {
  ticket: Ticket;
  isAdmin: boolean;
  isSubmitting: boolean;
  staffOptions: StaffOption[];
  onReview: (
    requestId: string,
    payload: {
      approved: boolean;
      reviewNote: string;
      assigneeIds?: string[];
    }
  ) => Promise<void>;
}

export function AdminReopenReviewPanel(props: AdminReopenReviewPanelProps) {
  const reopen = props.ticket.reopenRequest;
  const isPending =
    Boolean(props.ticket.pendingReopenRequest) || reopen?.status === 'PENDING';

  if (!reopen && !isPending) return null;

  return (
    <AdminReopenReviewPanelContent
      key={`${props.ticket.id}-${reopen?.id ?? 'none'}-${props.ticket.version}`}
      {...props}
    />
  );
}

function AdminReopenReviewPanelContent({
  ticket,
  isAdmin,
  isSubmitting,
  staffOptions,
  onReview,
}: AdminReopenReviewPanelProps) {
  const { language, t } = useLanguage();
  const reopen = ticket.reopenRequest;
  const isPending =
    Boolean(ticket.pendingReopenRequest) || reopen?.status === 'PENDING';

  const [reviewNote, setReviewNote] = useState('');
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>(() =>
    (ticket.assignees || []).map((a) => a.id).filter(Boolean)
  );
  const [error, setError] = useState<string | null>(null);

  const canReview =
    isPending &&
    Boolean(reopen?.id) &&
    (isAdmin || ticket.allowedActions?.includes('REVIEW_REOPEN'));

  const toggleAssignee = (id: string) => {
    setSelectedAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const trimmedLen = reviewNote.trim().length;
  const isNoteValid =
    trimmedLen >= TICKET_NOTE_MIN_LENGTH && trimmedLen <= TICKET_NOTE_MAX_LENGTH;

  const handleDecision = async (approved: boolean) => {
    if (!reopen?.id) return;
    const validationErr = validateTicketNote(reviewNote, language);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError(null);
    await onReview(reopen.id, {
      approved,
      reviewNote: reviewNote.trim(),
      assigneeIds: approved && selectedAssigneeIds.length > 0 ? selectedAssigneeIds : undefined,
    });
  };

  const decisionText = reopen?.reviewNote ?? reopen?.decisionReason;

  return (
    <div className="rounded-xl border border-amber-300/90 bg-gradient-to-br from-amber-50/90 via-white/80 to-stone-50/80 p-4 space-y-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <RotateCcw className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              {t('opsTickets.reopenPanelTitle', 'Xét duyệt yêu cầu mở lại phiếu')}
            </h3>
            {reopen?.requestedAt && (
              <p className="text-xs text-stone-500">
                {t('opsTickets.reopenSentBy', 'Gửi bởi')} {reopen.requesterName || ticket.createdBy.name} {t('opsTickets.reopenAt', 'lúc')}{' '}
                {formatTicketDateTime(reopen.requestedAt)}
              </p>
            )}
          </div>
        </div>

        <span
          className={cn(
            'rounded-full border px-2.5 py-0.5 text-xs font-semibold',
            reopen?.status === 'APPROVED'
              ? 'border-emerald-200 bg-emerald-100 text-emerald-800'
              : reopen?.status === 'REJECTED'
              ? 'border-red-200 bg-red-100 text-red-800'
              : 'border-amber-200 bg-amber-100 text-amber-800'
          )}
        >
          {reopen?.status === 'APPROVED'
            ? t('opsTickets.reopenApproved', 'Đã phê duyệt')
            : reopen?.status === 'REJECTED'
            ? t('opsTickets.reopenRejected', 'Đã từ chối')
            : t('opsTickets.reopenPending', 'Chờ Admin xét duyệt')}
        </span>
      </div>

      {reopen?.reason && (
        <div className="rounded-lg border border-amber-200/70 bg-white/80 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            {t('opsTickets.reopenStudentReason', 'Lý do sinh viên xin mở lại')}
          </p>
          <p className="mt-1 text-sm text-stone-800 leading-relaxed">
            {reopen.reason}
          </p>
        </div>
      )}

      {canReview ? (
        <div className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-stone-700">
                {t('opsTickets.reviewNoteLabel', 'Ghi chú xét duyệt (Review Note)')} <span className="text-red-500">*</span>
              </label>
              <span
                className={cn(
                  'text-[11px]',
                  trimmedLen > 0 && !isNoteValid
                    ? 'text-red-600 font-medium'
                    : 'text-stone-500'
                )}
              >
                {trimmedLen}/{TICKET_NOTE_MAX_LENGTH} ({t('opsTickets.minCharsPrefix', 'tối thiểu')} {TICKET_NOTE_MIN_LENGTH})
              </span>
            </div>
            <textarea
              value={reviewNote}
              onChange={(e) => {
                setReviewNote(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t('opsTickets.reviewNotePlaceholder', 'Nhập lý do phê duyệt hoặc từ chối mở lại phiếu (tối thiểu 10 ký tự)...')}
              rows={3}
              maxLength={TICKET_NOTE_MAX_LENGTH}
              className="w-full resize-none rounded-xl border border-stone-300/80 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-[#c3a26c] focus:outline-none"
            />
          </div>

          {staffOptions.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-stone-500" />
                {t('opsTickets.assignStaffOnReopen', 'Phân công nhân viên xử lý khi mở lại (tùy chọn)')}
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                {staffOptions.map((staff) => {
                  const selected = selectedAssigneeIds.includes(staff.id);
                  return (
                    <button
                      key={staff.id}
                      type="button"
                      onClick={() => toggleAssignee(staff.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition',
                        selected
                          ? 'border-[#9d7443] bg-[#9d7443] text-white'
                          : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
                      )}
                    >
                      <span>{staff.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleDecision(true)}
              disabled={isSubmitting || !isNoteValid}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4" />
              )}
              {t('opsTickets.approveReopenBtn', 'Phê duyệt mở lại')}
            </button>
            <button
              type="button"
              onClick={() => handleDecision(false)}
              disabled={isSubmitting || !isNoteValid}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              {t('opsTickets.rejectReopenBtn', 'Từ chối mở lại')}
            </button>
          </div>
        </div>
      ) : isPending ? (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{t('opsTickets.adminOnlyReopenNotice', 'Chỉ Quản trị viên (Admin) mới có quyền xét duyệt yêu cầu mở lại phiếu.')}</span>
        </div>
      ) : decisionText ? (
        <div className="rounded-lg border border-stone-200 bg-white/70 p-3 text-xs text-stone-700 space-y-1">
          <p>
            <span className="font-semibold text-stone-900">{t('opsTickets.reviewNotePrefix', 'Ghi chú xét duyệt:')} </span>
            {decisionText}
          </p>
          {reopen?.reviewedAt && (
            <p className="text-stone-500">
              {reopen.reviewerName ? `${t('opsTickets.reviewedByPrefix', 'Duyệt bởi')} ${reopen.reviewerName} • ` : ''}
              {formatTicketDateTime(reopen.reviewedAt)}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
