"use client";

import { useState, useEffect, useRef } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/LanguageContext";
import { LANGUAGES, type LanguageCode, type LanguageOption } from "@/i18n/types";

export function LandingLanguageSwitcher() {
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
    return <div className="h-8 w-16 sm:w-28 rounded-full bg-white/30" />;
  }

  return (
    <div className="relative shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t("common.selectLanguage", "Select Language")}
        aria-expanded={isOpen}
        className="flex h-8 items-center gap-1.5 rounded-full border border-stone-300 bg-white/75 px-2.5 sm:px-3 text-xs font-semibold text-stone-800 shadow-sm backdrop-blur-md transition hover:bg-white active:scale-[0.98]"
      >
        <Globe className="h-3.5 w-3.5 shrink-0 text-[#9d7443]" />
        <span className="whitespace-nowrap sm:hidden uppercase">{currentOption.code}</span>
        <span className="hidden whitespace-nowrap sm:inline">{currentOption.name}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-stone-500 transition-transform",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-stone-200 bg-white/95 py-1.5 shadow-xl backdrop-blur-xl">
          {LANGUAGES.map((lang) => {
            const selected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang)}
                className={cn(
                  "flex w-full items-center gap-2.5 px-3 py-2 text-xs transition hover:bg-stone-100",
                  selected
                    ? "bg-amber-50/80 font-semibold text-[#9d7443]"
                    : "font-medium text-stone-700"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-5 w-7 shrink-0 items-center justify-center rounded-md text-[10px] font-bold uppercase tracking-wider",
                    selected
                      ? "bg-[#2f2a24] text-[#d6bd8a]"
                      : "bg-stone-200/80 text-stone-600"
                  )}
                >
                  {lang.code}
                </span>
                <span className="flex-1 text-left whitespace-nowrap">{lang.name}</span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#9d7443]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
