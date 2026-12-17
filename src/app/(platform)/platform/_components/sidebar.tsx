'use client';

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";
import {
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Settings,
  Users,
  ClipboardList,
  Home,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/app/(auth)/context/auth-context";
import { useLanguage } from "@/i18n/LanguageContext";

interface SubMenuItem {
  keyPath: string;
  defaultLabel: string;
  href: string;
}

interface MenuItem {
  icon: React.ElementType;
  keyPath: string;
  defaultLabel: string;
  href?: string;
  signal?: string;
  submenu?: SubMenuItem[];
}

const rawMenuItems: MenuItem[] = [
  { 
    icon: Home, 
    keyPath: "platform.dashboard",
    defaultLabel: "Dashboard", 
    href: "/platform/dashboard",
  },
  { 
    icon: Users, 
    keyPath: "platform.residents",
    defaultLabel: "Residents", 
    submenu: [
      { keyPath: "platform.studentsList", defaultLabel: "Students", href: "/platform/residents/students" },
      { keyPath: "platform.roomAssignments", defaultLabel: "Room Assignments", href: "/platform/residents/assignments" },
      { keyPath: "platform.residentAccounts", defaultLabel: "Resident Accounts", href: "/platform/residents/accounts" },
      { keyPath: "platform.residentDocuments", defaultLabel: "Resident Documents", href: "/platform/residents/documents" },
    ]
  },
  { 
    icon: ClipboardList, 
    keyPath: "platform.operations",
    defaultLabel: "Operations", 
    submenu: [
      { keyPath: "platform.buildingMap", defaultLabel: "Building Map & Rooms", href: "/platform/operations/rooms" },
      { keyPath: "platform.serviceTickets", defaultLabel: "Service Tickets", href: "/platform/operations/tickets" },
      { keyPath: "platform.incidents", defaultLabel: "System Incidents", href: "/platform/operations/incidents" },
      { keyPath: "platform.roomTransfers", defaultLabel: "Room Transfers", href: "/platform/operations/transfers" },
      { keyPath: "platform.invoicesBilling", defaultLabel: "Invoices & Billing", href: "/platform/operations/invoices" },
    ]
  },
  { 
    icon: MessageSquare, 
    keyPath: "platform.communication",
    defaultLabel: "Communication", 
    submenu: [
      { keyPath: "platform.announcementsNews", defaultLabel: "Notifications & News", href: "/platform/communication/notifications" },
    ]
  },
  { 
    icon: BarChart3, 
    keyPath: "platform.analytics",
    defaultLabel: "Analytics", 
    submenu: [
      { keyPath: "platform.operationalInsights", defaultLabel: "Operational Insights", href: "/platform/analytics/insights" },
    ]
  },
  { 
    icon: Settings, 
    keyPath: "platform.settings",
    defaultLabel: "Settings", 
    submenu: [
      { keyPath: "platform.residenceStructure", defaultLabel: "Residence Structure", href: "/platform/settings/structure" },
      { keyPath: "platform.rolesPermissions", defaultLabel: "Roles & Permissions", href: "/platform/settings/roles" },
      { keyPath: "platform.activityLogs", defaultLabel: "Activity Logs", href: "/platform/settings/activity-logs" },
    ]
  },
];

interface SidebarProps {
  onClose?: () => void;
  collapsed?: boolean;
  onToggle?: () => void;
  isMobile?: boolean;
}

export function Sidebar({ onClose, collapsed: propCollapsed, onToggle, isMobile }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const normalizedRoles = (user?.roles || []).map((r) =>
    r.replace(/^ROLE_/i, "").toUpperCase()
  );
  const isAdmin = normalizedRoles.includes("ADMIN");
  const isManagerOnly =
    normalizedRoles.includes("MANAGER") &&
    !normalizedRoles.includes("ADMIN") &&
    !normalizedRoles.includes("STAFF");

  const MANAGER_ALLOWED_HREFS = new Set([
    "/platform/analytics/insights",
    "/platform/operations/tickets",
  ]);

  const ADMIN_ONLY_HREFS = new Set([
    "/platform/residents/accounts",
    "/platform/settings/roles",
    "/platform/settings/activity-logs",
  ]);

  const menuItems = isManagerOnly
    ? rawMenuItems
        .map((item) => {
          if (item.href) {
            return MANAGER_ALLOWED_HREFS.has(item.href) ? item : null;
          }
          if (item.submenu) {
            const allowedSubs = item.submenu.filter((sub) =>
              MANAGER_ALLOWED_HREFS.has(sub.href)
            );
            return allowedSubs.length > 0 ? { ...item, submenu: allowedSubs } : null;
          }
          return null;
        })
        .filter((item): item is MenuItem => item !== null)
    : !isAdmin
    ? rawMenuItems
        .map((item) => {
          if (item.submenu) {
            const allowedSubs = item.submenu.filter(
              (sub) => !ADMIN_ONLY_HREFS.has(sub.href)
            );
            return allowedSubs.length > 0 ? { ...item, submenu: allowedSubs } : null;
          }
          return item;
        })
        .filter((item): item is MenuItem => item !== null)
    : rawMenuItems;
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    "platform.residents": true,
    "platform.operations": true,
    "platform.settings": true,
  });
  const [localCollapsed, setLocalCollapsed] = useState(false);
  const collapsed = propCollapsed !== undefined ? propCollapsed : localCollapsed;
  const setCollapsed = onToggle || setLocalCollapsed;

  useEffect(() => {
    rawMenuItems.forEach((item) => {
      if (item.submenu?.some((sub) => pathname.startsWith(sub.href))) {
        setOpenMenus((prev) => ({ ...prev, [item.keyPath]: true }));
      }
    });
  }, [pathname]);

  const toggleSubmenu = (keyPath: string) => {
    if (collapsed) {
      setCollapsed(false);
    }
    setOpenMenus((prev) => ({
      ...prev,
      [keyPath]: !prev[keyPath],
    }));
  };

  const isActive = (item: MenuItem) => {
    if (item.href) {
      return pathname === item.href || pathname?.startsWith(`${item.href}/`);
    }
    if (item.submenu) {
      return item.submenu.some((sub) => pathname.startsWith(sub.href));
    }
    return false;
  };

  const isSubmenuActive = (sub: SubMenuItem) => {
    return pathname === sub.href || pathname?.startsWith(`${sub.href}/`);
  };

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 flex h-screen flex-col border-r border-white/55 bg-[#e8e2d8]/85 shadow-[0_20px_50px_rgba(38,35,31,0.06)] backdrop-blur-2xl transition-all duration-300",
        collapsed ? "w-20" : "w-72",
        isMobile && (collapsed ? "-translate-x-full" : "translate-x-0")
      )}
    >
      {/* Header */}
      <div className="flex h-20 shrink-0 items-center justify-between px-5 border-b border-white/45">
        <Link
          href={isManagerOnly ? "/platform/analytics/insights" : "/platform/dashboard"}
          className={cn("flex items-center gap-3", collapsed && "w-full justify-center")}
        >
          <div className="flex h-11 w-11 items-center justify-center">
            <Image
              src="/logo_black.png"
              alt="Dormly"
              width={40}
              height={40}
              className="object-contain"
            />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-stone-900 leading-tight">
                {t('platform.brand', 'DORMLY')}
              </span>
              <span className="text-[10px] uppercase tracking-[0.24em] text-stone-500 font-semibold leading-tight">
                {t('platform.brandSubtitle', 'Residence Platform')}
              </span>
            </div>
          )}
        </Link>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="rounded-full p-1.5 text-stone-400 hover:bg-white/60 hover:text-stone-700 transition"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nav items */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth no-scrollbar p-4 space-y-1.5">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          const hasSubmenu = Boolean(item.submenu);
          const isOpen = openMenus[item.keyPath];
          const localizedLabel = t(item.keyPath, item.defaultLabel);

          if (hasSubmenu) {
            return (
              <div key={item.keyPath} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleSubmenu(item.keyPath)}
                  className={cn(
                    "w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition group",
                    active
                      ? "bg-white/75 text-stone-900 shadow-sm"
                      : "text-stone-600 hover:bg-white/45 hover:text-stone-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={cn("h-4 w-4 shrink-0", active ? "text-[#c3a26c]" : "text-stone-500")} />
                    {!collapsed && <span className="truncate">{localizedLabel}</span>}
                  </div>
                  {!collapsed && (
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 text-stone-400 transition-transform duration-200 shrink-0",
                        isOpen && "rotate-180"
                      )}
                    />
                  )}
                </button>

                {!collapsed && isOpen && item.submenu && (
                  <div className="pl-9 space-y-1 pt-0.5">
                    {item.submenu.map((sub) => {
                      const subActive = isSubmenuActive(sub);
                      const localizedSubLabel = t(sub.keyPath, sub.defaultLabel);
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={onClose}
                          className={cn(
                            "block rounded-lg px-3 py-1.5 text-xs font-medium transition truncate",
                            subActive
                              ? "bg-[#c3a26c]/15 text-[#8f6d38] font-bold"
                              : "text-stone-500 hover:text-stone-900 hover:bg-white/40"
                          )}
                        >
                          {localizedSubLabel}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.keyPath}
              href={item.href || "#"}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                active
                  ? "bg-white/75 text-stone-900 shadow-sm"
                  : "text-stone-600 hover:bg-white/45 hover:text-stone-900"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-[#c3a26c]" : "text-stone-500")} />
              {!collapsed && <span className="truncate">{localizedLabel}</span>}
            </Link>
          );
        })}
      </div>

      {/* Footer */}
      <div className="shrink-0 p-4 border-t border-white/45">
        <button
          type="button"
          onClick={() => logout()}
          className={cn(
            "w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50/80 transition",
            collapsed && "justify-center"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{t('common.logout', 'Logout')}</span>}
        </button>

        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="w-full mt-2 flex items-center justify-center p-2 text-stone-400 hover:text-stone-700"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </aside>
  );
}