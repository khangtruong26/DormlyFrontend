"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { incidentService } from "@/services/incidentService";
import { buildingService } from "@/services/buildingService";
import { mapIncidentErrorMessage } from "@/lib/incidentErrors";
import { hoChiMinhDateToUtcIso } from "@/lib/incidentUtils";
import type { BuildingNodeResponseDto } from "@/types/models";
import type {
  IncidentMetricRecordDto,
  IncidentMetricsParams,
  IncidentMetricsResponseDto,
  IncidentMetricType,
} from "@/types/incident";

function defaultDateBounds(): { from: string; to: string } {
  const now = new Date();
  const todayStr = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(now);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86_400_000);
  const fromStr = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(thirtyDaysAgo);
  return {
    from: hoChiMinhDateToUtcIso(fromStr, false) ?? thirtyDaysAgo.toISOString(),
    to: hoChiMinhDateToUtcIso(todayStr, true) ?? now.toISOString(),
  };
}

export function useIncidentMetrics(canViewRecords: boolean) {
  const [params, setParams] = useState<IncidentMetricsParams>(() =>
    defaultDateBounds()
  );
  const [selectedMetric, setSelectedMetric] =
    useState<IncidentMetricType>("FIRST_NOTICE");
  const [metrics, setMetrics] = useState<IncidentMetricsResponseDto | null>(
    null
  );
  const [records, setRecords] = useState<IncidentMetricRecordDto[]>([]);
  const [recordsPage, setRecordsPage] = useState(0);
  const [recordsTotalPages, setRecordsTotalPages] = useState(0);
  const [nodes, setNodes] = useState<BuildingNodeResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canViewRecords) return;
    buildingService
      .listNodes()
      .then((res) => setNodes(res ?? []))
      .catch(() => setNodes([]));
  }, [canViewRecords]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await incidentService.getMetrics(params);
      setMetrics(summary);

      if (canViewRecords) {
        setRecordsLoading(true);
        try {
          const recPage = await incidentService.getMetricRecords({
            ...params,
            asOf: params.asOf ?? summary.asOf,
            metric: selectedMetric,
            page: recordsPage,
            size: 20,
          });
          setRecords(recPage.content ?? []);
          setRecordsTotalPages(recPage.totalPages ?? 0);
        } catch {
          setRecords([]);
          setRecordsTotalPages(0);
        } finally {
          setRecordsLoading(false);
        }
      } else {
        setRecords([]);
        setRecordsTotalPages(0);
      }
    } catch (err) {
      const msg = mapIncidentErrorMessage(
        err,
        "Không thể tải chỉ số KPI sự cố."
      );
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [params, canViewRecords, selectedMetric, recordsPage]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const updateFilters = useCallback((next: Partial<IncidentMetricsParams>) => {
    setRecordsPage(0);
    setParams((prev) => ({ ...prev, ...next }));
  }, []);

  const selectMetric = useCallback((metric: IncidentMetricType) => {
    setRecordsPage(0);
    setSelectedMetric(metric);
  }, []);

  return {
    params,
    updateFilters,
    selectedMetric,
    selectMetric,
    metrics,
    records,
    recordsPage,
    setRecordsPage,
    recordsTotalPages,
    nodes,
    loading,
    recordsLoading,
    error,
    refetch: fetchAll,
  };
}
