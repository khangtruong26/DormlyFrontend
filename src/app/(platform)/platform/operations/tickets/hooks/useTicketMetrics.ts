'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useLanguage } from '@/i18n/LanguageContext';
import { ticketService } from '@/services/ticketService';
import { mapTicketErrorMessage } from '@/lib/ticketErrors';
import type {
  TicketMetricRecordDto,
  TicketMetricsParams,
  TicketMetricsResponseDto,
  TicketMetricType,
} from '@/types/models';

export interface UseTicketMetricsOptions {
  canViewRecords?: boolean;
  initialParams?: TicketMetricsParams;
}

export function useTicketMetrics(
  enabled: boolean,
  options?: UseTicketMetricsOptions | TicketMetricsParams
) {
  const { t, language } = useLanguage();
  const normalizedOpts: UseTicketMetricsOptions =
    options && ('canViewRecords' in options || 'initialParams' in options)
      ? (options as UseTicketMetricsOptions)
      : { initialParams: options as TicketMetricsParams | undefined };

  const canViewRecords = normalizedOpts.canViewRecords ?? true;

  const [params, setParams] = useState<TicketMetricsParams>({
    cohort: 'LIVE',
    ...normalizedOpts.initialParams,
  });
  const [metrics, setMetrics] = useState<TicketMetricsResponseDto | null>(null);
  const [records, setRecords] = useState<TicketMetricRecordDto[]>([]);
  const [recordsPage, setRecordsPage] = useState(0);
  const [recordsTotalPages, setRecordsTotalPages] = useState(0);
  const [selectedMetric, setSelectedMetric] =
    useState<TicketMetricType>('FIRST_RESPONSE');
  const [loading, setLoading] = useState(false);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = useCallback(
    async (overrideParams?: TicketMetricsParams) => {
      const activeParams = overrideParams ?? params;
      setLoading(true);
      setError(null);
      try {
        const result = await ticketService.getMetrics(activeParams);
        setMetrics(result);
        return result;
      } catch (err) {
        const message = mapTicketErrorMessage(
          err,
          t('opsTickets.metricsLoadError', 'Không tải được chỉ số SLA.'),
          language
        );
        setError(message);
        toast.error(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [params, t, language]
  );

  const fetchRecords = useCallback(
    async (
      metric: TicketMetricType,
      pageNum: number,
      summaryAsOf?: string,
      overrideParams?: TicketMetricsParams
    ) => {
      if (!canViewRecords) {
        setRecords([]);
        setRecordsTotalPages(0);
        return;
      }
      const activeParams = overrideParams ?? params;
      setRecordsLoading(true);
      try {
        const page = await ticketService.getMetricRecords({
          ...activeParams,
          asOf: activeParams.asOf ?? summaryAsOf,
          metric,
          page: pageNum,
          size: 20,
        });
        setRecords(page?.content ?? []);
        setRecordsTotalPages(page?.totalPages ?? 0);
      } catch {
        setRecords([]);
        setRecordsTotalPages(0);
      } finally {
        setRecordsLoading(false);
      }
    },
    [canViewRecords, params]
  );

  // Fetch summary only when enabled or filter params change
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      void fetchMetrics();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, fetchMetrics]);

  // Fetch records using the current summary's asOf so pagination/metric switches never drift asOf
  useEffect(() => {
    if (!enabled || !canViewRecords || !metrics?.asOf) return;
    const timer = window.setTimeout(() => {
      void fetchRecords(selectedMetric, recordsPage, metrics.asOf);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, canViewRecords, metrics?.asOf, fetchRecords, selectedMetric, recordsPage]);

  const updateFilters = useCallback((next: Partial<TicketMetricsParams>) => {
    setRecordsPage(0);
    setParams((prev) => ({ ...prev, ...next }));
  }, []);

  const handleSelectMetric = useCallback((metric: TicketMetricType) => {
    setRecordsPage(0);
    setSelectedMetric(metric);
  }, []);

  return {
    params,
    updateFilters,
    selectedMetric,
    setSelectedMetric: handleSelectMetric,
    metrics,
    records,
    recordsPage,
    setRecordsPage,
    recordsTotalPages,
    loading,
    recordsLoading,
    error,
    refetch: async () => {
      const summary = await fetchMetrics();
      if (canViewRecords && summary?.asOf) {
        await fetchRecords(selectedMetric, recordsPage, summary.asOf);
      }
    },
  };
}
