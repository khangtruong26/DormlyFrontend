// app/(student)/home/_components/community-highlights.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Calendar, Megaphone, ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { announcementService } from "@/services/announcementService";
import type { AnnouncementResponseDto } from "@/types/models";
import { useLanguage } from "@/i18n/LanguageContext";

function formatAnnouncementDate(raw?: string, locale = "en-US"): string {
  if (!raw) return "";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString(locale, {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function priorityBadgeClass(priority?: string): string {
  const normalized = (priority || "NORMAL").toUpperCase();
  if (normalized === "URGENT") return "bg-rose-100 text-rose-800 border-rose-200";
  if (normalized === "IMPORTANT") return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-stone-100 text-stone-700 border-stone-200";
}

export function CommunityHighlights() {
  const { t, language } = useLanguage();
  const [announcements, setAnnouncements] = useState<AnnouncementResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnnouncements = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await announcementService.getAll();
      const sorted = [...(data || [])].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setAnnouncements(sorted.slice(0, 4));
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : null) ||
        t("studentHome.loadAnnouncementsError", "Unable to load announcements.");
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  return (
    <div className="rounded-[1.75rem] border border-white/50 bg-white/70 p-5 shadow-lg backdrop-blur-md sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-stone-800">
            {t("studentHome.announcementsEyebrow", "Residence Announcements")}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
            {t("studentHome.announcementsTitle", "Latest updates from management.")}
          </h2>
        </div>
        <Link
          href="/student/community/feed"
          className="inline-flex items-center gap-2 rounded-full border border-stone-400 bg-white px-4 py-2 text-sm font-semibold text-stone-700 shadow-sm transition hover:bg-stone-100 active:scale-[0.98]"
        >
          {t("studentHome.viewAll", "View all")}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-6 flex items-center justify-center gap-2 py-12 text-sm text-stone-500">
          <Loader2 className="h-5 w-5 animate-spin text-[#c3a26c]" />
          <span>{t("studentHome.loadingAnnouncements", "Loading announcements...")}</span>
        </div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
          <p className="text-sm font-medium text-rose-800">{error}</p>
          <button
            type="button"
            onClick={loadAnnouncements}
            className="mt-3 rounded-xl bg-stone-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
          >
            {t("studentHome.retry", "Retry")}
          </button>
        </div>
      ) : announcements.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white/60 py-12 text-center text-stone-500">
          <Megaphone className="mx-auto mb-2 h-7 w-7 text-stone-400" />
          <p className="text-sm font-medium">
            {t("studentHome.noAnnouncements", "No announcements have been posted yet.")}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {announcements.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${priorityBadgeClass(
                      item.priority
                    )}`}
                  >
                    {item.priority || "NORMAL"}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-stone-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatAnnouncementDate(item.createdAt, language === "vi" ? "vi-VN" : "en-US")}
                  </span>
                </div>
                <h3 className="text-base font-bold text-stone-900 line-clamp-1">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600 line-clamp-3">
                  {item.content}
                </p>
              </div>
              {item.author && (
                <p className="mt-3 border-t border-stone-100 pt-2.5 text-xs font-medium text-stone-500">
                  {t("studentHome.postedBy", "Posted by")} {item.author}
                </p>
              )}
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
