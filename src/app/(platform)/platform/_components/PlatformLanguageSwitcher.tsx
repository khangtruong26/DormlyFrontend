"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/LanguageContext";
import { LANGUAGES, type LanguageCode, type LanguageOption } from "@/i18n/types";

export function PlatformLanguageSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentOption = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const handleSelect = (lang: LanguageOption) => {
    setLanguage(lang.code as LanguageCode);
    setIsOpen(false);
  };

  if (!mounted) {
    return <div className="h-10 w-28 rounded-full border border-white/45 bg-white/28" />;
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t("common.selectLanguage", "Select Language")}
        aria-expanded={isOpen}
        className="flex h-10 items-center gap-2 rounded-full border border-white/55 bg-white/40 px-3.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:bg-white/70 active:scale-[0.98]"
      >
        <Globe className="h-4 w-4 shrink-0 text-[#9d7443]" />
        <span className="whitespace-nowrap">{currentOption.name}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-stone-500 transition-transform duration-200",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-stone-200/80 bg-[#f9f6f0]/95 p-1 shadow-xl backdrop-blur-xl">
          {LANGUAGES.map((lang) => {
            const selected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition",
                  selected
                    ? "bg-[#c3a26c]/15 font-semibold text-[#8f6d38]"
                    : "font-medium text-stone-700 hover:bg-stone-100/80"
                )}
              >
                <span className="whitespace-nowrap">{lang.name}</span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#9d7443]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
