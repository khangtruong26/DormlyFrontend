"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { incidentService } from "@/services/incidentService";
import { buildingService } from "@/services/buildingService";
import { mapIncidentErrorMessage } from "@/lib/incidentErrors";
import type { BuildingNodeResponseDto } from "@/types/models";
import type {
  IncidentListParams,
  IncidentPersonDto,
  IncidentSummaryResponseDto,
} from "@/types/incident";

export function useIncidents(enabled: boolean) {
  const { language, t } = useLanguage();
  const [filters, setFilters] = useState<IncidentListParams>({
    page: 0,
    size: 20,
  });
  const [incidents, setIncidents] = useState<IncidentSummaryResponseDto[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [owners, setOwners] = useState<IncidentPersonDto[]>([]);
  const [nodes, setNodes] = useState<BuildingNodeResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const page = await incidentService.listIncidents(filters);
      setIncidents(page.content ?? []);
      setTotalElements(page.totalElements ?? 0);
      setTotalPages(page.totalPages ?? 0);
    } catch (err) {
      const msg = mapIncidentErrorMessage(
        err,
        t("opsIncidents.loadListError", "Không thể tải danh sách sự cố."),
        language
      );
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [enabled, filters, language, t]);

  const fetchMeta = useCallback(async () => {
    if (!enabled) return;
    try {
      const [ownerRes, nodeRes] = await Promise.allSettled([
        incidentService.getOwnerCandidates(),
        buildingService.listNodes(),
      ]);
      if (ownerRes.status === "fulfilled") {
        setOwners(ownerRes.value ?? []);
      }
      if (nodeRes.status === "fulfilled") {
        setNodes(nodeRes.value ?? []);
      }
    } catch {
      // Meta errors are non-fatal
    }
  }, [enabled]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  useEffect(() => {
    void fetchMeta();
  }, [fetchMeta]);

  const updateFilters = useCallback(
    (next: Partial<IncidentListParams>) => {
      setFilters((prev) => ({
        ...prev,
        ...next,
        page: next.page !== undefined ? next.page : 0,
      }));
    },
    []
  );

  return {
    filters,
    updateFilters,
    incidents,
    totalElements,
    totalPages,
    owners,
    nodes,
    loading,
    error,
    refetch: fetchList,
  };
}
