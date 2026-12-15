// app/(platform)/operations/tickets/_components/StatusBadge.tsx
'use client';

import { TicketPriority, TicketStatus } from './types';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';
import { AlertCircle, AlertTriangle, Archive, CheckCircle, Clock, UserCheck, Wrench, XCircle } from 'lucide-react';

// Priority badges - màu đậm hơn nữa
const priorityConfig = {
  high: {
    labelKey: 'opsTickets.priorityHigh',
    defaultLabel: 'High',
    icon: AlertCircle,
    bgColor: 'bg-red-300',
    textColor: 'text-red-900',
    iconColor: 'text-red-700',
    borderColor: 'border-red-400',
  },
  medium: {
    labelKey: 'opsTickets.priorityMedium',
    defaultLabel: 'Medium',
    icon: AlertTriangle,
    bgColor: 'bg-amber-300',
    textColor: 'text-amber-900',
    iconColor: 'text-amber-700',
    borderColor: 'border-amber-400',
  },
  low: {
    labelKey: 'opsTickets.priorityLow',
    defaultLabel: 'Low',
    icon: CheckCircle,
    bgColor: 'bg-emerald-300',
    textColor: 'text-emerald-900',
    iconColor: 'text-emerald-700',
    borderColor: 'border-emerald-400',
  },
};

// Status badges - màu đậm hơn nữa
const statusConfig = {
  pending: {
    labelKey: 'opsTickets.badgePending',
    defaultLabel: 'Pending',
    icon: Clock,
    bgColor: 'bg-amber-300',
    textColor: 'text-amber-900',
    iconColor: 'text-amber-700',
    borderColor: 'border-amber-400',
  },
  assigned: {
    labelKey: 'opsTickets.badgeAssigned',
    defaultLabel: 'Assigned',
    icon: UserCheck,
    bgColor: 'bg-blue-300',
    textColor: 'text-blue-900',
    iconColor: 'text-blue-700',
    borderColor: 'border-blue-400',
  },
  in_progress: {
    labelKey: 'opsTickets.badgeInProgress',
    defaultLabel: 'In Progress',
    icon: Wrench,
    bgColor: 'bg-purple-300',
    textColor: 'text-purple-900',
    iconColor: 'text-purple-700',
    borderColor: 'border-purple-400',
  },
  done: {
    labelKey: 'opsTickets.badgeResolved',
    defaultLabel: 'Resolved',
    icon: CheckCircle,
    bgColor: 'bg-emerald-200',
    textColor: 'text-emerald-900',
    iconColor: 'text-emerald-700',
    borderColor: 'border-emerald-300',
  },
  closed: {
    labelKey: 'opsTickets.badgeClosed',
    defaultLabel: 'Closed',
    icon: Archive,
    bgColor: 'bg-stone-200',
    textColor: 'text-stone-800',
    iconColor: 'text-stone-600',
    borderColor: 'border-stone-300',
  },
  rejected: {
    labelKey: 'opsTickets.badgeRejected',
    defaultLabel: 'Rejected',
    icon: XCircle,
    bgColor: 'bg-red-200',
    textColor: 'text-red-900',
    iconColor: 'text-red-700',
    borderColor: 'border-red-300',
  },
};

interface StatusBadgeProps {
  type: 'priority' | 'status';
  value: TicketPriority | TicketStatus;
  size?: 'sm' | 'md';
  showIcon?: boolean;
  className?: string;
}

export function StatusBadge({ type, value, size = 'md', showIcon = true, className }: StatusBadgeProps) {
  const { t } = useLanguage();
  const config = type === 'priority' 
    ? priorityConfig[value as TicketPriority] 
    : statusConfig[value as TicketStatus];
  
  if (!config) return null;
  
  const Icon = config.icon;
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-xs gap-1.5',
  };
  
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-bold border",
        config.bgColor,
        config.textColor,
        config.borderColor,
        sizeClasses[size],
        className
      )}
    >
      {showIcon && <Icon className={cn("h-3 w-3", config.iconColor)} />}
      {t(config.labelKey, config.defaultLabel)}
    </span>
  );
}

// Compact version without icon
export function CompactStatusBadge({ type, value }: { type: 'priority' | 'status'; value: TicketPriority | TicketStatus }) {
  const { t } = useLanguage();
  const config = type === 'priority' 
    ? priorityConfig[value as TicketPriority] 
    : statusConfig[value as TicketStatus];
  
  if (!config) return null;
  
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold border",
        config.bgColor,
        config.textColor,
        config.borderColor
      )}
    >
      {t(config.labelKey, config.defaultLabel)}
    </span>
  );
}