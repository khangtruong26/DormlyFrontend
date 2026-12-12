// app/(platform)/analytics/insights/page.tsx
'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/_components/ui/tabs';
import { OverviewTab } from './_components/OverviewTab';
import { ResidentsTab } from './_components/ResidentsTab';
import { OperationsTab } from './_components/OperationsTab';
import { PerformanceTab } from './_components/PerformanceTab';
import { IncidentKpisTab } from './_components/IncidentKpisTab';
import { DateRangeFilter } from './_components/DateRangeFilter';
import { DateRange } from './_components/types';
import { BarChart3 } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/app/(auth)/context/auth-context';
import { useTicketMetrics } from '../../operations/tickets/hooks/useTicketMetrics';
import { TicketMetricsView } from '../../operations/tickets/_components/TicketMetricsView';

function InsightsPageContent() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [dateRange, setDateRange] = useState<DateRange>({
    from: new Date(new Date().getFullYear(), new Date().getMonth() - 6, 1),
    to: new Date(),
  });

  const isManagerOnly = useMemo(() => {
    const normalized = (user?.roles || []).map((r) =>
      r.replace(/^ROLE_/i, '').toUpperCase()
    );
    return (
      normalized.includes('MANAGER') &&
      !normalized.includes('ADMIN') &&
      !normalized.includes('STAFF')
    );
  }, [user?.roles]);

  const ticketMetrics = useTicketMetrics(activeTab === 'ticket-kpis', {
    canViewRecords: !isManagerOnly,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-[calc(100dvh-8rem)] overflow-hidden rounded-[2rem] border border-white/55 bg-[#ebe4d8] text-[#26231f] shadow-[0_30px_80px_-55px_rgba(38,35,31,0.72)]"
    >
      {/* Background gradients */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(255,255,255,0.9),transparent_28%),radial-gradient(circle_at_58%_42%,rgba(194,160,107,0.3),transparent_24%),radial-gradient(circle_at_88%_18%,rgba(87,75,59,0.2),transparent_26%),linear-gradient(135deg,rgba(255,255,255,0.54),rgba(150,137,116,0.24))]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,rgba(67,59,49,0.24),rgba(232,224,211,0.04),transparent)]" />
      <div className="pointer-events-none absolute -left-20 top-24 h-72 w-72 rounded-full bg-white/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-10 h-96 w-96 rounded-full bg-[#9b7a4a]/16 blur-3xl" />

      <div className="relative p-4 sm:p-6 2xl:p-7">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/34 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-stone-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-xl">
              <BarChart3 className="h-3.5 w-3.5" />
              {t("platform.analytics", "Analytics Intelligence")}
            </div>
            <h1 className="text-3xl font-semibold leading-[1.02] tracking-tight text-[#28241f] md:text-4xl lg:text-5xl">
              {t("platform.operationalInsights", "Operational Insights")}
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              {t("platform.insightsDesc", "Real-time intelligence for residence operations and management.")}
            </p>
          </div>
          {/* Global Filter */}
          <DateRangeFilter dateRange={dateRange} onChange={setDateRange} />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6 inline-flex h-auto w-full flex-wrap justify-start gap-2 rounded-xl bg-white/40 p-1 backdrop-blur-sm">
            <TabsTrigger
              value="overview"
              className="rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#c3a26c] data-[state=active]:text-white data-[state=active]:shadow-sm"
            >
              {t("platform.operationalInsights", "Overview")}
            </TabsTrigger>
            <TabsTrigger
              value="residents"
              className="rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#c3a26c] data-[state=active]:text-white data-[state=active]:shadow-sm"
            >
              {t("platform.residents", "Residents")}
            </TabsTrigger>
            <TabsTrigger
              value="operations"
              className="rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#c3a26c] data-[state=active]:text-white data-[state=active]:shadow-sm"
            >
              {t("platform.liveOperations", "Operations")}
            </TabsTrigger>
            <TabsTrigger
              value="ticket-kpis"
              className="rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#c3a26c] data-[state=active]:text-white data-[state=active]:shadow-sm"
            >
              Ticket KPIs
            </TabsTrigger>
            <TabsTrigger
              value="incidents"
              className="rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#c3a26c] data-[state=active]:text-white data-[state=active]:shadow-sm"
            >
              Incident KPIs
            </TabsTrigger>
            <TabsTrigger
              value="performance"
              className="rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#c3a26c] data-[state=active]:text-white data-[state=active]:shadow-sm"
            >
              {t("platform.commandCenter", "Performance")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-0">
            <OverviewTab dateRange={dateRange} />
          </TabsContent>

          <TabsContent value="residents" className="mt-0">
            <ResidentsTab />
          </TabsContent>

          <TabsContent value="operations" className="mt-0">
            <OperationsTab />
          </TabsContent>

          <TabsContent value="ticket-kpis" className="mt-0">
            <TicketMetricsView
              params={ticketMetrics.params}
              onUpdateFilters={ticketMetrics.updateFilters}
              selectedMetric={ticketMetrics.selectedMetric}
              onSelectMetric={ticketMetrics.setSelectedMetric}
              metrics={ticketMetrics.metrics}
              records={ticketMetrics.records}
              recordsPage={ticketMetrics.recordsPage}
              recordsTotalPages={ticketMetrics.recordsTotalPages}
              onRecordsPageChange={ticketMetrics.setRecordsPage}
              canViewRecords={!isManagerOnly}
              loading={ticketMetrics.loading}
              recordsLoading={ticketMetrics.recordsLoading}
              error={ticketMetrics.error}
              onRefresh={ticketMetrics.refetch}
            />
          </TabsContent>

          <TabsContent value="incidents" className="mt-0">
            <IncidentKpisTab canViewRecords={!isManagerOnly} />
          </TabsContent>

          <TabsContent value="performance" className="mt-0">
            <PerformanceTab />
          </TabsContent>
        </Tabs>
      </div>
    </motion.div>
  );
}

export default function InsightsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-stone-500">Đang tải...</div>}>
      <InsightsPageContent />
    </Suspense>
  );
}
