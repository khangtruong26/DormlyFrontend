"use client";

import Image from "next/image";
import Link from "next/link";
import { LoginForm } from "./_components/login-form";
import { AuthLanguageSwitcher } from "../_components/AuthLanguageSwitcher";
import { useLanguage } from "@/i18n/LanguageContext";

export default function LoginPage() {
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
              {t("auth.loginTitle", "Welcome back")}
            </h2>
            <p className="mt-1 text-center text-sm text-gray-500 lg:text-left">
              {t("auth.loginSubtitle", "Sign in to access your Dormly residence management portal.")}
            </p>
          </header>

          <LoginForm />

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t("common.or", "OR")}
            </span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-gray-600">
            <p>
              {t("auth.dontHaveAccount", "Don't have an account?")}{" "}
              <Link
                href="/register"
                className="font-semibold text-[#9d7443] underline-offset-4 transition hover:underline"
              >
                {t("auth.registerNow", "Register here")}
              </Link>
            </p>
            <p>
              <Link
                href="/forget-password"
                className="font-semibold text-gray-500 underline-offset-4 transition hover:text-gray-900 hover:underline"
              >
                {t("auth.forgotPassword", "Forgot password?")}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}