// app/(student)/profile/_components/academic-info.tsx
"use client";

import { GraduationCap, CheckCircle } from "lucide-react";
import type { Student } from "./types";
import { useLanguage } from "@/i18n/LanguageContext";

interface AcademicInfoProps {
  student: Student;
}

export function AcademicInfo({ student }: AcademicInfoProps) {
  const { t, language } = useLanguage();

  const getAcademicYearLabel = (year: string) => {
    const n = parseInt(year);
    if (language === 'vi') {
      return `Năm thứ ${n || 1}`;
    }
    const suffix = n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
    return `${n || 1}${suffix} Year`;
  };

  return (
    <div className="rounded-xl border-2 border-stone-300/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-[#9d7443]" />
          <h3 className="text-lg font-bold text-stone-900">{t("studentProfile.academic.title", "Academic Information")}</h3>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-xs font-medium text-emerald-700">{t("studentProfile.academic.verifiedByAdmin", "Verified by Admin")}</span>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-stone-500 mb-1">{t("studentProfile.academic.faculty", "Faculty")}</p>
          <p className="text-base font-medium text-stone-900">{student.faculty || "Information Technology"}</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-stone-500 mb-1">{t("studentProfile.academic.major", "Major / Program")}</p>
          <p className="text-base font-medium text-stone-900">{student.major || "Computer Science"}</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-stone-500 mb-1">{t("studentProfile.academic.academicYear", "Academic Year")}</p>
          <p className="text-base font-medium text-stone-900">{getAcademicYearLabel(student.academicYear)}</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-stone-500 mb-1">{t("studentProfile.academic.studentStatus", "Student Status")}</p>
          <div className="mt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-sm font-medium text-white shadow-sm">
              <div className="h-2 w-2 rounded-full bg-white animate-pulse" />
              {t("studentProfile.academic.active", "Active")}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-xl bg-stone-50 p-4">
        <p className="text-xs text-stone-500">
          {t("studentProfile.academic.syncNote", "Academic information is synchronized with university systems. Contact Academic Office for updates.")}
        </p>
      </div>
    </div>
  );
}