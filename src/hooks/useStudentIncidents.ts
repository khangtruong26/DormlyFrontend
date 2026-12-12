"use client";

import { useCallback, useEffect, useState } from "react";
import { incidentService } from "@/services/incidentService";
import type {
  IncidentStudentState,
  StudentIncidentSummaryResponseDto,
} from "@/types/incident";

export function useStudentIncidents(initialState: IncidentStudentState = "ACTIVE") {
  const [stateFilter, setStateFilter] =
    useState<IncidentStudentState>(initialState);
  const [incidents, setIncidents] = useState<
    StudentIncidentSummaryResponseDto[]
  >([]);
  const [loading, setLoading] = useState(true);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const page = await incidentService.getMyIncidents({
        state: stateFilter,
        page: 0,
        size: 10,
      });
      setIncidents(page.content ?? []);
    } catch {
      setIncidents([]);
    } finally {
      setLoading(false);
    }
  }, [stateFilter]);

  useEffect(() => {
    void fetchIncidents();
  }, [fetchIncidents]);

  return {
    stateFilter,
    setStateFilter,
    incidents,
    loading,
    refetch: fetchIncidents,
  };
}
