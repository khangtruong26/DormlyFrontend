"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  X,
  Wrench,
  Building2,
  Users,
  ShieldAlert,
  Receipt,
  HelpCircle,
  Upload,
  XCircle,
  Loader2,
  ArrowRightLeft,
  type LucideIcon,
} from "lucide-react";
import { mapTicketErrorMessage } from "@/lib/ticketErrors";
import type { CreateTicketPayload, TicketCategory } from "../types/ticket";
import { transferRequestService } from "@/services/transferRequestService";
import { useLanguage } from "@/i18n/LanguageContext";

interface CreateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (payload: CreateTicketPayload, files: File[]) => Promise<unknown>;
}

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/pdf",
];

export function CreateRequestModal({
  isOpen,
  onClose,
  onCreate,
}: CreateRequestModalProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState<"type" | "form">("type");
  const [category, setCategory] = useState<TicketCategory | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categoryOptions: {
    id: TicketCategory;
    labelKey: string;
    defaultLabel: string;
    icon: LucideIcon;
    descKey: string;
    defaultDesc: string;
  }[] = [
    {
      id: "MAINTENANCE",
      labelKey: "student.catMaintenance",
      defaultLabel: "Maintenance",
      icon: Wrench,
      descKey: "student.catMaintenanceDesc",
      defaultDesc: "Electrical, plumbing, internet, furniture...",
    },
    {
      id: "FACILITY",
      labelKey: "student.catFacility",
      defaultLabel: "Facility",
      icon: Building2,
      descKey: "student.catFacilityDesc",
      defaultDesc: "Common area, elevator, shared equipment...",
    },
    {
      id: "ROOMMATE",
      labelKey: "student.catRoommate",
      defaultLabel: "Roommate",
      icon: Users,
      descKey: "student.catRoommateDesc",
      defaultDesc: "Conflict, noise, cleanliness with roommate...",
    },
    {
      id: "TRANSFER",
      labelKey: "student.catTransfer",
      defaultLabel: "Room Transfer",
      icon: ArrowRightLeft,
      descKey: "student.catTransferDesc",
      defaultDesc: "Request to move to a different room or floor...",
    },
    {
      id: "SECURITY",
      labelKey: "student.catSecurity",
      defaultLabel: "Security",
      icon: ShieldAlert,
      descKey: "student.catSecurityDesc",
      defaultDesc: "Safety, unauthorized access, theft...",
    },
    {
      id: "BILLING",
      labelKey: "student.catBilling",
      defaultLabel: "Billing",
      icon: Receipt,
      descKey: "student.catBillingDesc",
      defaultDesc: "Invoice, payment, fee questions...",
    },
    {
      id: "OTHER",
      labelKey: "student.catOther",
      defaultLabel: "Other",
      icon: HelpCircle,
      descKey: "student.catOtherDesc",
      defaultDesc: "Anything else",
    },
  ];

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleCategorySelect = (id: TicketCategory) => {
    setCategory(id);
    setStep("form");
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setFileError(null);

    const combined = [...attachments, ...files];
    if (combined.length > MAX_FILES) {
      setFileError(`Bạn chỉ được đính kèm tối đa ${MAX_FILES} file.`);
      return;
    }
    const invalid = files.find((f) => !ALLOWED_TYPES.includes(f.type));
    if (invalid) {
      setFileError(
        `File không hỗ trợ: ${invalid.name}. Chỉ nhận PNG/JPEG/GIF/WEBP/PDF.`,
      );
      return;
    }
    const tooBig = files.find((f) => f.size > MAX_FILE_SIZE);
    if (tooBig) {
      setFileError(`"${tooBig.name}" vượt quá 10MB.`);
      return;
    }

    setAttachments(combined);
    setPreviewUrls((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeAttachment = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]);
    setAttachments((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setStep("type");
    setCategory(null);
    setTitle("");
    setDescription("");
    setAttachments([]);
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    setPreviewUrls([]);
    setFileError(null);
  };

  const handleClose = () => {
    onClose();
    resetForm();
  };

  const handleSubmit = async () => {
    if (!category || !title.trim() || !description.trim()) return;
    setIsSubmitting(true);
    try {
      if (category === "TRANSFER") {
        // Room transfer goes through transfer request service only
        await transferRequestService.submitRequest({
          reason: `${title.trim()}: ${description.trim()}`,
        });
        handleClose();
        return;
      }
      await onCreate(
        { category, title: title.trim(), description: description.trim() },
        attachments,
      );
      handleClose();
    } catch (e: unknown) {
      console.error("Failed to submit request:", e);
      toast.error(mapTicketErrorMessage(e, "Gửi yêu cầu thất bại, vui lòng thử lại!"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-stone-200 bg-white p-4">
          <h2 className="text-xl font-semibold text-stone-900">
            {step === "type"
              ? t("student.newRequest", "New Request")
              : `${t("student.newRequest", "New Request")}: ${
                  category ? t(categoryOptions.find((c) => c.id === category)?.labelKey || "", categoryOptions.find((c) => c.id === category)?.defaultLabel || "") : ""
                }`}
          </h2>
          <button
            onClick={handleClose}
            className="rounded-full p-1 hover:bg-stone-100"
          >
            <X className="h-5 w-5 text-stone-500" />
          </button>
        </div>

        <div className="p-6">
          {step === "type" ? (
            <div className="space-y-3">
              {categoryOptions.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleCategorySelect(opt.id)}
                    className="flex w-full items-start gap-4 rounded-xl border border-stone-200 p-4 text-left transition hover:border-[#9d7443] hover:bg-stone-50"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100">
                      <Icon className="h-5 w-5 text-stone-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-stone-900">
                        {t(opt.labelKey, opt.defaultLabel)}
                      </p>
                      <p className="text-sm text-stone-500">
                        {t(opt.descKey, opt.defaultDesc)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-stone-50 p-3">
                <p className="text-xs text-stone-500">Location</p>
                <p className="mt-1 text-sm font-medium text-stone-800">
                  Filed against your current room assignment
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  placeholder="e.g., Air Conditioner Not Working"
                  className="w-full rounded-xl border border-stone-200 p-3 text-sm focus:border-[#9d7443] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your issue in detail..."
                  rows={4}
                  className="w-full rounded-xl border border-stone-200 p-3 text-sm focus:border-[#9d7443] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Attachments (Images / PDF, tối đa 5, mỗi file ≤10MB)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp,application/pdf"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
                >
                  <Upload className="h-4 w-4" />
                  Upload Files
                </button>
                {fileError && (
                  <p className="mt-2 text-xs text-red-600">{fileError}</p>
                )}

                {attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {attachments.map((file, idx) => (
                      <div key={idx} className="relative group">
                        {file.type === "application/pdf" ? (
                          <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 p-1 text-center text-xs text-stone-500">
                            {file.name}
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={previewUrls[idx]}
                            alt={`Preview ${idx + 1}`}
                            className="h-20 w-20 rounded-lg object-cover border border-stone-200"
                          />
                        )}
                        <button
                          onClick={() => removeAttachment(idx)}
                          className="absolute -top-2 -right-2 rounded-full bg-red-500 p-0.5 text-white opacity-0 group-hover:opacity-100 transition"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>


            </div>
          )}
        </div>

        <div className="sticky bottom-0 flex justify-end gap-3 border-t border-stone-200 bg-white p-4">
          {step === "form" && (
            <button
              onClick={() => setStep("type")}
              disabled={isSubmitting}
              className="rounded-full px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 disabled:opacity-50"
            >
              Back
            </button>
          )}
          <button
            onClick={step === "type" ? handleClose : handleSubmit}
            disabled={
              step === "form" &&
              (!title.trim() || !description.trim() || isSubmitting)
            }
            className="inline-flex items-center gap-2 rounded-full bg-[#2f2a24] px-6 py-2 text-sm font-medium text-white transition hover:bg-[#40382f] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {step === "type"
              ? "Cancel"
              : isSubmitting
                ? "Submitting..."
                : "Submit Request"}
          </button>
        </div>
      </div>
    </div>
  );
}
