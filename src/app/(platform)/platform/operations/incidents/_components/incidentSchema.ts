import { z } from "zod";
import {
  optionalText,
  requiredText,
  type ValidationTranslator,
} from "@/lib/validation";

export function createIncidentSchema(t: ValidationTranslator) {
  return z.object({
    type: z.enum(["ELECTRICITY", "WATER", "WIFI"]),
    severity: z.enum(["LOW", "MEDIUM", "HIGH"]),
    title: requiredText(t, { min: 3, max: 200 }),
    ownerId: requiredText(t, {
      requiredMessage: t("opsIncidents.schemaOwnerRequired", "Vui lòng chọn người phụ trách."),
    }),
    detectedAt: requiredText(t, {
      requiredMessage: t("opsIncidents.schemaDetectedRequired", "Vui lòng chọn thời điểm phát hiện."),
    }),
    nextUpdateDueAt: requiredText(t, {
      requiredMessage: t("opsIncidents.schemaNextDueRequired", "Vui lòng chọn thời hạn cập nhật tiếp theo."),
    }),
    estimatedRestoreAt: optionalText(t, { max: 100 }),
    message: requiredText(t, { min: 5, max: 4000 }),
    workaround: optionalText(t, { max: 2000 }),
    areaNodeIds: z
      .array(z.string())
      .min(1, t("opsIncidents.schemaAreaMin", "Vui lòng chọn ít nhất 1 khu vực ảnh hưởng."))
      .max(50, t("opsIncidents.schemaAreaMax", "Chỉ chọn tối đa 50 khu vực.")),
  });
}

export type CreateIncidentFormValues = z.infer<
  ReturnType<typeof createIncidentSchema>
>;

export function createPostUpdateSchema(t: ValidationTranslator) {
  return z
    .object({
      visibility: z.enum(["PUBLIC", "INTERNAL"]),
      message: requiredText(t, { min: 3, max: 4000 }),
      nextUpdateDueAt: optionalText(t, { max: 100 }),
      estimatedRestoreAt: optionalText(t, { max: 100 }),
      workaround: optionalText(t, { max: 2000 }),
    });
}

export type PostUpdateFormValues = z.infer<
  ReturnType<typeof createPostUpdateSchema>
>;

export function createEditIncidentSchema(t: ValidationTranslator) {
  return z.object({
    title: requiredText(t, { min: 3, max: 200 }),
    severity: z.enum(["LOW", "MEDIUM", "HIGH"]),
    ownerId: requiredText(t, {
      requiredMessage: t("opsIncidents.schemaOwnerRequired", "Vui lòng chọn người phụ trách."),
    }),
    reason: requiredText(t, { min: 3, max: 4000 }),
  });
}

export type EditIncidentFormValues = z.infer<
  ReturnType<typeof createEditIncidentSchema>
>;
