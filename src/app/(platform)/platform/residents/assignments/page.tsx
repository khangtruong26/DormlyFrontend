// app/(platform)/residents/assignments/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

import { AssignmentTabs } from './_components/assignment-tabs';
import { StudentAssignmentCard } from './_components/student-assignment-card';
import { AutoAssignModal } from './_components/auto-assign-modal';
import { ManualAssignModal } from './_components/manual-assign-modal';
import { StudentAssignment, AvailableRoom, AssignmentTabType } from './_components/types';
import { roomAssignmentService } from '@/services/roomAssignmentService';
import { buildingService } from '@/services/buildingService';
import { studentProfileService } from '@/services/studentProfileService';
import { residentService } from '@/services/residentService';
import { userService } from '@/services/userService';
import { userDocumentService } from '@/services/userDocumentService';
import { getSessionRoleFlags } from '@/lib/roleUtils';
import { extractPlacementError } from '@/lib/placementErrors';
import type { ResidentResponseDto, BuildingNodeResponseDto, StudentProfileResponseDto, UserResponseDto } from '@/types/models';
import { toast } from 'sonner';
import { useLanguage } from '@/i18n/LanguageContext';

export default function AssignmentsPage() {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<AssignmentTabType>('pending');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [showAutoAssignModal, setShowAutoAssignModal] = useState(false);
  const [showManualAssignModal, setShowManualAssignModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentAssignment | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [pendingList, setPendingList] = useState<StudentAssignment[]>([]);
  const [assignedList, setAssignedList] = useState<StudentAssignment[]>([]);
  const [rejectedList, setRejectedList] = useState<StudentAssignment[]>([]);
  const [availableRoomsList, setAvailableRoomsList] = useState<AvailableRoom[]>([]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const { isAdmin: hasAdminRole } = getSessionRoleFlags();
      const [assignmentsRes, profilesRes, usersRes, fullUsersRes, nodesRes, groupedDocsRes] = await Promise.allSettled([
        roomAssignmentService.list(),
        studentProfileService.listAllProfiles(),
        residentService.list(),
        hasAdminRole ? userService.list() : Promise.resolve([] as UserResponseDto[]),
        buildingService.listNodes(),
        userDocumentService.listGroupedByUserId(),
      ]);

      const users: ResidentResponseDto[] = usersRes.status === 'fulfilled' && usersRes.value ? usersRes.value : [];
      const fullUsers: UserResponseDto[] = fullUsersRes.status === 'fulfilled' && fullUsersRes.value ? fullUsersRes.value : [];
      const profiles: StudentProfileResponseDto[] = profilesRes.status === 'fulfilled' && profilesRes.value ? profilesRes.value : [];
      const assignments = assignmentsRes.status === 'fulfilled' && assignmentsRes.value ? assignmentsRes.value : [];
      const nodes: BuildingNodeResponseDto[] = nodesRes.status === 'fulfilled' && nodesRes.value ? nodesRes.value : [];
      const groupedDocs = groupedDocsRes.status === 'fulfilled' && groupedDocsRes.value ? groupedDocsRes.value : {};

      const fullUserMap = new Map<string, UserResponseDto>();
      fullUsers.forEach((fu) => fullUserMap.set(fu.id, fu));

      const nodeMap = new Map<string, BuildingNodeResponseDto>();
      nodes.forEach((n) => nodeMap.set(n.id, n));

      const rooms: AvailableRoom[] = [];
      nodes.forEach((node) => {
        if (node.parentId && nodeMap.has(node.parentId)) {
          const floorNode = nodeMap.get(node.parentId);
          if (floorNode && floorNode.parentId && nodeMap.has(floorNode.parentId)) {
            const blockNode = nodeMap.get(floorNode.parentId);
            const cap = node.maxCapacity || 4;
            const occ = node.currentOccupancy || 0;
            const floorNum = parseInt(floorNode.name.replace(/\D/g, '')) || 1;

            rooms.push({
              id: node.id,
              block: blockNode?.name || 'Building',
              blockId: blockNode?.id || 'b-1',
              floor: floorNum,
              roomNumber: node.name,
              capacity: cap,
              currentOccupants: occ,
              availableSlots: Math.max(0, cap - occ),
              genderPolicy: node.genderPolicy || floorNode?.genderPolicy || blockNode?.genderPolicy,
              status: node.status,
            });
          }
        }
      });

      if (rooms.length === 0 && nodes.length > 0) {
        nodes.forEach((node, idx) => {
          const cap = node.maxCapacity || 4;
          const occ = node.currentOccupancy || 0;
          rooms.push({
            id: node.id,
            block: node.genderPolicy === 'FEMALE' ? 'Building B (Female)' : 'Building A (Male)',
            blockId: node.parentId || `block-${(idx % 3) + 1}`,
            floor: Math.floor(idx / 10) + 1,
            roomNumber: node.name,
            capacity: cap,
            currentOccupants: occ,
            availableSlots: Math.max(0, cap - occ),
            genderPolicy: node.genderPolicy,
            status: node.status,
          });
        });
      }
      setAvailableRoomsList(rooms);

      const assignmentMap = new Map<string, any>();
      assignments.forEach((asg) => {
        assignmentMap.set(asg.userId, asg);
      });

      const userMap = new Map<string, ResidentResponseDto>();
      users.forEach((u) => userMap.set(u.id, u));

      const loadedAssigned: StudentAssignment[] = [];
      const loadedPending: StudentAssignment[] = [];
      const loadedRejected: StudentAssignment[] = [];

      assignments.forEach((asg, idx) => {
        const u = userMap.get(asg.userId);
        const fullU = fullUserMap.get(asg.userId);
        const roomObj = rooms.find((r) => r.id === asg.roomNodeId);
        const prof = profiles.find((p) => (p as { userId?: string }).userId === asg.userId || p.id === asg.userId || (u?.studentCode && p.studentCode === u.studentCode));

        loadedAssigned.push({
          id: asg.userId,
          name: u?.fullName || fullU?.fullName || prof?.friendName || `${t("platformResidents.unknownResident", "Unknown Resident")} (${asg.userId.slice(0, 8)})`,
          studentId: prof?.studentCode || u?.studentCode || (u ? `SV202${idx + 1}00${idx + 1}` : 'UNKNOWN'),
          email: u?.email || fullU?.email || 'unknown@dormly.edu',
          phone: u?.phoneNumber || fullU?.phoneNumber || '0901234567',
          dateOfBirth: u?.dateOfBirth || fullU?.dateOfBirth || '2003-05-15',
          gender: fullU?.gender,
          startYear: prof?.startYear?.toString() || '2022',
          endYear: prof?.endYear?.toString() || '2026',
          major: prof?.major || 'Information Technology',
          year: prof?.startYear ? `${new Date().getFullYear() - prof.startYear + 1}th Year` : '2nd Year',
          faculty: 'Faculty of Engineering',
          sleepTime: prof?.sleepTime || '23:00',
          wakeUpTime: prof?.wakeUpTime || '06:30',
          quietPreference: (prof?.quietPreference || 3) > 3 ? 'High' : 'Moderate',
          socialPreference: (prof?.socialPreference || 3) > 3 ? 'Social' : 'Quiet',
          studyHabit: 'Self Study',
          routineStrictness: 'Strict',
          adaptability: 'High',
          preference: prof?.roommatePreference === 'friend' ? 'friend' : 'system',
          friendName: prof?.friendName,
          friendId: prof?.friendStudentId,
          friendBlock: prof?.friendBlock,
          friendFloor: prof?.friendFloor,
          friendRoom: prof?.friendRoom,
          documents: { citizenId: true, studentCard: true },
          status: 'assigned',
          assignedRoom: roomObj?.roomNumber || asg.roomNodeId,
          assignedBlock: roomObj?.block || 'Building A',
          assignedFloor: roomObj?.floor || 1,
          createdAt: asg.startDate || asg.createdAt || new Date().toISOString(),
        });
      });

      users.forEach((u, idx) => {
        if (!assignmentMap.has(u.id)) {
          const fullU = fullUserMap.get(u.id);
          const prof = profiles.find(
            (p) =>
              (p as { userId?: string }).userId === u.id ||
              p.id === u.id ||
              (u.studentCode && p.studentCode === u.studentCode) ||
              (u.email && p.studentCode?.toLowerCase().includes(u.email.split('@')[0].toLowerCase()))
          );
          const userDocs = groupedDocs[u.id] || [];
          
          const isCitizenIdApproved = userDocs.some(d => d.documentType === 'CCCD_FRONT' && d.status === 'APPROVED');
          const isStudentCardApproved = userDocs.some(d => d.documentType === 'STUDENT_CARD' && d.status === 'APPROVED');
          const rejectedDoc = userDocs.find(d => d.status === 'REJECTED');

          const studentObj: StudentAssignment = {
            id: u.id,
            name: u.fullName || fullU?.fullName || `${t("platformResidents.studentApplicant", "Student Applicant")} ${idx + 1}`,
            studentId: prof?.studentCode || u.studentCode || `SV202${idx + 1}00${idx + 1}`,
            email: u.email,
            phone: u.phoneNumber || fullU?.phoneNumber || '0912345678',
            dateOfBirth: u.dateOfBirth || fullU?.dateOfBirth || '2003-02-14',
            gender: fullU?.gender,
            startYear: prof?.startYear?.toString() || '2023',
            endYear: prof?.endYear?.toString() || '2027',
            major: prof?.major || 'Information Technology',
            year: prof?.startYear ? `${new Date().getFullYear() - prof.startYear + 1}th Year` : '1st Year',
            faculty: 'Engineering & Technology',
            sleepTime: prof?.sleepTime || '23:00',
            wakeUpTime: prof?.wakeUpTime || '06:30',
            quietPreference: (prof?.quietPreference || 3) > 3 ? 'High' : 'Moderate',
            socialPreference: (prof?.socialPreference || 3) > 3 ? 'Social' : 'Moderate',
            studyHabit: 'Group Study',
            routineStrictness: 'Moderate',
            adaptability: 'High',
            preference: prof?.roommatePreference === 'friend' ? 'friend' : 'system',
            friendName: prof?.friendName,
            friendId: prof?.friendStudentId,
            friendBlock: prof?.friendBlock,
            friendFloor: prof?.friendFloor,
            friendRoom: prof?.friendRoom,
            documents: { citizenId: isCitizenIdApproved, studentCard: isStudentCardApproved },
            status: rejectedDoc ? 'rejected' : 'pending',
            rejectionReason: rejectedDoc?.rejectReason,
            createdAt: u.createdAt || new Date().toISOString(),
          };

          if (rejectedDoc) {
            loadedRejected.push(studentObj);
          } else {
            loadedPending.push(studentObj);
          }
        }
      });

      // Only include profiles that resolve to a real userId in users/fullUsers to avoid 404 User not found
      profiles.forEach((p, idx) => {
        const resolvedUserId = (p as { userId?: string }).userId || (userMap.has(p.id) || fullUserMap.has(p.id) ? p.id : undefined);
        if (!resolvedUserId) return;
        const u = userMap.get(resolvedUserId);
        const fullU = fullUserMap.get(resolvedUserId);
        if (!u && !fullU) return;

        const alreadyIncluded = loadedPending.some((s) => s.id === resolvedUserId || (p.studentCode && s.studentId === p.studentCode)) ||
                               loadedAssigned.some((s) => s.id === resolvedUserId || (p.studentCode && s.studentId === p.studentCode)) ||
                               loadedRejected.some((s) => s.id === resolvedUserId || (p.studentCode && s.studentId === p.studentCode));
        if (!alreadyIncluded) {
          const userDocs = groupedDocs[resolvedUserId] || [];
          
          const isCitizenIdApproved = userDocs.some(d => d.documentType === 'CCCD_FRONT' && d.status === 'APPROVED');
          const isStudentCardApproved = userDocs.some(d => d.documentType === 'STUDENT_CARD' && d.status === 'APPROVED');
          const rejectedDoc = userDocs.find(d => d.status === 'REJECTED');

          const studentObj: StudentAssignment = {
            id: resolvedUserId,
            name: u?.fullName || fullU?.fullName || p.friendName || `Student Candidate ${idx + 1}`,
            studentId: p.studentCode || u?.studentCode || `SV20240${idx + 1}`,
            email: u?.email || fullU?.email || `candidate${idx + 1}@dormly.edu`,
            phone: u?.phoneNumber || fullU?.phoneNumber || '0934567890',
            dateOfBirth: u?.dateOfBirth || fullU?.dateOfBirth || '2003-07-22',
            gender: fullU?.gender,
            startYear: p.startYear?.toString() || '2023',
            endYear: p.endYear?.toString() || '2027',
            major: p.major || 'Accounting',
            year: p.startYear ? `${new Date().getFullYear() - p.startYear + 1}th Year` : '1st Year',
            faculty: 'Business Administration',
            sleepTime: p.sleepTime || '22:30',
            wakeUpTime: p.wakeUpTime || '06:00',
            quietPreference: (p.quietPreference || 4) > 3 ? 'High' : 'Moderate',
            socialPreference: 'Quiet',
            studyHabit: 'Self Study',
            routineStrictness: 'Strict',
            adaptability: 'High',
            preference: p.roommatePreference === 'friend' ? 'friend' : 'system',
            friendName: p.friendName,
            friendId: p.friendStudentId,
            friendBlock: p.friendBlock,
            friendFloor: p.friendFloor,
            friendRoom: p.friendRoom,
            documents: { citizenId: isCitizenIdApproved, studentCard: isStudentCardApproved },
            status: rejectedDoc ? 'rejected' : 'pending',
            rejectionReason: rejectedDoc?.rejectReason,
            createdAt: p.createdAt || new Date().toISOString(),
          };

          if (rejectedDoc) {
            loadedRejected.push(studentObj);
          } else {
            loadedPending.push(studentObj);
          }
        }
      });

      setAssignedList(loadedAssigned);
      setPendingList(loadedPending);
      setRejectedList(loadedRejected);
    } catch (err) {
      console.error('Error fetching assignments data from API:', err);
      toast.error(t("platformResidents.syncAssignmentsFailed", "Failed to sync room assignments data"));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getFilteredStudents = (): StudentAssignment[] => {
    if (activeTab === 'rejected') {
      return rejectedList;
    }
    if (activeTab === 'all') {
      return [...pendingList, ...assignedList, ...rejectedList];
    }
    return pendingList;
  };

  const filteredStudents = getFilteredStudents();

  const counts = {
    pending: pendingList.length,
    rejected: rejectedList.length,
    all: pendingList.length + assignedList.length + rejectedList.length,
  };

  const handleAutoAssign = async (studentId: string) => {
    const student = pendingList.find((s) => s.id === studentId);
    if (!student) return;

    setIsProcessing(true);
    try {
      await roomAssignmentService.assignAuto({
        userId: studentId,
        startDate: new Date().toISOString(),
      });
      toast.success(`${t("platformResidents.autoAssignSuccess", "Auto assignment successful for")} ${student.name}`);
      await loadData();
      setExpandedId(null);
    } catch (e: unknown) {
      console.error('Auto assign error:', e);
      toast.error(extractPlacementError(e, t("platformResidents.autoAssignError", "Auto assignment error"), language).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManualAssign = (student: StudentAssignment) => {
    setSelectedStudent(student);
    setShowManualAssignModal(true);
  };

  const handleConfirmManualAssign = async (studentId: string, roomId: string) => {
    const student = pendingList.find((s) => s.id === studentId);
    if (!student) return;

    setIsProcessing(true);
    try {
      await roomAssignmentService.assignManual({
        userId: studentId,
        roomNodeId: roomId,
        startDate: new Date().toISOString(),
      });

      toast.success(`${t("platformResidents.manualAssignSuccess", "Manual assignment successful for")} ${student.name}`);
      await loadData();
      setShowManualAssignModal(false);
      setSelectedStudent(null);
      setExpandedId(null);
    } catch (e: unknown) {
      console.error('Manual assign error:', e);
      toast.error(extractPlacementError(e, t("platformResidents.manualAssignError", "Manual assignment error"), language).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (studentId: string, reason: string) => {
    setIsProcessing(true);
    try {
      const docs = await userDocumentService.getDocumentsByUserId(studentId);
      if (docs.length > 0) {
        await Promise.all(
          docs.map((doc) =>
            userDocumentService.setDocumentStatus(doc.id, {
              status: 'REJECTED' as any,
              rejectReason: reason || 'Rejected placement by Admin',
            })
          )
        );
      }
      toast.success(t("platformResidents.assignmentRejectedSuccess", "Assignment rejected successfully"));
      await loadData();
      setExpandedId(null);
    } catch (e: any) {
      console.error('Reject assignment error:', e);
      toast.error(t("platformResidents.docRejectFailed", "Rejection failed"));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmAutoAssignAll = async (students: StudentAssignment[]) => {
    setIsProcessing(true);
    let successCount = 0;
    const failReasons: string[] = [];

    for (const student of students) {
      try {
        await roomAssignmentService.assignAuto({
          userId: student.id,
          startDate: new Date().toISOString(),
        });
        successCount++;
      } catch (e: unknown) {
        console.error(`Auto assign failed for ${student.name}:`, e);
        const parsed = extractPlacementError(e, t("platformResidents.autoAssignBatchError", "Auto assign error"), language);
        failReasons.push(`${student.name}: ${parsed.message}`);
      }
    }

    if (successCount > 0) {
      toast.success(`${t("platformResidents.autoAssignedCountSuccess", "Auto assigned candidates successfully")} (${successCount})`);
    }
    if (failReasons.length > 0) {
      const preview = failReasons.slice(0, 2).join(' | ');
      const suffix = failReasons.length > 2 ? ` (+${failReasons.length - 2} ${t("platformResidents.moreSuffix", "more")})` : '';
      toast.error(`${t("platformResidents.autoAssignBatchFailed", "Auto assignment failed")} (${failReasons.length}): ${preview}${suffix}`);
    }

    await loadData();
    setIsProcessing(false);
    setShowAutoAssignModal(false);
    setExpandedId(null);
  };

  const totalPending = pendingList.length;
  const showActions = activeTab === 'pending';

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="relative min-h-[calc(100dvh-8rem)] overflow-hidden rounded-[2rem] border border-white/55 bg-[#ebe4d8] text-[#26231f] shadow-[0_30px_80px_-55px_rgba(38,35,31,0.72)]"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(255,255,255,0.9),transparent_28%),radial-gradient(circle_at_58%_42%,rgba(194,160,107,0.3),transparent_24%),radial-gradient(circle_at_88%_18%,rgba(87,75,59,0.2),transparent_26%),linear-gradient(135deg,rgba(255,255,255,0.54),rgba(150,137,116,0.24))]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,rgba(67,59,49,0.24),rgba(232,224,211,0.04),transparent)]" />

        <div className="relative p-4 sm:p-6 2xl:p-7">
          {/* Header */}
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/34 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-stone-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-xl">
                <Sparkles className="h-3.5 w-3.5" />
                {t("platformResidents.roomAssignmentBadge", "Room Assignment")}
              </div>
              <h1 className="text-3xl font-semibold leading-[1.02] tracking-tight text-[#28241f] md:text-5xl">
                {t("platformResidents.assignRoomsTitle", "Assign Rooms")}
              </h1>
              <p className="mt-2 text-sm text-stone-600">
                {t("platformResidents.assignRoomsDesc", "Match student room placements automatically using roommate compatibility or assign manually.")}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadData}
                className="flex items-center gap-1.5 rounded-xl border border-white/60 bg-white/40 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-white/60 transition shadow-sm"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
                {t("platformResidents.syncData", "Sync Data")}
              </button>
              <span className="text-sm font-medium text-stone-600 bg-white/40 px-3 py-1.5 rounded-xl border border-white/50">
                {totalPending} {t("platformResidents.candidatesPending", "candidates pending")}
              </span>
            </div>
          </div>

          {/* Tabs */}
          <AssignmentTabs activeTab={activeTab} onTabChange={setActiveTab} counts={counts} />

          {/* Student List */}
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-[#c3a26c]" />
              <span>{t("platformResidents.loadingAssignments", "Loading room assignment info...")}</span>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4 }}
                className="space-y-3"
              >
                {filteredStudents.length > 0 ? (
                  filteredStudents.map((student) => (
                    <StudentAssignmentCard
                      key={student.id}
                      student={student}
                      isExpanded={expandedId === student.id}
                      onToggle={() => setExpandedId(expandedId === student.id ? null : student.id)}
                      onAutoAssign={handleAutoAssign}
                      onManualAssign={handleManualAssign}
                      onReject={handleReject}
                      isAssigned={student.status === 'assigned'}
                      showActions={showActions}
                    />
                  ))
                ) : (
                  <div className="rounded-[1.5rem] border border-white/55 bg-white/32 px-5 py-16 text-center">
                    <div className="mb-4 flex justify-center">
                      <Sparkles className="h-10 w-10 text-stone-400" />
                    </div>
                    <p className="text-sm font-medium text-stone-600">
                      {t("platformResidents.noCandidatesFound", "No student candidates found in this list.")}
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </motion.div>

      {/* Auto Assign Dialog */}
      <AutoAssignModal
        isOpen={showAutoAssignModal}
        onClose={() => setShowAutoAssignModal(false)}
        students={pendingList}
        rooms={availableRoomsList}
        onConfirm={handleConfirmAutoAssignAll}
        isProcessing={isProcessing}
      />

      {/* Manual Assign Dialog */}
      <ManualAssignModal
        isOpen={showManualAssignModal}
        onClose={() => {
          setShowManualAssignModal(false);
          setSelectedStudent(null);
        }}
        student={selectedStudent}
        rooms={availableRoomsList}
        onConfirm={handleConfirmManualAssign}
      />
    </>
  );
}