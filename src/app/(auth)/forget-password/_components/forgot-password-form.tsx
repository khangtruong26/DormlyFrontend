// app/(auth)/forget-password/components/forgot-password-form.tsx
"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { authService } from "@/services/authService";
import { requestCodeService } from "@/services/requestCodeService";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle,
  ArrowLeft,
  EyeOff,
  Eye,
} from "lucide-react";

type Step = "email" | "otp" | "reset";

function getErrorMessage(error: unknown, fallback: string) {
  const axiosMessage = (
    error as { response?: { data?: { message?: string } } }
  )?.response?.data?.message;
  if (axiosMessage) return axiosMessage;
  if (error instanceof Error && error.message) return error.message;

  return fallback;
}

export function ForgotPasswordForm() {
  const { t } = useLanguage();
  const [step, setStep] = useState<Step>("email");

  const emailSchema = useMemo(
    () =>
      z.object({
        email: z.string().email(t("authPages.forgot.invalidEmail", "Please enter a valid email address.")),
      }),
    [t]
  );

  const otpSchema = useMemo(
    () =>
      z.object({
        otp: z.string().length(6, t("authPages.forgot.otpLength", "OTP must be 6 digits.")),
      }),
    [t]
  );

  const resetPasswordSchema = useMemo(
    () =>
      z
        .object({
          newPassword: z
            .string()
            .min(6, t("authPages.forgot.passwordMin", "Password must be at least 6 characters.")),
          confirmPassword: z
            .string()
            .min(6, t("authPages.forgot.confirmPasswordMin", "Please confirm your password.")),
        })
        .refine((data) => data.newPassword === data.confirmPassword, {
          message: t("authPages.forgot.passwordsMismatch", "Passwords don't match."),
          path: ["confirmPassword"],
        }),
    [t]
  );

  type EmailFormValues = z.infer<typeof emailSchema>;
  type OtpFormValues = z.infer<typeof otpSchema>;
  type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");

  const [bannerError, setBannerError] = useState<
    string | null
  >(null);

  const [bannerSuccess, setBannerSuccess] = useState<
    string | null
  >(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [countdown, setCountdown] = useState(0);

  const [showNewPassword, setShowNewPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  // Email Form
  const {
    register: registerEmail,
    handleSubmit: handleEmailSubmit,
    formState: { errors: emailErrors },
  } = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
  });

  // OTP Form
  const {
    register: registerOtp,
    handleSubmit: handleOtpSubmit,
    formState: { errors: otpErrors },
  } = useForm<OtpFormValues>({
    resolver: zodResolver(otpSchema),
  });

  // Reset Form
  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    formState: { errors: resetErrors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  // Countdown
  const startCountdown = (seconds: number) => {
    setCountdown(seconds);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);

          return 0;
        }

        return prev - 1;
      });
    }, 1000);
  };

  // Step 1
  const onSendOtp = async (
    values: EmailFormValues
  ) => {
    setBannerError(null);
    setBannerSuccess(null);
    setIsSubmitting(true);

    try {
      await requestCodeService.sendForgotPasswordCode(values.email);

      setEmail(values.email);

      const successMsg = `${t("authPages.forgot.otpSentPrefix", "Verification code sent to")} ${values.email}`;
      setBannerSuccess(successMsg);
      toast.success(successMsg);

      setStep("otp");

      startCountdown(60);
    } catch (error: unknown) {
      const msg = getErrorMessage(error, t("authPages.forgot.genericError", "Something went wrong. Please try again."));
      setBannerError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2
  const onVerifyOtp = async (
    values: OtpFormValues
  ) => {
    setBannerError(null);
    setBannerSuccess(null);
    setOtpCode(values.otp.trim());
    setBannerSuccess(t("authPages.forgot.codeCaptured", "Code captured. Enter your new password to complete reset."));
    setStep("reset");
  };

  // Step 3
  const onResetPassword = async (
    values: ResetPasswordFormValues
  ) => {
    setBannerError(null);
    setBannerSuccess(null);
    setIsSubmitting(true);

    try {
      await authService.forgotPassword({
        email,
        code: otpCode,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });

      const successMsg = t("authPages.forgot.resetSuccess", "Password reset successful. Redirecting...");
      setBannerSuccess(successMsg);
      toast.success(successMsg);

      setTimeout(() => {
        window.location.href = "/login";
      }, 1800);
    } catch (error: unknown) {
      const msg = getErrorMessage(error, t("authPages.forgot.genericError", "Something went wrong. Please try again."));
      setBannerError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Resend
  const onResendOtp = async () => {
    if (countdown > 0) return;

    setBannerError(null);

    try {
      await requestCodeService.sendForgotPasswordCode(email);

      const successMsg = `${t("authPages.forgot.newOtpSentPrefix", "New verification code sent to")} ${email}`;
      setBannerSuccess(successMsg);
      toast.success(successMsg);

      startCountdown(60);
    } catch (error: unknown) {
      const msg = getErrorMessage(error, t("authPages.forgot.genericError", "Something went wrong. Please try again."));
      setBannerError(msg);
      toast.error(msg);
    }
  };

  // Back
  const goBack = () => {
    setBannerError(null);
    setBannerSuccess(null);

    if (step === "otp") {
      setStep("email");
    }

    if (step === "reset") {
      setStep("otp");
    }
  };

  const inputClass = (hasError: boolean) =>
    `h-14 w-full rounded-[1.35rem] border bg-white pl-12 pr-4 text-sm font-medium text-stone-950 shadow-[0_18px_56px_-34px_rgba(28,25,23,0.92)] outline-none transition placeholder:text-stone-400 ${
      hasError
        ? "border-red-400 focus:border-red-500"
        : "border-stone-950/15 focus:border-stone-950/45"
    }`;

  return (
    <div className="space-y-4">
      {/* Error */}
      {bannerError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-900/15 bg-red-50/80 p-4">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-red-700"
            strokeWidth={1.5}
          />

          <p className="text-sm text-red-800">
            {bannerError}
          </p>
        </div>
      )}

      {/* Success */}
      {bannerSuccess && (
        <div className="flex items-start gap-3 rounded-2xl border border-green-900/15 bg-green-50/80 p-4">
          <CheckCircle
            className="mt-0.5 size-4 shrink-0 text-green-700"
            strokeWidth={1.5}
          />

          <p className="text-sm text-green-800">
            {bannerSuccess}
          </p>
        </div>
      )}

      {/* EMAIL STEP */}
      {step === "email" && (
        <form
          onSubmit={handleEmailSubmit(onSendOtp)}
          className="space-y-4"
        >
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-stone-900">
              {t("authPages.forgot.emailLabel", "Email address")}
            </label>

            <div className="relative">
              <Mail
                className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone-400"
                strokeWidth={1.5}
              />

              <input
                {...registerEmail("email")}
                type="email"
                placeholder={t("authPages.forgot.emailPlaceholder", "student@dormly.edu")}
                className={inputClass(
                  Boolean(emailErrors.email)
                )}
              />
            </div>

            {emailErrors.email && (
              <p className="text-xs text-red-700">
                {emailErrors.email.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="group flex h-14 w-full items-center justify-center gap-2 rounded-full bg-stone-950 px-5 text-sm font-semibold text-white shadow-[0_28px_80px_-34px_rgba(0,0,0,0.92)] transition hover:bg-stone-800 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2
                  className="size-4 animate-spin"
                  strokeWidth={1.5}
                />
                {t("authPages.forgot.sendingCode", "Sending code")}
              </>
            ) : (
              <>
                {t("authPages.forgot.sendCode", "Send verification code")}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  strokeWidth={1.5}
                />
              </>
            )}
          </button>
        </form>
      )}

      {/* OTP STEP */}
      {step === "otp" && (
        <form
          onSubmit={handleOtpSubmit(onVerifyOtp)}
          className="space-y-4"
        >
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-stone-900">
              {t("authPages.forgot.verificationCode", "Verification code")}
            </label>

            <input
              {...registerOtp("otp")}
              type="text"
              maxLength={6}
              placeholder="123456"
              className={`h-14 w-full rounded-[1.35rem] border bg-white px-4 text-center text-lg font-semibold tracking-[0.35em] text-stone-950 shadow-[0_18px_56px_-34px_rgba(28,25,23,0.92)] outline-none transition ${
                otpErrors.otp
                  ? "border-red-400 focus:border-red-500"
                  : "border-stone-950/15 focus:border-stone-950/45"
              }`}
            />

            {otpErrors.otp && (
              <p className="text-xs text-red-700">
                {otpErrors.otp.message}
              </p>
            )}

            <p className="text-xs text-stone-500">
              {t("authPages.forgot.codeSentTo", "We sent a code to")}{" "}
              <span className="font-semibold text-stone-700">
                {email}
              </span>
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={goBack}
              className="flex h-14 items-center justify-center gap-2 rounded-full border border-stone-200 bg-white px-5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <ArrowLeft
                className="size-4"
                strokeWidth={1.5}
              />
              {t("authPages.forgot.back", "Back")}
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="group flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-stone-950 px-5 text-sm font-semibold text-white shadow-[0_28px_80px_-34px_rgba(0,0,0,0.92)] transition hover:bg-stone-800 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    strokeWidth={1.5}
                  />
                  {t("authPages.forgot.verifying", "Verifying")}
                </>
              ) : (
                <>
                  {t("authPages.forgot.verifyCode", "Verify code")}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1"
                    strokeWidth={1.5}
                  />
                </>
              )}
            </button>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={onResendOtp}
              disabled={countdown > 0}
              className="text-sm font-medium text-blue-600 transition hover:text-blue-700 disabled:text-stone-400"
            >
              {countdown > 0
                ? `${t("authPages.forgot.resendIn", "Resend code in")} ${countdown}s`
                : t("authPages.forgot.resendCode", "Resend code")}
            </button>
          </div>
        </form>
      )}

      {/* RESET STEP */}
      {step === "reset" && (
        <form
          onSubmit={handleResetSubmit(onResetPassword)}
          className="space-y-4"
        >
          {/* New Password */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-stone-900">
              {t("authPages.forgot.newPassword", "New password")}
            </label>

            <div className="relative">
              <Lock
                className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone-400"
                strokeWidth={1.5}
              />

              <input
                {...registerReset("newPassword")}
                type={
                  showNewPassword ? "text" : "password"
                }
                placeholder={t("authPages.forgot.newPasswordPlaceholder", "Enter new password")}
                className={`${inputClass(
                  Boolean(resetErrors.newPassword)
                )} pr-11`}
              />

              <button
                type="button"
                onClick={() =>
                  setShowNewPassword((prev) => !prev)
                }
                className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-950/5"
              >
                {showNewPassword ? (
                  <EyeOff
                    className="size-4"
                    strokeWidth={1.5}
                  />
                ) : (
                  <Eye
                    className="size-4"
                    strokeWidth={1.5}
                  />
                )}
              </button>
            </div>

            {resetErrors.newPassword && (
              <p className="text-xs text-red-700">
                {resetErrors.newPassword.message}
              </p>
            )}
          </div>

          {/* Confirm */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-stone-900">
              {t("authPages.forgot.confirmPassword", "Confirm password")}
            </label>

            <div className="relative">
              <Lock
                className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone-400"
                strokeWidth={1.5}
              />

              <input
                {...registerReset("confirmPassword")}
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                placeholder={t("authPages.forgot.confirmPasswordPlaceholder", "Confirm password")}
                className={`${inputClass(
                  Boolean(resetErrors.confirmPassword)
                )} pr-11`}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(
                    (prev) => !prev
                  )
                }
                className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-950/5"
              >
                {showConfirmPassword ? (
                  <EyeOff
                    className="size-4"
                    strokeWidth={1.5}
                  />
                ) : (
                  <Eye
                    className="size-4"
                    strokeWidth={1.5}
                  />
                )}
              </button>
            </div>

            {resetErrors.confirmPassword && (
              <p className="text-xs text-red-700">
                {
                  resetErrors.confirmPassword
                    .message
                }
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={goBack}
              className="flex h-14 items-center justify-center gap-2 rounded-full border border-stone-200 bg-white px-5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <ArrowLeft
                className="size-4"
                strokeWidth={1.5}
              />
              {t("authPages.forgot.back", "Back")}
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="group flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-stone-950 px-5 text-sm font-semibold text-white shadow-[0_28px_80px_-34px_rgba(0,0,0,0.92)] transition hover:bg-stone-800 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    strokeWidth={1.5}
                  />
                  {t("authPages.forgot.resetting", "Resetting")}
                </>
              ) : (
                <>
                  {t("authPages.forgot.resetPassword", "Reset password")}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1"
                    strokeWidth={1.5}
                  />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}