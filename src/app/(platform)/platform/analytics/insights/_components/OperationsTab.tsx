// app/(platform)/analytics/insights/_components/OperationsTab.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { cn } from '@/lib/utils';
import { KpiCard } from './KpiCard';
import { SmartInsights } from './SmartInsights';
import { AnalyticsErrorState } from './AnalyticsErrorState';
import { analyticsService, AnalyticsOperationsResult } from '@/services/analyticsService';
import { Loader2, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

const STATUS_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#8b5cf6'];

export function OperationsTab() {
  const { t } = useLanguage();
  const [data, setData] = useState<AnalyticsOperationsResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await analyticsService.getOperationsAnalytics();
      setData(res);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : null) ||
        'Failed to load operations analytics.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-stone-500">
        <Loader2 className="h-6 w-6 animate-spin text-[#c3a26c]" />
        <span>{t("platformAnalytics.loadingOperations", "Calculating maintenance and operational metrics...")}</span>
      </div>
    );
  }

  if (error || !data) {
    return <AnalyticsErrorState message={error || t("platformAnalytics.unableToLoadOperations", "Unable to load operations analytics.")} onRetry={loadData} />;
  }

  const totalTickets = data.statusDistribution.reduce((acc, curr) => acc + curr.value, 0);

  const createdVsResolvedData = data.resolutionTrends.map((item) => ({
    month: item.month,
    created: item.created ?? 0,
    resolved: item.resolved ?? 0,
    days: item.days,
  }));

  const CustomBarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-stone-200 bg-white p-2 shadow-md">
          <p className="text-xs font-semibold text-stone-900">{label}</p>
          <p className="text-sm font-semibold text-stone-900">{payload[0].value} {t("platformAnalytics.ticketsUnit", "tickets")}</p>
        </div>
      );
    }
    return null;
  };

  const CustomAreaTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const row = payload[0]?.payload as
        | { created?: number; resolved?: number; days?: number | null }
        | undefined;
      const created = row?.created ?? 0;
      const resolved = row?.resolved ?? 0;
      const days = row?.days;
      const gap = created - resolved;
      
      return (
        <div className="rounded-lg border border-stone-200 bg-white p-3 shadow-md">
          <p className="text-sm font-semibold text-stone-900 mb-2">{label}</p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-stone-600">{t("platformAnalytics.createdLabel", "Created")}</span>
              <span className="font-semibold text-stone-900">{created} {t("platformAnalytics.ticketsUnit", "tickets")}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-stone-600">{t("platformAnalytics.resolvedLabel", "Resolved")}</span>
              <span className="font-semibold text-stone-900">{resolved} {t("platformAnalytics.ticketsUnit", "tickets")}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-stone-600">{t("platformAnalytics.avgResolutionLabel", "Avg resolution")}</span>
              <span className="font-semibold text-stone-900">
                {days === null || days === undefined
                  ? t("platformAnalytics.insufficientData", "Insufficient data.")
                  : `${days.toFixed(1)} ${t("platformAnalytics.daysUnit", "days")}`}
              </span>
            </div>
            {gap !== 0 && (
              <div className="mt-2 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-500">{t("platformAnalytics.backlogLabel", "Backlog")}</span>
                  <span className={cn(
                    "font-semibold",
                    gap > 0 ? "text-red-600" : "text-emerald-600"
                  )}>
                    {gap > 0 ? '+' : ''}{gap} {t("platformAnalytics.ticketsUnit", "tickets")}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  const operationsInsights = [
    { id: '1', text: t("platformAnalytics.insightOps1", "Technical maintenance resolution rate reached above 88% within 24 hours of ticket submission."), type: 'positive' as const },
    { id: '2', text: t("platformAnalytics.insightOps2", "Electrical and Internet connectivity tickets accounted for the highest request volume."), type: 'neutral' as const },
    { id: '3', text: t("platformAnalytics.insightOps3", "Room transfer application workflow processed smoothly with average 1.5 days turnaround."), type: 'positive' as const },
  ];

  return (
    <div className="space-y-6">
      {/* Header Sync */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={loadData}
          className="flex items-center gap-1.5 rounded-xl border border-white/60 bg-white/40 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-white/60 transition"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
          {t("platformAnalytics.syncApiData", "Sync Data")}
        </button>
      </div>

      {/* Row 1: 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.kpis.map((kpi, idx) => (
          <KpiCard key={kpi.label} data={kpi} index={idx} />
        ))}
      </div>
      
      {/* Row 2: Two Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Tickets by Category */}
        <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-stone-900">{t("platformAnalytics.ticketsByCategory", "Tickets by Incident Category")}</h3>
            <p className="text-sm text-stone-500 mt-0.5">{t("platformAnalytics.ticketsByCategoryDesc", "Distribution of technical & facility service requests")}</p>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.byCategory} margin={{ top: 10, right: 10, left: 0, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis 
                dataKey="category" 
                tick={{ fontSize: 11, fill: '#78716c' }} 
                axisLine={false} 
                tickLine={false}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis tick={{ fontSize: 12, fill: '#78716c' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomBarTooltip />} />
              <Bar dataKey="count" fill="#c3a26c" radius={[6, 6, 0, 0]} barSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        {/* Right: Ticket Status Distribution */}
        <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-stone-900">{t("platformAnalytics.ticketResolutionProgress", "Ticket Resolution Progress")}</h3>
            <p className="text-sm text-stone-500 mt-0.5">{t("platformAnalytics.ticketResolutionDesc", "Breakdown by request handling stages")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={data.statusDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="white"
                  strokeWidth={2}
                >
                  {data.statusDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || STATUS_COLORS[index % STATUS_COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            
            <div className="space-y-3">
              {data.statusDistribution.map((item) => {
                const percentage = totalTickets > 0 ? Math.round((item.value / totalTickets) * 100) : 0;
                let statusLabel = item.name;
                if (item.name === 'Mở mới' || item.name === 'New') statusLabel = t('platformAnalytics.newStatus', 'New');
                else if (item.name === 'Đang xử lý' || item.name === 'In Progress') statusLabel = t('platformAnalytics.inProgressStatus', 'In Progress');
                else if (item.name === 'Đã giải quyết' || item.name === 'Resolved') statusLabel = t('platformAnalytics.resolvedStatus', 'Resolved');

                return (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-stone-600">{statusLabel}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-stone-900">{item.value}</span>
                      <span className="text-xs text-stone-400 ml-1">({percentage}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      
      {/* Row 3: Created vs Resolved Trend */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-stone-900">{t("platformAnalytics.monthlyResolutionEfficiency", "Monthly Ticket Resolution Efficiency")}</h3>
          <p className="text-sm text-stone-500 mt-0.5">{t("platformAnalytics.monthlyResolutionDesc", "Volume of incoming vs completed service tickets")}</p>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={createdVsResolvedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#78716c' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#78716c' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomAreaTooltip />} />
            <Legend verticalAlign="top" height={36} />
            <Area 
              type="monotone" 
              dataKey="created" 
              name={t("platformAnalytics.createdLabel", "Created")}
              stroke="#f59e0b" 
              fill="#f59e0b" 
              fillOpacity={0.15}
              strokeWidth={2}
            />
            <Area 
              type="monotone" 
              dataKey="resolved" 
              name={t("platformAnalytics.resolvedLabel", "Resolved")}
              stroke="#10b981" 
              fill="#10b981" 
              fillOpacity={0.15}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      {/* Row 4: Operational Insights */}
      <SmartInsights insights={operationsInsights} title={t("platform.operationalInsights", "Operational Insights")} />
    </div>
  );
}