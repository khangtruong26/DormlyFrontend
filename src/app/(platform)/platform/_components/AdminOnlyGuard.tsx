"use client";

import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuth } from "@/app/(auth)/context/auth-context";
import { getSessionRoleFlags, normalizeRoleNames } from "@/lib/roleUtils";
import { useLanguage } from "@/i18n/LanguageContext";

export function AdminOnlyGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();

  const roles = user?.roles?.length
    ? normalizeRoleNames(user.roles)
    : getSessionRoleFlags().roles;

  const isAdmin = roles.includes("ADMIN");
  const isManagerOnly =
    roles.includes("MANAGER") &&
    !roles.includes("ADMIN") &&
    !roles.includes("STAFF");

  if (loading && !roles.length) {
    return null;
  }

  if (!isAdmin) {
    const backHref = isManagerOnly
      ? "/platform/analytics/insights"
      : "/platform/dashboard";

    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white/80 p-8 text-center shadow-lg backdrop-blur-md">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-semibold text-stone-900">
            {t("platformShell.accessDenied", "Admin Access Required")}
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            {t(
              "platformShell.adminOnlyDesc",
              "You do not have permission to view this page. Only system administrators can access this area."
            )}
          </p>
          <Link
            href={backHref}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-stone-800"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("platformShell.backToDashboard", "Back to Dashboard")}
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
