'use client';

import { ActivityItem } from '../_types/types';
import { useLanguage } from '@/i18n/LanguageContext';

interface RecentActivityProps {
  items: ActivityItem[];
}

export function RecentActivity({ items }: RecentActivityProps) {
  const { t } = useLanguage();

  return (
    <div className="rounded-2xl border border-white/40 bg-white/30 backdrop-blur-sm p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-stone-600 mb-4">
        {t('platform.recentActivity', 'Recent Activity')}
      </p>
      <div className="divide-y divide-stone-200">
        {items.map((item) => (
          <div key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-stone-800 leading-snug break-words">{item.title}</p>
              <p className="text-xs text-stone-500 mt-1 leading-snug break-words">{item.meta}</p>
            </div>
            <span className="text-xs font-medium text-stone-400 shrink-0 whitespace-nowrap pt-0.5">
              {item.time}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}