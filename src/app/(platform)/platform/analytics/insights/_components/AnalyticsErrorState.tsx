"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

interface AnalyticsErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function AnalyticsErrorState({
  message,
  onRetry,
}: AnalyticsErrorStateProps) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-16 text-center backdrop-blur-sm">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
        <AlertCircle className="h-6 w-6" />
      </div>
      <p className="text-sm font-semibold text-rose-900">
        {t("platformAnalytics.failedToLoadAnalytics", "Failed to load analytics data")}
      </p>
      <p className="mt-1 max-w-md text-xs text-rose-700">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        {t("platformAnalytics.retry", "Retry")}
      </button>
    </div>
  );
}
