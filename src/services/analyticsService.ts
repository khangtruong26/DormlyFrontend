import { api } from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  KpiData,
  OccupancyData,
  TicketData,
  RoomStatusData,
  StudentByBlockData,
  StudentByFacultyData,
  StudentStatusData,
  TicketCategoryData,
} from "@/app/(platform)/platform/analytics/insights/_components/types";

export interface AnalyticsOverviewResult {
  kpis: KpiData[];
  occupancyTrends: OccupancyData[];
  ticketVolume: TicketData[];
  roomStatus: RoomStatusData[];
  totalStudents: number;
  occupancyRate: number;
  activeTickets: number;
  availableBeds: number;
}

export interface AnalyticsResidentsResult {
  kpis: KpiData[];
  byBlock: StudentByBlockData[];
  byFaculty: StudentByFacultyData[];
  byStatus: StudentStatusData[];
  registrationTrends: TicketData[];
}

export interface AnalyticsOperationsResult {
  kpis: KpiData[];
  byCategory: TicketCategoryData[];
  statusDistribution: { name: string; value: number; color: string }[];
  resolutionTrends: {
    month: string;
    created?: number;
    resolved?: number;
    days: number | null;
  }[];
  complaintsByType: { type: string; count: number }[];
  complaintsTrends: { month: string; count: number }[];
}

export const analyticsService = {
  /** GET /api/analytics/overview — Get Overview KPIs and charts. */
  async getOverview(
    _dateRange?: { from?: Date; to?: Date }
  ): Promise<AnalyticsOverviewResult> {
    const { data } = await api.get<ApiResponse<AnalyticsOverviewResult>>(
      "/api/analytics/overview"
    );
    if (!data?.result) {
      throw new Error("No data returned from overview analytics endpoint");
    }
    return data.result;
  },

  /** GET /api/analytics/residents — Get Residents Analytics. */
  async getResidentsAnalytics(): Promise<AnalyticsResidentsResult> {
    const { data } = await api.get<ApiResponse<AnalyticsResidentsResult>>(
      "/api/analytics/residents"
    );
    if (!data?.result) {
      throw new Error("No data returned from residents analytics endpoint");
    }
    return data.result;
  },

  /** GET /api/analytics/operations — Get Operations Analytics. */
  async getOperationsAnalytics(): Promise<AnalyticsOperationsResult> {
    const { data } = await api.get<ApiResponse<AnalyticsOperationsResult>>(
      "/api/analytics/operations"
    );
    if (!data?.result) {
      throw new Error("No data returned from operations analytics endpoint");
    }
    return data.result;
  },
};
