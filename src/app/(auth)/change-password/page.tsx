// app/(auth)/change-password/page.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangePasswordForm } from "./components/change-password-form";
import { AuthLanguageSwitcher } from "../_components/AuthLanguageSwitcher";
import { useLanguage } from "@/i18n/LanguageContext";

export default function ChangePasswordPage() {
  const { t } = useLanguage();
  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-stone-950 text-stone-950">
      <img
        src="/background.gif"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        aria-hidden
      />

      <div className="absolute left-6 top-6 z-20 hidden lg:block">
        <Image
          src="/logo_black.png"
          alt="Dormly"
          width={120}
          height={48}
          className="h-12 w-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.32)]"
          priority
        />
      </div>

      <div className="absolute right-6 top-6 z-20">
        <AuthLanguageSwitcher />
      </div>

      <section className="relative z-10 flex min-h-[100dvh] items-center justify-center p-6 pt-20 lg:pt-6 lg:ml-auto lg:w-[42%]">
        <div className="relative w-full max-w-[520px] rounded-[32px] bg-white/80 p-8 shadow-2xl backdrop-blur-sm">
          <header className="mb-8">
            <div className="mb-4 flex justify-center lg:hidden">
              <Image
                src="/logo_black.png"
                alt="Dormly"
                width={96}
                height={38}
                className="object-contain"
              />
            </div>

            <h2 className="mt-2 text-center text-3xl font-semibold tracking-tight text-gray-900 lg:text-left">
              {t("authPages.change.title", "Change Password")}
            </h2>
            <p className="mt-1 text-center text-sm text-gray-500 lg:text-left">
              {t("authPages.change.subtitle", "Update your account password securely")}
            </p>
          </header>

          <ChangePasswordForm />

          <div className="my-8 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-sm uppercase tracking-wide text-gray-400">
              {t("common.or", "or")}
            </span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          <p className="text-center text-sm text-gray-600">
            {t("authPages.change.rememberPassword", "Remember your password?")}{" "}
            <Link
              href="/login"
              className="font-semibold text-[#9d7443] underline-offset-4 transition hover:underline"
            >
              {t("authPages.change.backToSignIn", "Back to Sign in")}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}