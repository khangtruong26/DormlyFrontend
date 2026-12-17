// app/(student)/student/residence/invoices/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Receipt, CheckCircle2, Clock, DollarSign, Loader2, CreditCard, Info, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { invoiceService } from '@/services/invoiceService';
import type { InvoiceResponseDto } from '@/types/models';
import { ResidenceTabs } from '../_components/residence-tabs';
import { useLanguage } from '@/i18n/LanguageContext';

export default function StudentInvoicesPage() {
  const { t, language } = useLanguage();
  const [invoices, setInvoices] = useState<InvoiceResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPaymentGuide, setShowPaymentGuide] = useState(false);

  const loadInvoices = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await invoiceService.getMyInvoices();
      setInvoices(data || []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : null) ||
        t('studentResidence.invoices.loadFailed', 'Failed to load invoices');
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const totalDue = invoices
    .filter((inv: any) => inv.status !== 'PAID')
    .reduce((acc, inv: any) => acc + (inv.amount || 0), 0);

  return (
    <div className="space-y-6 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-500">
            {t("studentResidence.invoices.portalLabel", "Residence Billing")}
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[#28241f] sm:text-5xl">
            {t("studentResidence.invoices.title", "My Invoices")}
          </h1>
          <p className="mt-2 text-base text-stone-600">
            {t("studentResidence.invoices.subtitle", "View your dormitory accommodation fees, utility charges, and payment receipts.")}
          </p>
        </div>
        <ResidenceTabs />
      </div>

      {/* Outstanding Summary */}
      <div className="rounded-3xl border border-white/60 bg-white/60 p-6 backdrop-blur-xl shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#c3a26c] text-white shadow-md">
              <DollarSign className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                {t("studentResidence.invoices.outstandingBalance", "Outstanding Balance")}
              </p>
              <h2 className="text-3xl font-bold tabular-nums text-stone-900 mt-0.5">
                {totalDue.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')} VND
              </h2>
            </div>
          </div>

          {totalDue > 0 && (
            <button
              type="button"
              onClick={() => setShowPaymentGuide((prev) => !prev)}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800 transition shadow-md"
            >
              <CreditCard className="h-4 w-4" />
              {t("studentResidence.invoices.paymentInstructions", "Payment Instructions")}
            </button>
          )}
        </div>

        {showPaymentGuide && totalDue > 0 && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-950">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div className="space-y-1.5">
                  <p className="font-semibold">
                    {t("studentResidence.invoices.gatewayDisabledTitle", "Online Payment Gateway Not Yet Enabled")}
                  </p>
                  <p className="text-xs leading-relaxed text-amber-900">
                    {t(
                      "studentResidence.invoices.gatewayDisabledDesc",
                      "Please pay via bank transfer to the Dormitory Management account (include your Student ID and Room Number) or pay in cash at the Management Office. Once verified, staff will mark your invoice as PAID on the system."
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentGuide(false)}
                className="rounded-lg p-1 text-amber-700 hover:bg-amber-100"
                aria-label={t("studentResidence.invoices.close", "Close")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Invoice List */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-stone-800">
          {t("studentResidence.invoices.billingHistory", "Billing History")} ({invoices.length})
        </h3>

        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#c3a26c]" />
            <span>{t("studentResidence.invoices.loading", "Loading your billing statements...")}</span>
          </div>
        ) : invoices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-500 bg-white/40">
            <Receipt className="mx-auto h-8 w-8 text-stone-400 mb-2" />
            <p className="text-sm font-medium">
              {t("studentResidence.invoices.empty", "You currently have no outstanding invoices.")}
            </p>
          </div>
        ) : (
          invoices.map((inv: any) => {
            const isPaid = inv.status === 'PAID';
            return (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/60 bg-white/60 p-5 backdrop-blur-md shadow-sm"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-xl',
                      isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    )}
                  >
                    <Receipt className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-stone-800 text-base">{inv.title}</h4>
                      <span className="text-xs font-mono text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md">
                        {inv.invoiceType || 'ROOM_FEE'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {t("studentResidence.invoices.dueDate", "Due Date")}: <span className="font-medium text-stone-700">{inv.dueDate || t("studentResidence.invoices.endOfMonth", "End of month")}</span> • {inv.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-lg font-bold text-stone-900">
                      {Number(inv.amount || 0).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')} VND
                    </p>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider',
                        isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      )}
                    >
                      {isPaid ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {isPaid ? t("studentResidence.invoices.paid", "PAID") : t("studentResidence.invoices.pending", "PENDING")}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
