"use client";
import { useState, useEffect } from "react";
import {
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  DoorOpen,
  Layers3,
  Users,
  Loader2,
  AlertCircle,
  FileText,
  ArrowRightLeft,
} from "lucide-react";
import { ResidenceTabs } from "../_components/residence-tabs";
import { useCurrentRoom } from "@/hooks/useCurrentRoom";
import { buildingService } from "@/services/buildingService";
import { transferRequestService } from "@/services/transferRequestService";
import type { BuildingNodeResponseDto } from "@/types/models";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";

export default function StudentRoomPage() {
  const { t, language } = useLanguage();
  const { currentRoom, history, isLoading, error } = useCurrentRoom();
  const [isNodesLoading, setIsNodesLoading] = useState(false);
  const [roomNode, setRoomNode] = useState<BuildingNodeResponseDto | null>(null);
  const [floorNode, setFloorNode] = useState<BuildingNodeResponseDto | null>(null);
  const [blockNode, setBlockNode] = useState<BuildingNodeResponseDto | null>(null);

  // Transfer Modal State
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferReason, setTransferReason] = useState("");
  const [isSubmittingTransfer, setIsSubmittingTransfer] = useState(false);

  useEffect(() => {
    async function resolveNodes() {
      if (currentRoom?.roomNodeId) {
        setIsNodesLoading(true);
        try {
          const allNodes = await buildingService.listNodes();
          const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
          const rNode = nodeMap.get(currentRoom.roomNodeId);
          if (rNode) {
            setRoomNode(rNode);
            if (rNode.parentId) {
              const fNode = nodeMap.get(rNode.parentId);
              if (fNode) {
                setFloorNode(fNode);
                if (fNode.parentId) {
                  const bNode = nodeMap.get(fNode.parentId);
                  if (bNode) setBlockNode(bNode);
                }
              }
            }
          }
        } catch (e) {
          console.warn("Could not resolve building nodes:", e);
        } finally {
          setIsNodesLoading(false);
        }
      } else {
        setRoomNode(null);
        setFloorNode(null);
        setBlockNode(null);
      }
    }
    resolveNodes();
  }, [currentRoom]);

  const rawRoomName =
    roomNode?.name ||
    (currentRoom?.roomNodeId ? `#${currentRoom.roomNodeId.slice(0, 6)}` : "");
  
  const roomPrefix = t("studentHome.roomPrefix", "Room");
  const roomTitle = rawRoomName
    ? rawRoomName.toLowerCase().includes("room") || rawRoomName.toLowerCase().includes("phòng") || rawRoomName.toLowerCase().includes("phong")
      ? rawRoomName
      : `${roomPrefix} ${rawRoomName}`
    : t("studentResidence.room.roomDetails", "Room Details");

  const blockName = blockNode?.name || t("studentHome.unassignedBlock", "Unassigned");
  const floorName = floorNode?.name || t("studentHome.unassignedBlock", "Unassigned");
  const maxCap = roomNode?.maxCapacity ?? 0;
  const currOcc = roomNode?.currentOccupancy ?? 0;

  const dateLocale = language === 'vi' ? 'vi-VN' : 'en-US';

  const startDateStr = currentRoom?.startDate
    ? new Date(currentRoom.startDate).toLocaleDateString(dateLocale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "---";

  const endDateStr = currentRoom?.endDate
    ? new Date(currentRoom.endDate).toLocaleDateString(dateLocale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : t("studentResidence.room.indefinite", "Indefinite");

  const isContractActive = Boolean(
    currentRoom &&
    (!currentRoom.endDate ||
      new Date(currentRoom.endDate).getTime() > Date.now()),
  );

  const residenceStatusLabel = isContractActive
    ? t("studentResidence.room.statusActive", "Active Resident (Valid Agreement)")
    : currentRoom
      ? t("studentResidence.room.statusExpired", "Contract Expired")
      : t("studentResidence.room.statusNone", "No Active Contract");

  const roomStats = [
    { label: t("studentResidence.room.building", "Building"), value: blockName, icon: Building2 },
    { label: t("studentResidence.room.floor", "Floor"), value: floorName, icon: Layers3 },
    {
      label: t("studentResidence.room.roomType", "Room Type"),
      value: maxCap > 0 ? `${maxCap} ${t("studentResidence.room.standardBeds", "Standard Beds")}` : t("studentResidence.room.dormRoom", "Dorm Room"),
      icon: BedDouble,
    },
    {
      label: t("studentResidence.room.capacity", "Capacity"),
      value: maxCap > 0 ? `${currOcc} / ${maxCap}` : "---",
      icon: Users,
    },
  ];

  const roomInfo = [
    [t("studentResidence.room.roomCode", "Room Code"), roomNode?.name || currentRoom?.roomNodeId || "---"],
    [t("studentResidence.room.assignedBy", "Assigned By"), currentRoom?.assignedBy || t("studentResidence.room.dormlyManagement", "Dormly Management")],
    [
      t("studentResidence.room.contractTerm", "Contract Term"),
      currentRoom ? `${startDateStr} - ${endDateStr}` : "---",
    ],
    [t("studentResidence.room.residenceStatus", "Residence Status"), residenceStatusLabel],
    [t("studentResidence.room.notes", "Notes"), currentRoom?.notes || t("studentResidence.room.officialPlacement", "Official Student Placement")],
  ];

  const handleOpenTransferModal = () => {
    setTransferReason("");
    setIsTransferModalOpen(true);
  };

  const handleSubmitTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferReason.trim()) {
      toast.error(t("studentResidence.room.reasonRequired", "Please specify the transfer reason."));
      return;
    }
    setIsSubmittingTransfer(true);
    try {
      await transferRequestService.submitRequest({
        reason: transferReason.trim(),
      });
      toast.success(t("studentResidence.room.submitSuccess", "Room transfer request submitted successfully!"));
      setIsTransferModalOpen(false);
      setTransferReason("");
    } catch (err: any) {
      console.error("Failed to submit transfer request:", err);
      toast.error(
        err?.response?.data?.message || t("studentResidence.room.submitFailed", "Transfer request failed to send."),
      );
    } finally {
      setIsSubmittingTransfer(false);
    }
  };

  const pageLoading = isLoading || isNodesLoading;

  return (
    <div className="space-y-6 pb-24 lg:pb-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-stone-500">
            {t("studentResidence.room.portalLabel", "Residence Portal")}
          </p>
          <div className="flex items-center gap-3">
            <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[#28231f] sm:text-5xl">
              {currentRoom ? roomTitle : t("studentResidence.room.roomInfoTitle", "Room Information")}
            </h1>
            {pageLoading && (
              <Loader2 className="h-5 w-5 animate-spin text-stone-500 mt-2" />
            )}
          </div>
          <p className="mt-3 max-w-2xl text-base leading-7 text-stone-600">
            {t("studentResidence.room.subtitle", "Inspect room specs, amenities, roommates, and contract terms.")}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {currentRoom && (
            <button
              type="button"
              onClick={handleOpenTransferModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#c3a26c] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#b08e58] transition"
            >
              <ArrowRightLeft className="h-4 w-4" />
              {t("studentResidence.room.requestTransfer", "Request Room Transfer")}
            </button>
          )}
          <ResidenceTabs />
        </div>
      </div>

      {pageLoading ? (
        <div className="rounded-3xl border border-white/60 bg-white/50 p-12 text-center backdrop-blur-md shadow-sm">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#c3a26c]" />
          <p className="mt-3 text-sm text-stone-600 font-medium">
            {t("studentResidence.room.loading", "Loading residence details...")}
          </p>
        </div>
      ) : !currentRoom ? (
        <div className="rounded-3xl border border-white/60 bg-white/60 p-8 text-center backdrop-blur-xl shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-stone-800">
            {t("studentResidence.room.unassignedTitle", "Unassigned Room Placement")}
          </h2>
          <p className="mx-auto max-w-md text-sm text-stone-600">
            {t(
              "studentResidence.room.unassignedDesc",
              "No room contract is currently active under your account. Please contact management if you require room assignment."
            )}
          </p>
        </div>
      ) : (
        <>
          {/* Room Stats Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {roomStats.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/60 bg-white/50 p-5 backdrop-blur-md shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c3a26c]/15 text-[#8f6d38]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
                        {stat.label}
                      </p>
                      <p className="text-sm font-bold text-stone-800 mt-0.5">
                        {stat.value}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Room Info Specs */}
          <div className="rounded-3xl border border-white/60 bg-white/60 p-6 backdrop-blur-xl shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-stone-800">
                {t("studentResidence.room.agreementDetails", "Residence Agreement Details")}
              </h3>
              <button
                type="button"
                onClick={handleOpenTransferModal}
                className="text-xs font-semibold text-[#c3a26c] hover:underline flex items-center gap-1"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                {t("studentResidence.room.requestAnotherRoom", "Request transfer to another room")}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {roomInfo.map(([k, v], idx) => (
                <div
                  key={idx}
                  className="flex justify-between py-2 border-b border-stone-200/60"
                >
                  <span className="text-stone-500 font-medium">{k}</span>
                  <span className="text-stone-900 font-semibold">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Transfer Request Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-lg text-stone-800 flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-[#c3a26c]" />
                {t("studentResidence.room.modalTitle", "Request Room Transfer")}
              </h3>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitTransfer} className="space-y-4">
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                <p>
                  <strong>{t("studentResidence.room.currentRoom", "Current Room")}:</strong> {roomTitle} ({blockName} -{" "}
                  {floorName})
                </p>
                <p className="mt-1">
                  {t(
                    "studentResidence.room.modalNotice",
                    "Your request will be submitted directly to management for review and allocation."
                  )}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                  {t("studentResidence.room.reasonLabel", "Reason for transfer")}{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder={t(
                    "studentResidence.room.reasonPlaceholder",
                    "Describe reasons for room transfer (e.g. lower floor preference, schedule conflict, health reasons...)"
                  )}
                  className="w-full rounded-2xl border border-stone-300 p-3.5 text-sm focus:border-[#c3a26c] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  disabled={isSubmittingTransfer}
                  className="rounded-xl border border-stone-300 px-5 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
                >
                  {t("studentResidence.room.cancel", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTransfer || !transferReason.trim()}
                  className="rounded-xl bg-[#c3a26c] px-6 py-2 text-sm font-semibold text-white hover:bg-[#b08e58] transition flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmittingTransfer && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {t("studentResidence.room.submit", "Submit Request")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
