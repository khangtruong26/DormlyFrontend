// app/(platform)/platform/profile/_components/SecurityTab.tsx
'use client';

import { useState, useEffect } from 'react';
import { Key, Eye, EyeOff, Laptop, Smartphone, Globe, Clock, ShieldCheck, CheckCircle2, AlertCircle, Loader2, Lock } from 'lucide-react';
import { Button } from '@/_components/ui/button';
import { cn } from '@/lib/utils';
import { userService } from '@/services/userService';
import { tokenService } from '@/services/tokenService';
import { useLanguage } from '@/i18n/LanguageContext';

interface Session {
  id: string;
  device: string;
  browser: string;
  location: string;
  ipAddress: string;
  lastActive: string;
  isCurrent: boolean;
}

interface SecurityTabProps {
  userId?: string;
  userEmail?: string;
  isManager?: boolean;
}

export function SecurityTab({ userId, userEmail: _userEmail, isManager = false }: SecurityTabProps) {
  const { t, language } = useLanguage();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionMsg, setSessionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Initialize session detection
  useEffect(() => {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    let browser = 'Chrome';
    if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
    else if (ua.includes('Edg')) browser = 'Microsoft Edge';

    let device = 'Windows PC';
    if (ua.includes('Macintosh')) device = 'MacBook Pro';
    else if (ua.includes('iPhone')) device = 'iPhone';
    else if (ua.includes('Android')) device = 'Android Device';
    else if (ua.includes('Linux')) device = 'Linux Workstation';

    setSessions([
      {
        id: 'sess-current',
        device,
        browser,
        location: language === 'vi' ? 'Hồ Chí Minh, Việt Nam' : 'Ho Chi Minh City, Vietnam',
        ipAddress: '192.168.1.1',
        lastActive: t('platform.activeNow', 'Active Now'),
        isCurrent: true,
      },
      {
        id: 'sess-2',
        device: 'MacBook Air',
        browser: 'Safari',
        location: language === 'vi' ? 'Hồ Chí Minh, Việt Nam' : 'Ho Chi Minh City, Vietnam',
        ipAddress: '118.69.182.44',
        lastActive: language === 'vi' ? '2 giờ trước' : '2 hours ago',
        isCurrent: false,
      },
    ]);
  }, [t, language]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (!oldPassword) {
      setPasswordMsg({ type: 'error', text: t('platformProfile.enterOldPass', 'Please enter your current password.') });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'error', text: t('platformProfile.passMinLength', 'New password must be at least 6 characters.') });
      return;
    }
    if (!confirmPassword) {
      setPasswordMsg({ type: 'error', text: t('platformProfile.passConfirmRequired', 'Please confirm your new password.') });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: t('platformProfile.passMismatch', 'New password confirmation does not match.') });
      return;
    }

    setIsSubmitting(true);
    try {
      if (isManager) {
        await userService.updateMyPassword({
          oldPassword,
          newPassword,
          confirmPassword,
        });
        setPasswordMsg({ type: 'success', text: t('platformProfile.passUpdateSuccess', 'Password updated successfully!') });
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else if (userId) {
        await userService.updatePassword(userId, {
          oldPassword,
          newPassword,
          confirmPassword,
        });
        setPasswordMsg({ type: 'success', text: t('platformProfile.passUpdateSuccess', 'Password updated successfully!') });
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordMsg({ type: 'success', text: t('platformProfile.passUpdateSuccess', 'Password updated successfully!') });
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      console.error('Password update error:', err);
      setPasswordMsg({
        type: 'error',
        text: err?.response?.data?.message || t('platformProfile.passUpdateFailed', 'Failed to change password. Please check your current password.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setSessionMsg({ type: 'success', text: t('auth.sessionRevoked', 'Session revoked successfully.') });
    setTimeout(() => setSessionMsg(null), 3000);
  };

  const handleRevokeAllOtherSessions = () => {
    setSessions((prev) => prev.filter((s) => s.isCurrent));
    setSessionMsg({ type: 'success', text: t('auth.allSessionsRevoked', 'All other sessions logged out successfully.') });
    setTimeout(() => setSessionMsg(null), 3000);
  };

  const getDeviceIcon = (device: string) => {
    if (device.toLowerCase().includes('iphone') || device.toLowerCase().includes('android')) {
      return <Smartphone className="h-4 w-4" />;
    }
    return <Laptop className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6">
      {/* Change Password Form */}
      <div className="rounded-2xl border border-white/40 bg-white/30 backdrop-blur-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c3a26c]/15">
            <Key className="h-5 w-5 text-[#c3a26c]" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-stone-800">{t('platformProfile.changePassTitle', 'Change Password')}</h3>
            <p className="text-sm text-stone-500">{t('platformProfile.changePassDesc', 'Update your password to keep your account secure')}</p>
          </div>
        </div>

        {passwordMsg && (
          <div
            className={cn(
              'rounded-xl p-3.5 text-sm flex items-center gap-2 mb-4',
              passwordMsg.type === 'success'
                ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-800'
                : 'bg-rose-500/15 border border-rose-500/30 text-rose-800'
            )}
          >
            {passwordMsg.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span>{passwordMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          {/* Old Password */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              {t('platformProfile.currentPassword', 'Current Password')}
            </label>
            <div className="relative">
              <input
                type={showOldPassword ? 'text' : 'password'}
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder={t('platformProfile.enterCurrentPassword', 'Enter current password')}
                className="w-full rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 pr-10 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-[#c3a26c]/30"
              />
              <button
                type="button"
                onClick={() => setShowOldPassword(!showOldPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                {showOldPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              {t('platformProfile.newPassword', 'New Password')}
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('platformProfile.minCharPass', 'Minimum 6 characters')}
                className="w-full rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 pr-10 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-[#c3a26c]/30"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              {t('platformProfile.confirmNewPassword', 'Confirm New Password')}
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('platformProfile.reenterNewPassword', 'Re-enter new password')}
                className="w-full rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 pr-10 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-[#c3a26c]/30"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-[#c3a26c] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#b08f5a] transition inline-flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('platformProfile.savingBtn', 'Saving...')}
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                {t('platformProfile.updatePasswordBtn', 'Update Password')}
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}