"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { incidentService } from "@/services/incidentService";
import { buildingService } from "@/services/buildingService";
import { mapIncidentErrorMessage } from "@/lib/incidentErrors";
import { hoChiMinhDateToUtcIso } from "@/lib/incidentUtils";
import type { BuildingNodeResponseDto } from "@/types/models";
import type { IncidentMetricRecordDto, IncidentMetricsParams, IncidentMetricsResponseDto, IncidentMetricType } from "@/types/incident";
import { useLanguage } from "@/i18n/LanguageContext";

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
  const { t, language } = useLanguage();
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

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await incidentService.getMetrics(params);
      setMetrics(summary);
      return summary;
    } catch (err) {
      const msg = mapIncidentErrorMessage(
        err,
        t("platformAnalytics.failedToLoadIncidentKpis", "Failed to load incident KPIs."),
        language
      );
      setError(msg);
      toast.error(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, [params, t, language]);

  const fetchRecords = useCallback(
    async (resolvedAsOf?: string) => {
      if (!canViewRecords || !resolvedAsOf) {
        if (!canViewRecords) {
          setRecords([]);
          setRecordsTotalPages(0);
        }
        return;
      }
      setRecordsLoading(true);
      try {
        const recPage = await incidentService.getMetricRecords({
          ...params,
          asOf: params.asOf ?? resolvedAsOf,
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
    },
    [canViewRecords, params, selectedMetric, recordsPage]
  );

  // Fetch summary only when filter params change
  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  // Fetch records using the current summary's asOf so pagination/metric switches never drift asOf
  useEffect(() => {
    if (!canViewRecords || !metrics?.asOf) return;
    void fetchRecords(metrics.asOf);
  }, [canViewRecords, metrics?.asOf, fetchRecords]);

  const updateFilters = useCallback((next: Partial<IncidentMetricsParams>) => {
    setRecordsPage(0);
    setParams((prev) => ({ ...prev, ...next }));
  }, []);

  const selectMetric = useCallback((metric: IncidentMetricType) => {
    setRecordsPage(0);
    setSelectedMetric(metric);
  }, []);

  const refetch = useCallback(async () => {
    const summary = await fetchSummary();
    if (canViewRecords && summary?.asOf) {
      await fetchRecords(summary.asOf);
    }
  }, [fetchSummary, fetchRecords, canViewRecords]);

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
    refetch,
  };
}
