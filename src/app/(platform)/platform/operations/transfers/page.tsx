// app/(platform)/platform/operations/transfers/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeftRight, 
  CheckCircle2, 
  XCircle, 
  Search, 
  RefreshCw, 
  Loader2, 
  Home,
  DoorClosed,
  Wand2,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { transferRequestService } from '@/services/transferRequestService';
import { buildingService } from '@/services/buildingService';
import { residentService } from '@/services/residentService';
import { extractPlacementError, getPlacementFailureMessage } from '@/lib/placementErrors';
import type { TransferRequestResponseDto, ResidentResponseDto, BuildingNodeResponseDto } from '@/types/models';
import { toast } from 'sonner';
import { useLanguage } from '@/i18n/LanguageContext';

export default function AdminTransfersPage() {
  const { t } = useLanguage();
  const [requests, setRequests] = useState<TransferRequestResponseDto[]>([]);
  const [users, setUsers] = useState<ResidentResponseDto[]>([]);
  const [rooms, setRooms] = useState<BuildingNodeResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal states
  const [manualModalReq, setManualModalReq] = useState<TransferRequestResponseDto | null>(null);
  const [executeModalReq, setExecuteModalReq] = useState<TransferRequestResponseDto | null>(null);
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);
  const [confirmAutoReq, setConfirmAutoReq] = useState<TransferRequestResponseDto | null>(null);
  
  const [targetRoomNodeId, setTargetRoomNodeId] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [transfersRes, usersRes, nodesRes] = await Promise.allSettled([
        transferRequestService.listAll(),
        residentService.list(),
        buildingService.listNodes(),
      ]);

      const loadedRequests = transfersRes.status === 'fulfilled' && transfersRes.value && Array.isArray(transfersRes.value) ? transfersRes.value : [];
      const loadedUsers = usersRes.status === 'fulfilled' && usersRes.value && Array.isArray(usersRes.value) ? usersRes.value : [];
      const allNodes = nodesRes.status === 'fulfilled' && nodesRes.value && Array.isArray(nodesRes.value) ? nodesRes.value : [];

      setRequests(loadedRequests);
      setUsers(loadedUsers);

      const leafRooms = allNodes.filter((n) => n.maxCapacity && n.maxCapacity > 0);
      setRooms(leafRooms);
      if (leafRooms.length > 0) {
        setTargetRoomNodeId(leafRooms[0].id);
      }
    } catch (e) {
      console.error('Failed to load transfers:', e);
      toast.error(t("common.cancel", "Could not load transfer requests."));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const notifyTransferResult = (result: TransferRequestResponseDto, fallbackRoomName?: string) => {
    if (result.executionStatus === 'MOVED') {
      toast.success(
        `Đã duyệt và chuyển sinh viên sang phòng ${fallbackRoomName || result.toRoomId || 'mới'} thành công!`
      );
    } else if (result.executionStatus === 'WAITING') {
      toast.info('Đã duyệt yêu cầu. Đang chờ xếp phòng đích (sinh viên vẫn ở phòng cũ).');
    } else if (result.executionStatus === 'FAILED') {
      const reason = getPlacementFailureMessage(result.failureCode, result.failureReason);
      toast.error(`Đã duyệt nhưng thực thi chuyển phòng thất bại: ${reason}`);
    } else {
      toast.success('Đã cập nhật trạng thái yêu cầu chuyển phòng.');
    }
  };

  // Manual Assign
  const handleApproveAndAssignManual = async (req: TransferRequestResponseDto) => {
    if (!targetRoomNodeId) {
      toast.error(t("platform.allocateRoom", "Please select target room!"));
      return;
    }
    const targetRoom = rooms.find(r => r.id === targetRoomNodeId);
    setIsProcessing(true);
    try {
      const result = await transferRequestService.updateStatus(req.id, {
        status: 'APPROVED',
        toRoomId: targetRoomNodeId,
        reviewNote: `Manual assignment to room ${targetRoom?.name || targetRoomNodeId}`,
      });

      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? result : r))
      );
      notifyTransferResult(result, targetRoom?.name);
      setManualModalReq(null);
    } catch (e: unknown) {
      console.error('Failed to approve transfer:', e);
      const parsed = extractPlacementError(e, 'Không thể duyệt yêu cầu chuyển phòng.');
      toast.error(parsed.message);
      if (parsed.isConflict) {
        await loadData();
        setManualModalReq(null);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Auto Assign
  const handleAutoAssign = async (req: TransferRequestResponseDto) => {
    const availableRoom = rooms.find(r => (r.maxCapacity || 4) > (r.currentOccupancy || 0));
    const selectedRoomId = req.toRoomId || availableRoom?.id || rooms[0]?.id;
    const selectedRoom = rooms.find(r => r.id === selectedRoomId);

    if (!selectedRoomId) {
      toast.error(t("common.cancel", "No suitable room found for auto assignment!"));
      setConfirmAutoReq(null);
      return;
    }

    setIsProcessing(true);
    try {
      const result = await transferRequestService.updateStatus(req.id, {
        status: 'APPROVED',
        toRoomId: selectedRoomId,
        reviewNote: 'Auto-assigned suitable room by system',
      });

      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? result : r))
      );
      notifyTransferResult(result, selectedRoom?.name || selectedRoomId);
      setConfirmAutoReq(null);
    } catch (e: unknown) {
      console.error('Failed to auto assign transfer:', e);
      const parsed = extractPlacementError(e, 'Không thể duyệt tự động yêu cầu chuyển phòng.');
      toast.error(parsed.message);
      if (parsed.isConflict) {
        await loadData();
        setConfirmAutoReq(null);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Execute / Retry approved transfer
  const handleExecuteTransfer = async (req: TransferRequestResponseDto, roomId?: string) => {
    const effectiveRoomId = roomId || req.toRoomId || undefined;
    if (!effectiveRoomId) {
      toast.error('Vui lòng chọn phòng đích để thực thi chuyển phòng.');
      return;
    }
    const targetRoom = rooms.find(r => r.id === effectiveRoomId);
    setIsProcessing(true);
    try {
      const result = await transferRequestService.executeTransfer(req.id, {
        toRoomId: effectiveRoomId,
      });
      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? result : r))
      );
      if (result.executionStatus === 'MOVED') {
        toast.success(`Đã thực thi chuyển phòng sang ${targetRoom?.name || effectiveRoomId} thành công!`);
      } else if (result.executionStatus === 'FAILED') {
        toast.error(
          `Thực thi chuyển phòng thất bại: ${getPlacementFailureMessage(result.failureCode, result.failureReason)}`
        );
      } else {
        toast.info('Đã cập nhật trạng thái thực thi chuyển phòng.');
      }
      setExecuteModalReq(null);
    } catch (e: unknown) {
      console.error('Failed to execute transfer:', e);
      const parsed = extractPlacementError(e, 'Không thể thực thi chuyển phòng.');
      toast.error(parsed.message);
      if (parsed.isConflict) {
        await loadData();
        setExecuteModalReq(null);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Reject
  const handleReject = async (id: string) => {
    setIsProcessing(true);
    try {
      const result = await transferRequestService.updateStatus(id, {
        status: 'REJECTED',
        reviewNote: 'Transfer request ineligible',
      });
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? result : r))
      );
      toast.success(t("common.completed", "Transfer request rejected."));
      setConfirmRejectId(null);
    } catch (e: unknown) {
      console.error('Failed to reject transfer:', e);
      const parsed = extractPlacementError(e, 'Từ chối yêu cầu thất bại.');
      toast.error(parsed.message);
      if (parsed.isConflict) {
        await loadData();
        setConfirmRejectId(null);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const userMap = new Map(users.map((u) => [u.id, u]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const filtered = requests.filter((req) => {
    if (filterStatus !== 'ALL' && req.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const u = userMap.get((req as any).userId);
      return (
        req.reason?.toLowerCase().includes(q) ||
        u?.fullName?.toLowerCase().includes(q) ||
        u?.email?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-[calc(100dvh-8rem)] overflow-hidden rounded-[2rem] border border-white/55 bg-[#ebe4d8] text-[#26231f] shadow-[0_30px_80px_-55px_rgba(38,35,31,0.72)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(255,255,255,0.9),transparent_28%),radial-gradient(circle_at_58%_42%,rgba(194,160,107,0.3),transparent_24%),radial-gradient(circle_at_88%_18%,rgba(87,75,59,0.2),transparent_26%),linear-gradient(135deg,rgba(255,255,255,0.54),rgba(150,137,116,0.24))]" />

      <div className="relative p-4 sm:p-6 2xl:p-7">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/34 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-stone-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-xl">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {t("platform.buildingOverview", "Room Management")}
            </div>
            <h1 className="text-3xl font-semibold leading-[1.02] tracking-tight text-[#28241f] md:text-5xl">
              {t("student.reportIssue", "Room Transfer Requests")}
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              {t("landing.heroSubtitle", "Review student room transfer applications and allocate suitable placements.")}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="flex items-center gap-1.5 rounded-xl border border-white/60 bg-white/40 px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-white/60 transition shadow-sm"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              {t("common.loading", "Sync API")}
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/60 bg-white/35 p-4 backdrop-blur-sm shadow-sm">
          <div className="flex items-center gap-2">
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={cn(
                  'rounded-xl px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition',
                  filterStatus === status
                    ? 'bg-[#c3a26c] text-white shadow-sm'
                    : 'bg-white/40 text-stone-600 hover:bg-white/70'
                )}
              >
                {status === 'ALL' ? t("common.all", "ALL") : status === 'PENDING' ? t("common.pending", "PENDING") : status === 'APPROVED' ? t("common.completed", "APPROVED") : t("common.urgent", "REJECTED")} ({requests.filter((r) => status === 'ALL' || r.status === status).length})
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("common.search", "Search resident, reason...")}
              className="w-full rounded-xl border border-white/60 bg-white/40 pl-9 pr-4 py-2 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#c3a26c]/30"
            />
          </div>
        </div>

        {/* Requests List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-stone-500 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#c3a26c]" />
            <span>{t("common.loading", "Loading transfer requests...")}</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-500 bg-white/20">
            <ArrowLeftRight className="mx-auto h-8 w-8 text-stone-400 mb-2" />
            <p className="text-sm font-medium">{t("common.systemNormal", "No transfer requests found.")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((req) => {
              const u = userMap.get(req.userId);
              const isPending = req.status === 'PENDING';
              const isApproved = req.status === 'APPROVED';
              const canExecuteOrRetry =
                isApproved &&
                (req.executionStatus === 'WAITING' ||
                  req.executionStatus === 'FAILED' ||
                  !req.executionStatus);
              const preferredRoom = req.toRoomId ? roomMap.get(req.toRoomId)?.name || req.toRoomId : null;

              return (
                <div
                  key={req.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/60 bg-white/40 p-4 backdrop-blur-sm shadow-sm hover:border-[#c3a26c]/60 transition"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#c3a26c]/10 text-[#c3a26c]">
                      <ArrowLeftRight className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-stone-800 text-base">
                          {u?.fullName || `Cư dân không xác định (${req.userId.slice(0, 8)})`}
                        </span>
                        <span
                          className={cn(
                            'px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider',
                            req.status === 'APPROVED' && 'bg-emerald-100 text-emerald-800',
                            req.status === 'REJECTED' && 'bg-rose-100 text-rose-800',
                            req.status === 'PENDING' && 'bg-amber-100 text-amber-800'
                          )}
                        >
                          {req.status === 'APPROVED' ? t("common.completed", "APPROVED") : req.status === 'REJECTED' ? t("common.urgent", "REJECTED") : t("common.pending", "PENDING")}
                        </span>
                        {isApproved && (
                          <span
                            className={cn(
                              'px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide',
                              req.executionStatus === 'MOVED' && 'bg-sky-100 text-sky-800',
                              req.executionStatus === 'FAILED' && 'bg-rose-100 text-rose-800',
                              (!req.executionStatus || req.executionStatus === 'WAITING') && 'bg-amber-100 text-amber-800'
                            )}
                          >
                            {req.executionStatus === 'MOVED'
                              ? 'Đã chuyển phòng'
                              : req.executionStatus === 'FAILED'
                              ? 'Thực thi thất bại (vẫn ở phòng cũ)'
                              : 'Chờ thực thi (vẫn ở phòng cũ)'}
                          </span>
                        )}
                      </div>
                      
                      {/* Preferred Room display */}
                      <div className="flex items-center gap-2 text-xs font-medium text-[#c3a26c]">
                        <Home className="h-3.5 w-3.5" />
                        <span>{t("student.myRoom", "Target Room")}: <strong className="text-stone-900">{preferredRoom ? `${t("student.myRoom", "Room")} ${preferredRoom}` : 'Chưa chọn phòng đích'}</strong></span>
                      </div>

                      <p className="text-xs text-stone-600 max-w-xl">
                        {t("student.reportIssue", "Reason")}: <span className="text-stone-800 font-medium">{req.reason || t("common.operationalUpdates", "No specific reason provided")}</span>
                      </p>

                      {req.executionStatus === 'FAILED' && (req.failureReason || req.failureCode) && (
                        <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50/90 px-2.5 py-1.5 text-xs text-rose-800">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-600" />
                          <span>
                            {getPlacementFailureMessage(req.failureCode, req.failureReason)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {isPending && (
                      <>
                        {/* Auto Assign Button */}
                        <button
                          type="button"
                          onClick={() => setConfirmAutoReq(req)}
                          className="flex items-center gap-1.5 rounded-xl border border-[#c3a26c] bg-[#c3a26c]/15 px-3 py-2 text-xs font-semibold text-[#8b6935] hover:bg-[#c3a26c]/25 transition"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                          {t("platform.allocateRoom", "Auto Assign")}
                        </button>

                        {/* Manual Assign Button */}
                        <button
                          type="button"
                          onClick={() => setManualModalReq(req)}
                          className="flex items-center gap-1.5 rounded-xl bg-[#c3a26c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b08f5a] shadow-sm transition"
                        >
                          <DoorClosed className="h-3.5 w-3.5" />
                          {t("platform.allocateRoom", "Manual Assign")}
                        </button>

                        {/* Reject Button */}
                        <button
                          type="button"
                          onClick={() => setConfirmRejectId(req.id)}
                          className="flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {t("common.cancel", "Reject")}
                        </button>
                      </>
                    )}
                    {canExecuteOrRetry && (
                      <button
                        type="button"
                        onClick={() => {
                          if (req.toRoomId) {
                            setTargetRoomNodeId(req.toRoomId);
                          }
                          setExecuteModalReq(req);
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 shadow-sm transition"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {req.executionStatus === 'FAILED' ? 'Thử lại' : 'Thực thi chuyển phòng'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Assign Room Modal */}
      {manualModalReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="border-b pb-3">
              <h3 className="font-bold text-lg text-stone-800">{t("platform.allocateRoom", "Manual Room Assignment")}</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                {t("platform.allocateRoom", "Select target room for student placement.")}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">{t("platform.allocateRoom", "Target Room")}</label>
                <select
                  value={targetRoomNodeId}
                  onChange={(e) => setTargetRoomNodeId(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 p-2.5 text-sm focus:border-[#c3a26c] focus:outline-none"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {t("student.myRoom", "Room")} {r.name} ({t("platform.availableRooms", "Available beds")}: {(r.maxCapacity || 4) - (r.currentOccupancy || 0)} / {r.maxCapacity || 4})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setManualModalReq(null)}
                className="rounded-xl border px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
              >
                {t("common.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={() => handleApproveAndAssignManual(manualModalReq)}
                disabled={isProcessing}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {t("common.confirm", "Confirm Assignment")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auto Assign Confirm Modal */}
      {confirmAutoReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b pb-3 text-stone-800">
              <Wand2 className="h-6 w-6 text-[#c3a26c]" />
              <div>
                <h3 className="font-bold text-lg">{t("platform.allocateRoom", "Confirm Auto Assignment")}</h3>
                <p className="text-xs text-stone-500">{t("platform.allocateRoom", "Auto-match suitable vacant room")}</p>
              </div>
            </div>

            <p className="text-sm text-stone-600">
              {t("landing.heroSubtitle", "The system will automatically select an available room for placement. Proceed?")}
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setConfirmAutoReq(null)}
                className="rounded-xl border px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
              >
                {t("common.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={() => handleAutoAssign(confirmAutoReq)}
                disabled={isProcessing}
                className="flex items-center gap-1.5 rounded-xl bg-[#c3a26c] px-5 py-2 text-sm font-semibold text-white hover:bg-[#b08f5a] shadow-sm"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                {t("common.confirm", "Confirm Auto Assign")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Execute / Retry Transfer Modal */}
      {executeModalReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="border-b pb-3">
              <h3 className="font-bold text-lg text-stone-800">
                {executeModalReq.executionStatus === 'FAILED'
                  ? 'Thử lại thực thi chuyển phòng'
                  : 'Thực thi chuyển phòng'}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Chọn phòng đích để thực hiện chuyển sinh viên sang phòng mới.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Phòng đích
                </label>
                <select
                  value={targetRoomNodeId}
                  onChange={(e) => setTargetRoomNodeId(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 p-2.5 text-sm focus:border-[#c3a26c] focus:outline-none"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {t("student.myRoom", "Room")} {r.name} ({t("platform.availableRooms", "Available beds")}: {(r.maxCapacity || 4) - (r.currentOccupancy || 0)} / {r.maxCapacity || 4})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setExecuteModalReq(null)}
                className="rounded-xl border px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
              >
                {t("common.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={() => handleExecuteTransfer(executeModalReq, targetRoomNodeId)}
                disabled={isProcessing}
                className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 shadow-sm"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                {executeModalReq.executionStatus === 'FAILED' ? 'Thử lại' : 'Thực thi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reject Modal */}
      {confirmRejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b pb-3 text-rose-600">
              <AlertCircle className="h-6 w-6" />
              <div>
                <h3 className="font-bold text-lg text-stone-800">{t("common.cancel", "Reject Room Transfer")}</h3>
                <p className="text-xs text-stone-500">{t("common.urgent", "Confirm request rejection")}</p>
              </div>
            </div>

            <p className="text-sm text-stone-600">
              {t("auth.registerSubtitle", "Are you sure you want to reject this room transfer application?")}
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setConfirmRejectId(null)}
                className="rounded-xl border px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
              >
                {t("common.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={() => handleReject(confirmRejectId)}
                disabled={isProcessing}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 shadow-sm"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                {t("common.confirm", "Confirm Rejection")}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
