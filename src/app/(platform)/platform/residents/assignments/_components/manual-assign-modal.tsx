// app/(platform)/residents/assignments/_components/manual-assign-modal.tsx
'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { X, Building2, Search, Check, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StudentAssignment, AvailableRoom } from './types';
import { useLanguage } from '@/i18n/LanguageContext';

interface ManualAssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentAssignment | null;
  rooms: AvailableRoom[];
  onConfirm: (studentId: string, roomId: string) => void;
}

// building_nodes.status values that allow assignment (DB seed uses ENABLE).
const BOOKABLE_STATUSES = new Set(['ENABLE', 'ENABLED', 'ACTIVE', 'AVAILABLE', 'OPEN']);

function normalizeGender(val?: string | null): 'MALE' | 'FEMALE' | 'COED' | null {
  if (!val) return null;
  const upper = val.trim().toUpperCase();
  if (upper === 'MALE' || upper === 'M' || upper === 'NAM') return 'MALE';
  if (upper === 'FEMALE' || upper === 'F' || upper === 'NU' || upper === 'NỮ') return 'FEMALE';
  if (upper === 'COED' || upper === 'ALL' || upper === 'MIXED' || upper === 'ANY') return 'COED';
  return null;
}

export function ManualAssignModal({
  isOpen,
  onClose,
  student,
  rooms,
  onConfirm,
}: ManualAssignModalProps) {
  const { t, language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRoomId(null);
    setSearchQuery('');
  }, [student?.id, isOpen]);

  const studentGender = normalizeGender(student?.gender);

  const getRoomEligibility = (room: AvailableRoom): { eligible: boolean; reason: string | null } => {
    const statusUpper = room.status?.trim().toUpperCase();
    if (statusUpper && !BOOKABLE_STATUSES.has(statusUpper)) {
      return {
        eligible: false,
        reason:
          statusUpper === 'MAINTENANCE'
            ? language === 'vi'
              ? 'Đang bảo trì'
              : 'Under maintenance'
            : language === 'vi'
              ? 'Phòng ngừng hoạt động'
              : 'Room inactive',
      };
    }

    if (room.availableSlots <= 0) {
      return {
        eligible: false,
        reason: language === 'vi' ? 'Đã hết chỗ' : 'Room full',
      };
    }

    const roomPolicy = normalizeGender(room.genderPolicy);
    if (roomPolicy && roomPolicy !== 'COED') {
      if (studentGender && studentGender !== 'COED' && studentGender !== roomPolicy) {
        return {
          eligible: false,
          reason:
            roomPolicy === 'MALE'
              ? language === 'vi'
                ? 'Sai giới tính (Chỉ Nam)'
                : 'Wrong gender (Male only)'
              : language === 'vi'
                ? 'Sai giới tính (Chỉ Nữ)'
                : 'Wrong gender (Female only)',
        };
      }
    }

    return { eligible: true, reason: null };
  };

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms
      .filter(
        (room) =>
          room.roomNumber.toLowerCase().includes(q) ||
          room.block.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aElig = getRoomEligibility(a).eligible ? 0 : 1;
        const bElig = getRoomEligibility(b).eligible ? 0 : 1;
        return aElig - bElig;
      });
  }, [rooms, searchQuery, studentGender, language]);

  if (!isOpen || !student) return null;

  const renderGenderBadge = (gender?: string | null) => {
    const g = normalizeGender(gender);
    if (g === 'MALE') {
      return (
        <span className="inline-flex items-center whitespace-nowrap rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 border border-sky-200">
          {language === 'vi' ? 'Nam' : 'Male'}
        </span>
      );
    }
    if (g === 'FEMALE') {
      return (
        <span className="inline-flex items-center whitespace-nowrap rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800 border border-rose-200">
          {language === 'vi' ? 'Nữ' : 'Female'}
        </span>
      );
    }
    if (g === 'COED') {
      return (
        <span className="inline-flex items-center whitespace-nowrap rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700 border border-stone-200">
          {language === 'vi' ? 'Hỗn hợp' : 'Co-ed'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
        {language === 'vi' ? 'Chưa rõ giới tính' : 'Gender unspecified'}
      </span>
    );
  };

  const formatBlockName = (block: string) => {
    if (/^(block|building|tòa|khu)\b/i.test(block.trim())) {
      return block;
    }
    return `${t('platformResidents.blockLabel', 'Block')} ${block}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ scale: 0.95, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 20, opacity: 0 }}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/60 bg-[#f3eee6] shadow-2xl"
      >
        <div className="shrink-0 bg-gradient-to-r from-[#c3a26c]/20 to-[#c3a26c]/5 px-6 py-5 border-b border-white/40">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Building2 className="h-6 w-6 shrink-0 text-[#c3a26c]" />
              <h2 className="text-xl font-semibold text-stone-950">
                {t('platformResidents.manualAssignTitle', 'Manual Assign')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 hover:bg-white/50 transition"
            >
              <X className="h-5 w-5 text-stone-500" />
            </button>
          </div>
          <p className="mt-1 text-sm text-stone-500">
            {t('platformResidents.assignStudentPrefix', 'Assign')} <strong>{student.name}</strong>{' '}
            {t('platformResidents.assignStudentSuffix', 'to a room')}
          </p>
        </div>

        <div className="shrink-0 px-6 pt-4">
          <div className="rounded-xl bg-white/50 border border-white/60 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-amber-500/80 text-white flex items-center justify-center font-semibold">
                {student.name
                  .split(' ')
                  .filter(Boolean)
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-stone-900">{student.name}</p>
                <p className="truncate text-xs text-stone-500">
                  {student.studentId} • {student.major}
                </p>
              </div>
            </div>
            {renderGenderBadge(student.gender)}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('platformResidents.searchRoomsPlaceholder', 'Search rooms...')}
              className="w-full rounded-full border border-white/55 bg-white/50 pl-10 pr-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#c3a26c]/30"
            />
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {filteredRooms.length > 0 ? (
              filteredRooms.map((room) => {
                const { eligible, reason } = getRoomEligibility(room);
                const isSelected = selectedRoomId === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    disabled={!eligible}
                    onClick={() => {
                      if (eligible) setSelectedRoomId(room.id);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition border',
                      !eligible
                        ? 'cursor-not-allowed bg-stone-200/50 border-stone-200/60 opacity-65'
                        : isSelected
                          ? 'bg-[#c3a26c]/15 border-[#c3a26c]/50 shadow-sm'
                          : 'bg-white/40 hover:bg-white/65 border-transparent'
                    )}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-stone-900">{room.roomNumber}</p>
                        {room.genderPolicy && renderGenderBadge(room.genderPolicy)}
                      </div>
                      <p className="text-xs text-stone-500">
                        {formatBlockName(room.block)} • {t('platformResidents.floorLabel', 'Floor')} {room.floor}
                      </p>
                      <p className="text-xs text-stone-500">
                        {room.availableSlots}{' '}
                        {room.availableSlots > 1
                          ? t('platformResidents.slotsAvailable', 'slots available')
                          : t('platformResidents.slotAvailable', 'slot available')}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {!eligible && reason && (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-rose-100/90 px-2.5 py-1 text-[11px] font-semibold text-rose-700 border border-rose-200">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          {reason}
                        </span>
                      )}
                      {eligible && isSelected && <Check className="h-5 w-5 text-[#c3a26c]" />}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="text-center py-8 text-stone-500 text-sm">
                {t('platformResidents.noRoomsFound', 'No rooms found')}
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-white/40 p-4 bg-white/25 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-300 bg-white/60 px-6 py-2.5 text-sm font-medium text-stone-700 hover:bg-white transition"
          >
            {t('common.cancel', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              if (selectedRoomId && student) {
                onConfirm(student.id, selectedRoomId);
              }
            }}
            disabled={!selectedRoomId}
            className={cn(
              'rounded-xl px-6 py-2.5 text-sm font-medium text-white transition',
              selectedRoomId ? 'bg-[#c3a26c] hover:bg-[#b08f5a]' : 'bg-stone-400 cursor-not-allowed'
            )}
          >
            {t('platformResidents.assignToRoom', 'Assign to Room')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
