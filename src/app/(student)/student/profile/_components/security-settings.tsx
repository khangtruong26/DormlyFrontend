// app/(student)/profile/_components/security-settings.tsx
"use client";

import { useState } from "react";
import { Shield, Lock, Eye, EyeOff, Loader2, KeyRound } from "lucide-react";
import { userService } from "@/services/userService";
import type { UserResponseDto } from "@/types/models";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";

interface SecuritySettingsProps {
  user?: UserResponseDto | null;
}

export function SecuritySettings({ user }: SecuritySettingsProps) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpen = () => {
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) {
      toast.error(t("studentProfile.security.userNotFound", "User details not found!"));
      return;
    }
    if (newPassword.length < 6) {
      toast.error(t("studentProfile.security.minLength", "New password must be at least 6 characters!"));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("studentProfile.security.mismatch", "New password confirmation does not match!"));
      return;
    }

    setIsSubmitting(true);
    try {
      await userService.updatePassword(user.id, {
        oldPassword,
        newPassword,
        confirmPassword,
      });
      toast.success(t("studentProfile.security.success", "Account password updated successfully!"));
      setIsOpen(false);
    } catch (err: any) {
      console.error("Failed to update password:", err);
      toast.error(err?.response?.data?.message || t("studentProfile.security.failed", "Failed to update password. Please check your old password!"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border-2 border-stone-300/80 bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <Shield className="h-5 w-5 text-[#9d7443]" />
        <h3 className="text-lg font-bold text-stone-900">{t("studentProfile.security.title", "Security & Credentials")}</h3>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-stone-200 p-4 transition hover:border-[#9d7443]/30 hover:bg-stone-50/50">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#9d7443]/15 text-[#9d7443]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-stone-900">{t("studentProfile.security.changePasswordTitle", "Change Account Password")}</p>
            <p className="mt-0.5 text-xs text-stone-500">{t("studentProfile.security.changePasswordDesc", "Update your login password regularly to keep your account secure")}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleOpen}
          className="rounded-xl bg-[#9d7443] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#856035] transition"
        >
          {t("studentProfile.security.changePasswordBtn", "Change Password")}
        </button>
      </div>

      {/* Change Password Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-lg text-stone-900 flex items-center gap-2">
                <Lock className="h-5 w-5 text-[#9d7443]" />
                {t("studentProfile.security.modalTitle", "Change Password")}
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {t("studentProfile.security.currentPassword", "Current Password")} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showOld ? "text" : "password"}
                    required
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 p-2.5 pr-10 text-sm focus:border-[#9d7443] focus:outline-none"
                    placeholder={t("studentProfile.security.currentPasswordPlaceholder", "Enter current password...")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowOld(!showOld)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  >
                    {showOld ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {t("studentProfile.security.newPassword", "New Password")} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNew ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 p-2.5 pr-10 text-sm focus:border-[#9d7443] focus:outline-none"
                    placeholder={t("studentProfile.security.newPasswordPlaceholder", "Enter new password...")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {t("studentProfile.security.confirmPassword", "Confirm New Password")} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 p-2.5 text-sm focus:border-[#9d7443] focus:outline-none"
                  placeholder={t("studentProfile.security.confirmPasswordPlaceholder", "Re-enter new password...")}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={isSubmitting}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100"
                >
                  {t("common.cancel", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !oldPassword || !newPassword || !confirmPassword}
                  className="flex items-center gap-1.5 rounded-xl bg-[#9d7443] px-5 py-2 text-xs font-semibold text-white hover:bg-[#856035] transition disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t("studentProfile.security.save", "Save Changes")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}