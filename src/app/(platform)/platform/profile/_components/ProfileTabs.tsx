// app/(platform)/platform/profile/_components/ProfileTabs.tsx
'use client';

import { cn } from '@/lib/utils';
import { User, Shield, Activity } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

export type TabType = 'info' | 'security' | 'activity';

interface ProfileTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  showActivity?: boolean;
}

export function ProfileTabs({ activeTab, onTabChange, showActivity = true }: ProfileTabsProps) {
  const { t } = useLanguage();

  const tabs = [
    { id: 'info' as const, label: t('platformProfile.tabPersonalInfo', 'Personal Info'), icon: User },
    { id: 'security' as const, label: t('platformProfile.tabSecurity', 'Security'), icon: Shield },
    ...(showActivity
      ? [{ id: 'activity' as const, label: t('platformProfile.tabActivityLog', 'Activity Log'), icon: Activity }]
      : []),
  ];

  return (
    <div className="flex gap-1 border-b border-white/40 mb-6">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "group flex items-center gap-2 px-5 py-3 text-sm font-medium transition-all",
              isActive
                ? "border-b-2 border-[#c3a26c] text-[#c3a26c]"
                : "text-stone-500 hover:text-stone-700"
            )}
          >
            <Icon className={cn(
              "h-4 w-4 transition",
              isActive ? "text-[#c3a26c]" : "text-stone-400 group-hover:text-stone-500"
            )} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}