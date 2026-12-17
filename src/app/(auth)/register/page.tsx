// app/(auth)/register/page.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { RegisterForm } from "./_components/register-form";
import { AuthLanguageSwitcher } from "../_components/AuthLanguageSwitcher";
import { useLanguage } from "@/i18n/LanguageContext";

export default function RegisterPage() {
  const { t } = useLanguage();

  return (
    <main className="relative min-h-[100dvh] overflow-y-auto bg-stone-950 text-stone-950">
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

      <section className="relative z-10 flex min-h-[100dvh] items-center justify-center p-6 pt-20 lg:pt-6 lg:ml-auto lg:w-[55%]">
        <div className="relative w-full max-w-[840px] max-h-[90vh] overflow-y-auto rounded-[32px] bg-white/85 p-8 shadow-2xl backdrop-blur-sm">
          <header className="mb-6">
            <div className="mb-4 flex justify-center lg:hidden">
              <Image
                src="/logo_black.png"
                alt="Dormly"
                width={96}
                height={38}
                className="object-contain"
              />
            </div>

            <h2 className="text-center text-3xl font-semibold tracking-tight text-gray-900 lg:text-left">
              {t("auth.registerTitle", "Student Residence Registration")}
            </h2>

            <p className="mt-1 text-center text-sm text-gray-500 lg:text-left">
              {t("auth.registerSubtitle", "Complete your profile to request dorm room allocation.")}
            </p>
          </header>

          <RegisterForm />

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("common.or", "OR")}
            </span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          <p className="text-center text-sm text-gray-600">
            {t("auth.alreadyHaveAccount", "Already registered?")}{" "}
            <Link
              href="/login"
              className="font-semibold text-[#9d7443] underline-offset-4 transition hover:underline"
            >
              {t("auth.backToLogin", "Sign in")}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}