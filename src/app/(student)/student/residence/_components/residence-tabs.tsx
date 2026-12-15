// app/(student)/residence/_components/residence-tabs.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Home, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/LanguageContext";

const rawTabs = [
  { keyPath: "studentResidence.tabs.room", defaultLabel: "Room", href: "/student/residence/room", icon: Home },
  { keyPath: "studentResidence.tabs.documents", defaultLabel: "Documents", href: "/student/residence/documents", icon: FileText },
  { keyPath: "studentResidence.tabs.invoices", defaultLabel: "Invoices", href: "/student/residence/invoices", icon: Receipt },
];

export function ResidenceTabs() {
  const pathname = usePathname();
  const { t } = useLanguage();

  return (
    <nav className="flex w-full max-w-full overflow-x-auto shrink-0 gap-1.5 rounded-full border border-white/60 bg-white/34 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.78)] backdrop-blur-xl sm:w-fit [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {rawTabs.map((tab) => {
        const Icon = tab.icon;
        const active =
          pathname === tab.href || pathname?.startsWith(`${tab.href}/`);
        const localizedLabel = t(tab.keyPath, tab.defaultLabel);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition active:scale-[0.98]",
              active
                ? "bg-[#2f2a24] text-stone-50"
                : "text-stone-600 hover:bg-white/58 hover:text-stone-900"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4",
                active ? "text-[#d6bd8a]" : "text-stone-500"
              )}
            />
            {localizedLabel}
          </Link>
        );
      })}
    </nav>
  );
}