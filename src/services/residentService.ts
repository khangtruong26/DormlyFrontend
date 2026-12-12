import { api } from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { ResidentResponseDto } from "@/types/models";

export const residentService = {
  /** GET /api/residents — Lấy danh sách cư dân (Admin, Staff). */
  async list(): Promise<ResidentResponseDto[]> {
    const { data } = await api.get<ApiResponse<ResidentResponseDto[]>>(
      "/api/residents"
    );
    return data.result;
  },
};
