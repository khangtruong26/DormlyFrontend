// app/(platform)/analytics/insights/_components/OverviewTab.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Loader2, RefreshCw } from 'lucide-react';
import { KpiCard } from './KpiCard';
import { SmartInsights } from './SmartInsights';
import { AnalyticsErrorState } from './AnalyticsErrorState';
import { analyticsService, AnalyticsOverviewResult } from '@/services/analyticsService';
import { DateRange } from './types';
import { useLanguage } from '@/i18n/LanguageContext';

const COLORS = ['#c3a26c', '#a3b8a3', '#d4c5a9'];

export function OverviewTab({ dateRange }: { dateRange?: DateRange }) {
  const { t, language } = useLanguage();
  const [data, setData] = useState<AnalyticsOverviewResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await analyticsService.getOverview(dateRange);
      setData(res);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : null) ||
        'Failed to load overview analytics.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-stone-500">
        <Loader2 className="h-6 w-6 animate-spin text-[#c3a26c]" />
        <span>{t("platformAnalytics.loadingOverview", "Calculating statistics and metrics...")}</span>
      </div>
    );
  }

  if (error || !data) {
    return <AnalyticsErrorState message={error || t("platformAnalytics.unableToLoadOverview", "Unable to load overview statistics.")} onRetry={loadData} />;
  }

  // Localize top KPI labels if needed
  const topKpis = data.kpis.slice(0, 4).map((kpi) => {
    let localizedLabel = kpi.label;
    if (kpi.label === "Total Residents" || kpi.label === "Tổng Sinh viên") localizedLabel = t("platformAnalytics.kpiTotalResidents", "Total Residents");
    else if (kpi.label === "Occupancy Rate" || kpi.label === "Tỷ lệ Lấp đầy") localizedLabel = t("platformAnalytics.kpiOccupancyRate", "Occupancy Rate");
    else if (kpi.label === "Pending Maintenance" || kpi.label === "Phiếu Hỗ trợ Đang xử lý") localizedLabel = t("platformAnalytics.kpiActiveTickets", "Active Tickets");
    else if (kpi.label === "Available Beds" || kpi.label === "Chỗ trống Khả dụng") localizedLabel = t("platformAnalytics.kpiAvailableBeds", "Available Beds");

    return { ...kpi, label: localizedLabel };
  });

  const totalBeds = data.roomStatus.reduce((acc, curr) => acc + curr.value, 0);
  const occupancyRate = data.occupancyRate;

  const ticketActivityData = data.ticketVolume.map((item) => ({
    month: item.month,
    created: (item as any).created || 0,
    resolved: (item as any).resolved || 0,
  }));

  const renderPieLabel = (entry: { name?: string; percent?: number }) => {
    const name = entry.name || '';
    const percent = entry.percent || 0;
    return `${name}: ${(percent * 100).toFixed(0)}%`;
  };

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

      {/* Row 1: Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {topKpis.map((kpi, idx) => (
          <KpiCard key={kpi.label} data={kpi} index={idx} />
        ))}
      </div>
      
      {/* Row 2: Two Main Charts - Occupancy Trend & Ticket Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Occupancy Trend - Area Chart */}
        <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="mb-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-stone-900">{t("platformAnalytics.occupancyTrendTitle", "Occupancy Trend")}</h3>
                <p className="text-sm text-stone-500 mt-0.5">{t("platformAnalytics.occupancyTrendDesc", "Dormitory occupancy rate over time")}</p>
              </div>
              <div className="rounded-full bg-emerald-50 px-3 py-1">
                <span className="text-sm font-semibold text-emerald-700">+{data.occupancyRate}% {t("platformAnalytics.currentBadge", "current")}</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={data.occupancyTrends} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="occupancyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c3a26c" stopOpacity={0.35}/>
                  <stop offset="95%" stopColor="#c3a26c" stopOpacity={0.02}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" vertical={false} />
              <XAxis 
                dataKey="month" 
                tick={{ fontSize: 12, fill: '#78716c' }} 
                axisLine={false} 
                tickLine={false}
                tickMargin={10}
              />
              <YAxis 
                tick={{ fontSize: 12, fill: '#78716c' }} 
                domain={[50, 100]} 
                axisLine={false} 
                tickLine={false}
                tickMargin={10}
                tickFormatter={(value) => `${value}%`}
              />
              <Tooltip />
              <Area 
                type="monotone" 
                dataKey="rate" 
                stroke="#c3a26c" 
                strokeWidth={3} 
                fill="url(#occupancyGradient)"
                dot={{ fill: '#c3a26c', stroke: 'white', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: '#c3a26c', stroke: 'white', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
          <div className="mt-4 pt-3 border-t border-stone-100">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-500">{t("platformAnalytics.avgOccupancyRate", "Average Occupancy Rate")}</span>
              <span className="font-semibold text-stone-900">
                {(data.occupancyTrends.reduce((acc, d) => acc + d.rate, 0) / data.occupancyTrends.length).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
        
        {/* Ticket Activity - Bar Chart */}
        <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="mb-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-stone-900">{t("platformAnalytics.ticketActivityTitle", "Ticket Activity")}</h3>
                <p className="text-sm text-stone-500 mt-0.5">{t("platformAnalytics.ticketActivityDesc", "New requests created vs resolved")}</p>
              </div>
              <div className="rounded-full bg-emerald-50 px-3 py-1">
                <span className="text-sm font-semibold text-emerald-700">{t("platformAnalytics.highResolutionRate", "High Resolution Rate")}</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={ticketActivityData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" vertical={false} />
              <XAxis 
                dataKey="month" 
                tick={{ fontSize: 12, fill: '#78716c' }} 
                axisLine={false} 
                tickLine={false}
                tickMargin={10}
              />
              <YAxis 
                tick={{ fontSize: 12, fill: '#78716c' }} 
                axisLine={false} 
                tickLine={false}
                tickMargin={10}
              />
              <Tooltip />
              <Bar 
                dataKey="created" 
                name={t("platformAnalytics.createdLabel", "Created")} 
                fill="#c3a26c" 
                radius={[6, 6, 0, 0]} 
                barSize={32}
              />
              <Bar 
                dataKey="resolved" 
                name={t("platformAnalytics.resolvedLabel", "Resolved")} 
                fill="#a3b8a3" 
                radius={[6, 6, 0, 0]} 
                barSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 pt-3 border-t border-stone-100">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-stone-500">{t("platformAnalytics.totalCreated", "Total Created")}</span>
                <p className="text-lg font-semibold text-stone-900">
                  {ticketActivityData.reduce((acc, d) => acc + d.created, 0)}
                </p>
              </div>
              <div>
                <span className="text-stone-500">{t("platformAnalytics.totalResolved", "Total Resolved")}</span>
                <p className="text-lg font-semibold text-stone-900">
                  {ticketActivityData.reduce((acc, d) => acc + d.resolved, 0)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Row 3: Room Status Distribution */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
        <div className="mb-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-base font-semibold text-stone-900">{t("platformAnalytics.roomAllocationStatus", "Room & Bed Allocation Status")}</h3>
              <p className="text-sm text-stone-500 mt-0.5">{t("platformAnalytics.roomAllocationDesc", "Dormitory accommodation distribution")}</p>
            </div>
            <div className="rounded-full bg-amber-50 px-3 py-1">
              <span className="text-sm font-semibold text-amber-700">{occupancyRate}% {t("platformAnalytics.occupiedBadge", "Occupied")}</span>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Left: Donut Chart */}
          <div className="flex justify-center">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={data.roomStatus}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="white"
                  strokeWidth={2}
                  label={renderPieLabel}
                  labelLine={false}
                >
                  {data.roomStatus.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          {/* Right: Statistics */}
          <div className="space-y-5">
            {data.roomStatus.map((item) => {
              const percentage = totalBeds > 0 ? Math.round((item.value / totalBeds) * 100) : 0;
              return (
                <div key={item.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm font-medium text-stone-700">{item.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-semibold text-stone-900">{item.value}</span>
                      <span className="text-xs text-stone-400 ml-1">{t("platformAnalytics.bedsUnit", "beds")}</span>
                      <span className="text-xs text-stone-400 ml-2">({percentage}%)</span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              );
            })}
            
            <div className="pt-4 mt-4 border-t border-stone-100 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-stone-500">{t("platformAnalytics.totalCapacityBeds", "Total Capacity (Beds)")}</p>
                <p className="text-xl font-semibold text-stone-900">{totalBeds} <span className="text-sm font-normal text-stone-500">{t("platformAnalytics.bedsUnit", "beds")}</span></p>
              </div>
              <div className="text-right">
                <p className="text-xs text-stone-500">{t("platformAnalytics.currentOccupancyRate", "Current Occupancy Rate")}</p>
                <p className="text-xl font-semibold text-emerald-600">{occupancyRate}%</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Row 4: AI Operational Insights */}
      <SmartInsights insights={getOverviewInsights(data, t)} title={t("platformAnalytics.aiOperationalInsights", "AI Operational Insights")} />
    </div>
  );
}

function getOverviewInsights(data: AnalyticsOverviewResult, t: (path: string, fallback?: string) => string) {
  return [
    { id: '1', text: `${t("platformAnalytics.insightOverview1Prefix", "Total occupancy rate reaches")} ${data.occupancyRate}%. ${data.availableBeds} ${t("platformAnalytics.insightOverview1Suffix", "available beds ready for placement.")}`, type: 'positive' as const },
    { id: '2', text: `${data.activeTickets} ${t("platformAnalytics.insightOverview2Suffix", "active maintenance tickets currently in progress.")}`, type: 'neutral' as const },
    { id: '3', text: t("platformAnalytics.insightOverview3", "Room transfer requests and new resident onboarding are running smoothly."), type: 'positive' as const },
    { id: '4', text: t("platformAnalytics.insightOverview4", "Recommended periodic maintenance for building electrical systems."), type: 'neutral' as const },
  ];
}