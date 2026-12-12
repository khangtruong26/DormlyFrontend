// app/(student)/_components/student-shell-nav.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { useState, useEffect } from "react";
import {
  Bell,
  Bot,
  Home,
  Sparkles,
  User,
  LogOut,
  Settings,
  Phone,
  Mail,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/_components/LanguageSwitcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/_components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/_components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/_components/ui/avatar";
import { Button } from "@/_components/ui/button";
import { useAuth } from "@/app/(auth)/context/auth-context";
import { notificationService } from "@/services/notificationService";
import type { InboxNotificationResponseDto } from "@/types/models";
import { useLanguage } from "@/i18n/LanguageContext";

interface NavItem {
  keyPath: string;
  defaultLabel: string;
  href: string;
  icon: React.ElementType;
}

const rawItems: NavItem[] = [
  { keyPath: "platform.dashboard", defaultLabel: "Home", href: "/student/home", icon: Home },
  { keyPath: "student.myRoom", defaultLabel: "My Room", href: "/student/residence/room", icon: Sparkles },
  { keyPath: "student.maintenanceRequests", defaultLabel: "Requests", href: "/student/requests", icon: Bell },
  { keyPath: "student.chatManager", defaultLabel: "FAQ & Support", href: "/student/chat", icon: Bot },
];

export function StudentShellNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useLanguage();

  const [studentInfo, setStudentInfo] = useState({
    name: "Student Resident",
    email: "student@dormly.edu",
    initials: "ST",
  });

  const [notifications, setNotifications] = useState<InboxNotificationResponseDto[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  useEffect(() => {
    if (user) {
      const name = user.fullname || user.email?.split("@")[0] || "Student";
      const initials = name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "ST";
      setStudentInfo({
        name,
        email: user.email || "student@dormly.edu",
        initials,
      });

      setLoadingNotifs(true);
      notificationService
        .getMyNotifications({ page: 0, size: 20 })
        .then((res) => {
          setNotifications(res?.content || []);
        })
        .catch((e) => console.warn("Could not fetch student notifications:", e))
        .finally(() => setLoadingNotifs(false));
    }
  }, [user]);

  const isActive = (defaultLabel: string, href: string) => {
    if (defaultLabel === "My Room" || defaultLabel === "Residence") {
      return (
        pathname?.startsWith("/student/residence") &&
        !pathname?.startsWith("/student/residence/requests")
      );
    }
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  const handleProfile = () => {
    router.push("/student/profile/account");
  };

  const handleSettings = () => {
    router.push("/student/profile/settings");
  };

  return (
    <>
      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between w-full gap-3">
        {/* Logo */}
        <Link
          href="/student/home"
          className="flex items-center gap-3 shrink-0"
        >
          <div className="w-11 h-11 shrink-0 flex items-center justify-center">
            <Image
              src="/logo_black.png"
              alt="Dormly Logo"
              width={80}
              height={80}
              className="object-contain"
              priority
            />
          </div>
          <div className="flex flex-col gap-0 hidden xl:flex">
            <span className="text-base font-semibold tracking-tight leading-tight text-stone-900">
              {t('platform.brand', 'Dormly')}
            </span>
            <span className="text-[0.6rem] uppercase tracking-[0.2em] text-stone-500 leading-tight">
              {t('student.studentPortal', 'Student Residence')}
            </span>
          </div>
        </Link>

        {/* Navigation Menu */}
        <nav className="flex items-center gap-1 rounded-full border border-white/60 bg-white/34 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.78)] backdrop-blur-xl shrink min-w-0 max-w-fit">
          {rawItems.map((item) => {
            const active = isActive(item.defaultLabel, item.href);
            const Icon = item.icon;
            const localizedLabel = t(item.keyPath, item.defaultLabel);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] transition whitespace-nowrap shrink-0",
                  active
                    ? "bg-[#2f2a24] text-[#d6bd8a] shadow-[0_12px_28px_-16px_rgba(47,42,36,0.85)]"
                    : "text-stone-600 hover:bg-white/45 hover:text-stone-900",
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{localizedLabel}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Section: Language Switcher, Support & Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Language Switcher */}
          <LanguageSwitcher variant="header" />

          {/* Support Popover */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full border border-white/60 bg-white/32 text-stone-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:bg-white/55"
              >
                <AlertCircle className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-80 border-white/60 bg-[#f3eee6]/95 p-4 text-stone-800 shadow-2xl backdrop-blur-xl"
            >
              <div className="space-y-3">
                <div className="border-b border-stone-200/80 pb-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">
                    {t('student.emergencyContact', 'Emergency & Support')}
                  </p>
                  <p className="text-sm font-semibold text-stone-800">
                    {t('student.quickServices', 'Dormitory Hotlines')}
                  </p>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-xl bg-white/40 p-2.5">
                    <span className="font-medium text-stone-600">
                      Security Desk
                    </span>
                    <a
                      href="tel:0901234567"
                      className="flex items-center gap-1 font-semibold text-[#c3a26c] hover:underline"
                    >
                      <Phone className="h-3 w-3" /> 0901 234 567
                    </a>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/40 p-2.5">
                    <span className="font-medium text-stone-600">
                      Medical Support
                    </span>
                    <a
                      href="tel:0901234568"
                      className="flex items-center gap-1 font-semibold text-[#c3a26c] hover:underline"
                    >
                      <Phone className="h-3 w-3" /> 0901 234 568
                    </a>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/40 p-2.5">
                    <span className="font-medium text-stone-600">
                      Admin Email
                    </span>
                    <a
                      href="mailto:support@dormly.edu"
                      className="flex items-center gap-1 font-semibold text-[#c3a26c] hover:underline"
                    >
                      <Mail className="h-3 w-3" /> support@dormly.edu
                    </a>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* Student Notifications Popover */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative h-9 w-9 rounded-full border border-white/60 bg-white/32 text-stone-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:bg-white/55"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-600 text-[10px] font-bold text-white shadow-sm">
                    {notifications.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-80 sm:w-96 border-white/60 bg-[#f3eee6]/95 p-4 text-stone-800 shadow-2xl backdrop-blur-xl max-h-96 overflow-y-auto"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-stone-200/80 pb-2">
                  <div className="flex items-center gap-1.5 font-bold text-sm text-stone-800">
                    <Bell className="h-4 w-4 text-[#c3a26c]" />
                    <span>{t('common.notifications', 'Student Notifications')}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-stone-500 bg-white/60 px-2 py-0.5 rounded-full">
                    {notifications.length} {t('common.notifications', 'notifications')}
                  </span>
                </div>

                {loadingNotifs ? (
                  <div className="py-6 text-center text-xs text-stone-500">{t('common.loading', 'Loading notifications...')}</div>
                ) : notifications.length > 0 ? (
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div key={n.id} className="rounded-xl border border-white/60 bg-white/50 p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {n.type === 'INCIDENT' && (
                              <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                {n.incidentCode || 'INCIDENT'}
                              </span>
                            )}
                            <span className="font-semibold text-xs text-stone-900 truncate">
                              {n.title || t('common.notifications', 'Dormitory Notice')}
                            </span>
                          </div>
                          <span className="shrink-0 text-[10px] text-stone-400">
                            {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                          </span>
                        </div>
                        {n.message && (
                          <p className="text-xs text-stone-600 leading-snug">{n.message}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-stone-500">{t('common.systemNormal', 'No notifications.')}</div>
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-9 gap-2 rounded-full border border-white/60 bg-white/32 px-2 pr-3 text-stone-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:bg-white/55"
              >
                <Avatar className="h-7 w-7">
                  <AvatarImage src={`https://ui-avatars.com/api/?name=${encodeURIComponent(studentInfo.name)}&background=2f2a24&color=d6bd8a&size=64`} alt={studentInfo.name} />
                  <AvatarFallback className="bg-[#2f2a24] text-xs font-semibold text-[#d6bd8a]">
                    {studentInfo.initials}
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs font-semibold text-stone-800 hidden sm:inline">
                  {studentInfo.name.split(" ")[0]}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-56 border-white/60 bg-[#f3eee6]/95 backdrop-blur-xl"
            >
              <DropdownMenuLabel className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-[#2f2a24] text-xs font-semibold text-[#d6bd8a]">
                    {studentInfo.initials}
                  </AvatarFallback>
                </Avatar>
                <div className="truncate">
                  <p className="text-sm font-semibold text-stone-800 truncate">
                    {studentInfo.name}
                  </p>
                  <p className="text-xs text-stone-500 truncate">{studentInfo.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer gap-2"
                onClick={handleProfile}
              >
                <User className="h-4 w-4" />
                <span>{t('common.profile', 'My Account')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer gap-2"
                onClick={handleSettings}
              >
                <Settings className="h-4 w-4" />
                <span>{t('platform.settings', 'Settings')}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer gap-2 text-red-600 focus:text-red-600"
                onClick={() => logout()}
              >
                <LogOut className="h-4 w-4" />
                <span>{t('common.logout', 'Logout')}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-4 rounded-[1.5rem] border border-white/60 bg-[#f7f2ea]/86 p-1.5 shadow-[0_24px_60px_-38px_rgba(38,35,31,0.75),inset_0_1px_0_rgba(255,255,255,0.82)] backdrop-blur-2xl lg:hidden">
        {rawItems.map((item) => {
          const active = isActive(item.defaultLabel, item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={t(item.keyPath, item.defaultLabel)}
              className={cn(
                "flex h-12 items-center justify-center rounded-[1.1rem] transition active:scale-[0.96]",
                active
                  ? "bg-[#2f2a24] text-[#d6bd8a]"
                  : "text-stone-500 hover:bg-white/55",
              )}
            >
              <Icon className="h-[1.125rem] w-[1.125rem]" />
            </Link>
          );
        })}
      </nav>
    </>
  );
}
