// app/(platform)/operations/rooms/_components/RoomDetailView.tsx
'use client';

import { motion } from 'framer-motion';
import { ChevronLeft, Edit, Archive, UserPlus, User, GraduationCap, Calendar, ArrowRightLeft, UserMinus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';
import { Room, Block, Floor, roomTypes, amenitiesList, Student } from './types';

interface RoomDetailViewProps {
  room: Room;
  block: Block;
  floor: Floor;
  onBack: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onAssign: () => void;
  onTransfer: (student: Student) => void;
  onMoveOut: (student: Student) => void;
}

export function RoomDetailView({ 
  room, 
  block, 
  floor, 
  onBack, 
  onEdit, 
  onArchive, 
  onAssign, 
  onTransfer, 
  onMoveOut 
}: RoomDetailViewProps) {
  const { t, language } = useLanguage();
  const roomTypeInfo = roomTypes[room.type];
  const RoomIcon = roomTypeInfo.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="space-y-5"
    >
      <div className="rounded-2xl border border-white/55 bg-white/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.68)] backdrop-blur-xl overflow-hidden">
        {/* Header */}
        <div className="border-b border-white/30 px-6 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className={cn("rounded-xl p-2", roomTypeInfo.bgColor)}>
                <RoomIcon className={cn("h-5 w-5", roomTypeInfo.color)} />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500">
                  {block.name} • {t('opsRooms.floorPrefix', 'Floor')} {floor.level}
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <h2 className="text-3xl font-semibold tracking-tight text-stone-950">
                    {/^(?:room|phòng)\s+/i.test(room.number)
                      ? room.number
                      : `${t('opsRooms.roomPrefix', 'Room')} ${room.number}`}
                  </h2>
                  <span className={cn("rounded-full px-3 py-1 text-xs font-medium", roomTypeInfo.bgColor, roomTypeInfo.color)}>
                    {roomTypeInfo.displayName}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={onEdit}
                className="rounded-xl border border-white/55 bg-white/40 px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-white/60 flex items-center gap-2"
              >
                <Edit className="h-4 w-4" />
                {t('opsRooms.editBtn', 'Edit')}
              </button>
              <button
                onClick={onArchive}
                className="rounded-xl border border-white/55 bg-white/40 px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-white/60 flex items-center gap-2"
              >
                <Archive className="h-4 w-4" />
                {room.status === 'active' ? t('opsRooms.archiveBtn', 'Archive') : t('opsRooms.restoreBtn', 'Restore')}
              </button>
              <button
                onClick={onAssign}
                className="rounded-xl bg-[#c3a26c] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#b08f5a] flex items-center gap-2"
              >
                <UserPlus className="h-4 w-4" />
                {t('opsRooms.assignStudentBtn', 'Assign Student')}
              </button>
            </div>
          </div>
        </div>
        
        {/* Content */}
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/50 p-3">
                  <p className="text-xs text-stone-500">{t('opsRooms.capacityLabel', 'Capacity')}</p>
                  <p className="text-lg font-semibold text-stone-950">{room.capacity} {t('opsRooms.studentsUnit', 'students')}</p>
                </div>
                <div className="rounded-xl bg-white/50 p-3">
                  <p className="text-xs text-stone-500">{t('opsRooms.monthlyFeeLabel', 'Monthly Fee')}</p>
                  <p className="text-lg font-semibold text-stone-950">{room.monthlyFee.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')} VND</p>
                </div>
                <div className="rounded-xl bg-white/50 p-3">
                  <p className="text-xs text-stone-500">{t('opsRooms.floorAreaLabel', 'Floor Area')}</p>
                  <p className="text-lg font-semibold text-stone-950">{room.floorArea} m²</p>
                </div>
                <div className="rounded-xl bg-white/50 p-3">
                  <p className="text-xs text-stone-500">{t('opsRooms.statusLabel', 'Status')}</p>
                  <span className={cn(
                    "mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                    room.status === 'active' ? "bg-emerald-100 text-emerald-700" : 
                    room.status === 'maintenance' ? "bg-amber-100 text-amber-700" : "bg-stone-100 text-stone-500"
                  )}>
                    {room.status === 'active'
                      ? t('opsRooms.statusActive', 'Active')
                      : room.status === 'maintenance'
                      ? t('opsRooms.statusMaintenance', 'Maintenance')
                      : t('opsRooms.statusArchived', 'Archived')}
                  </span>
                </div>
              </div>
              
              {/* Amenities */}
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500 mb-2">{t('opsRooms.amenitiesTitle', 'Amenities')}</p>
                <div className="flex flex-wrap gap-2">
                  {room.amenities.map((amenityId: string) => {
                    const amenity = amenitiesList.find(a => a.id === amenityId);
                    const AmenityIcon = amenity?.icon;
                    return (
                      <span key={amenityId} className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1.5 text-xs text-stone-700">
                        {AmenityIcon && <AmenityIcon className="h-3.5 w-3.5" />}
                        {amenity?.label}
                      </span>
                    );
                  })}
                </div>
              </div>
              
              {/* Description */}
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500 mb-2">{t('opsRooms.descriptionTitle', 'Description')}</p>
                <p className="text-sm text-stone-600 leading-relaxed">{room.description || t('opsRooms.noDescription', 'No description provided')}</p>
              </div>
            </div>
            
            {/* Right Column - Current Residents */}
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500 mb-3">{t('opsRooms.currentResidentsTitle', 'Current Residents')}</p>
              <div className="rounded-xl border border-white/50 bg-white/40 p-4 min-h-[200px]">
                {room.students.length > 0 ? (
                  <div className="space-y-3">
                    {room.students.map((student: Student) => (
                      <div key={student.id} className="rounded-xl border border-white/50 bg-white/50 p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c3a26c]/20">
                              <User className="h-5 w-5 text-[#c3a26c]" />
                            </div>
                            <div>
                              <p className="font-semibold text-stone-950">{student.name}</p>
                              <p className="text-xs text-stone-500">{student.studentId}</p>
                              <div className="flex items-center gap-2 mt-1 text-xs text-stone-500">
                                <GraduationCap className="h-3 w-3" />
                                {student.major} • {student.year}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => onTransfer(student)}
                              className="rounded-lg px-2 py-1 text-xs font-medium text-[#c3a26c] hover:bg-white/50 transition flex items-center gap-1"
                            >
                              <ArrowRightLeft className="h-3 w-3" />
                              {t('opsRooms.transferBtn', 'Transfer')}
                            </button>
                            <button
                              onClick={() => onMoveOut(student)}
                              className="rounded-lg px-2 py-1 text-xs font-medium text-red-500 hover:bg-white/50 transition flex items-center gap-1"
                            >
                              <UserMinus className="h-3 w-3" />
                              {t('opsRooms.moveOutBtn', 'Move Out')}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <User className="h-10 w-10 text-stone-300 mb-2" />
                    <p className="text-sm text-stone-500">{t('opsRooms.noResidentsAssigned', 'No residents assigned')}</p>
                    <button
                      onClick={onAssign}
                      className="mt-3 rounded-lg bg-[#c3a26c] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#b08f5a]"
                    >
                      {t('opsRooms.assignStudentPlusBtn', '+ Assign Student')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex justify-start pt-2">
        <button
          onClick={onBack}
          className="flex items-center gap-2 rounded-full border border-white/55 bg-white/32 px-5 py-2.5 text-sm text-stone-600 transition hover:bg-white/45"
        >
          <ChevronLeft className="h-4 w-4" />
          {t('opsRooms.backToRooms', 'Back to Rooms')}
        </button>
      </div>
    </motion.div>
  );
}