"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, Loader2, X, Users, DoorOpen } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { incidentService } from "@/services/incidentService";
import { mapIncidentErrorMessage } from "@/lib/incidentErrors";
import {
  isoUtcToLocalDateTimeInput,
  localDateTimeInputToIsoUtc,
} from "@/lib/incidentUtils";
import { generateIdempotencyKey } from "@/lib/ticketUtils";
import type { BuildingNodeResponseDto } from "@/types/models";
import type {
  IncidentPersonDto,
  IncidentPreviewResponseDto,
} from "@/types/incident";
import {
  createIncidentSchema,
  type CreateIncidentFormValues,
} from "./incidentSchema";

interface CreateIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  owners: IncidentPersonDto[];
  nodes: BuildingNodeResponseDto[];
  onCreated: () => void;
}

export function CreateIncidentModal({
  isOpen,
  onClose,
  owners,
  nodes,
  onCreated,
}: CreateIncidentModalProps) {
  const { t } = useLanguage();
  const schema = useMemo(() => createIncidentSchema(t), [t]);
  const [submitting, setSubmitting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<IncidentPreviewResponseDto | null>(
    null
  );
  const [areaSearch, setAreaSearch] = useState("");

  const nowIso = new Date().toISOString();
  const twoHoursLaterIso = new Date(Date.now() + 2 * 3600_000).toISOString();

  const form = useForm<CreateIncidentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: "ELECTRICITY",
      severity: "MEDIUM",
      title: "",
      ownerId: owners[0]?.id ?? "",
      detectedAt: isoUtcToLocalDateTimeInput(nowIso),
      nextUpdateDueAt: isoUtcToLocalDateTimeInput(twoHoursLaterIso),
      estimatedRestoreAt: "",
      message: "",
      workaround: "",
      areaNodeIds: [],
    },
  });

  useEffect(() => {
    if (isOpen && owners.length > 0 && !form.getValues("ownerId")) {
      form.setValue("ownerId", owners[0].id);
    }
  }, [isOpen, owners, form]);

  const selectedAreaIds = form.watch("areaNodeIds");

  const nodeMap = useMemo(
    () => new Map(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const nodeLabel = (node: BuildingNodeResponseDto) => {
    const parts: string[] = [node.name];
    let cur = node.parentId ? nodeMap.get(node.parentId) : undefined;
    while (cur) {
      parts.unshift(cur.name);
      cur = cur.parentId ? nodeMap.get(cur.parentId) : undefined;
    }
    return parts.join(" / ");
  };

  const filteredNodes = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    return nodes
      .filter((n) => !q || nodeLabel(n).toLowerCase().includes(q))
      .slice(0, 60);
  }, [nodes, areaSearch, nodeMap]);

  if (!isOpen) return null;

  const toggleArea = (id: string) => {
    const current = form.getValues("areaNodeIds");
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    form.setValue("areaNodeIds", next, { shouldValidate: true });
    setPreview(null);
  };

  const handlePreview = async () => {
    const ids = form.getValues("areaNodeIds");
    if (ids.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 khu vực để xem trước.");
      return;
    }
    setPreviewing(true);
    try {
      const res = await incidentService.previewRecipients({ areaNodeIds: ids });
      setPreview(res);
    } catch (err) {
      toast.error(mapIncidentErrorMessage(err, "Không thể xem trước phạm vi."));
    } finally {
      setPreviewing(false);
    }
  };

  const onSubmit = async (values: CreateIncidentFormValues) => {
    setSubmitting(true);
    try {
      const key = generateIdempotencyKey();
      const detail = await incidentService.createIncident(
        {
          type: values.type,
          severity: values.severity,
          title: values.title.trim(),
          areaNodeIds: values.areaNodeIds,
          ownerId: values.ownerId,
          detectedAt: localDateTimeInputToIsoUtc(values.detectedAt),
          nextUpdateDueAt: localDateTimeInputToIsoUtc(values.nextUpdateDueAt),
          estimatedRestoreAt: values.estimatedRestoreAt
            ? localDateTimeInputToIsoUtc(values.estimatedRestoreAt)
            : null,
          message: values.message.trim(),
          workaround: values.workaround?.trim() || null,
        },
        key
      );
      toast.success(
        `Đã tạo sự cố ${detail.code} và phát thông báo tới ${detail.lastRecipientCount} cư dân.`
      );
      form.reset();
      setPreview(null);
      onCreated();
      onClose();
    } catch (err) {
      toast.error(mapIncidentErrorMessage(err, "Không thể tạo sự cố mới."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/60 bg-[#f6f1e9] p-6 text-stone-900 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-stone-200 pb-3">
          <div>
            <h2 className="text-lg font-semibold">Khởi tạo sự cố hệ thống</h2>
            <p className="text-xs text-stone-500">
              Hệ thống sẽ phát thông báo mở đầu tới cư dân trong phạm vi sau khi lưu thành công.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-200/70"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Loại sự cố
              </label>
              <select
                {...form.register("type")}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ELECTRICITY">Điện</option>
                <option value="WATER">Nước</option>
                <option value="WIFI">Wi-Fi</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Mức độ nghiêm trọng
              </label>
              <select
                {...form.register("severity")}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value="LOW">Thấp</option>
                <option value="MEDIUM">Trung bình</option>
                <option value="HIGH">Cao</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Người phụ trách
              </label>
              <select
                {...form.register("ownerId")}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Chọn người phụ trách --</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.fullName}
                  </option>
                ))}
              </select>
              {form.formState.errors.ownerId && (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.ownerId.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Tiêu đề sự cố
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Mất điện cục bộ tầng 3 tòa A"
              {...form.register("title")}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            />
            {form.formState.errors.title && (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          {/* Area Selector + Preview */}
          <div className="rounded-xl border border-stone-200 bg-white/70 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-stone-700">
                Khu vực ảnh hưởng ({selectedAreaIds.length}/50)
              </label>
              <button
                type="button"
                onClick={handlePreview}
                disabled={previewing || selectedAreaIds.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                {previewing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                Xem trước phạm vi ảnh hưởng
              </button>
            </div>

            <input
              type="text"
              value={areaSearch}
              onChange={(e) => setAreaSearch(e.target.value)}
              placeholder="Tìm tòa, tầng hoặc phòng..."
              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
            />

            <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {filteredNodes.map((node) => {
                const checked = selectedAreaIds.includes(node.id);
                return (
                  <label
                    key={node.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      checked
                        ? "border-[#c3a26c] bg-[#c3a26c]/10 font-medium text-stone-900"
                        : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleArea(node.id)}
                      className="accent-[#c3a26c]"
                    />
                    <span className="truncate">{nodeLabel(node)}</span>
                  </label>
                );
              })}
            </div>

            {form.formState.errors.areaNodeIds && (
              <p className="text-xs text-red-600">
                {form.formState.errors.areaNodeIds.message}
              </p>
            )}

            {preview && (
              <div className="flex flex-wrap items-center gap-4 rounded-lg bg-amber-50/90 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                <span className="inline-flex items-center gap-1 font-medium">
                  <DoorOpen className="h-3.5 w-3.5" />
                  {preview.roomCount} phòng cấu hình
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Users className="h-3.5 w-3.5" />
                  {preview.recipientCount} cư dân dự kiến nhận thông báo
                </span>
                <span className="text-amber-700">
                  ({preview.areas.map((a) => a.name).join(", ")})
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Phát hiện lúc (UTC+7)
              </label>
              <input
                type="datetime-local"
                {...form.register("detectedAt")}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Hẹn cập nhật kế tiếp *
              </label>
              <input
                type="datetime-local"
                {...form.register("nextUpdateDueAt")}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Dự kiến khôi phục (tùy chọn)
              </label>
              <input
                type="datetime-local"
                {...form.register("estimatedRestoreAt")}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Thông báo mở đầu gửi cư dân *
            </label>
            <textarea
              rows={3}
              placeholder="Mô tả tình trạng sự cố và hướng dẫn ban đầu cho cư dân..."
              {...form.register("message")}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            />
            {form.formState.errors.message && (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.message.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Biện pháp tạm thời / Workaround (tùy chọn)
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Sử dụng nguồn nước dự phòng tại tầng 1..."
              {...form.register("workaround")}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-stone-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              {t("common.cancel", "Hủy")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2f2a24] px-5 py-2 text-sm font-medium text-white hover:bg-[#40382f] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Tạo sự cố & Phát thông báo
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
