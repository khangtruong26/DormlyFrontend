// app/(platform)/analytics/insights/_components/KpiCard.tsx
'use client';

import { motion } from 'framer-motion';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { KpiData } from './types';

interface KpiCardProps {
  data: KpiData;
  index: number;
}

import { useLanguage } from '@/i18n/LanguageContext';

interface KpiCardProps {
  data: KpiData;
  index: number;
}

export function KpiCard({ data, index }: KpiCardProps) {
  const { t, language } = useLanguage();

  const getLocalizedLabel = (label: string) => {
    switch (label) {
      case 'Phiếu Đã Hoàn Thành':
      case 'Completed Tickets':
      case 'Resolved Tickets':
        return t('platformAnalytics.kpiCompletedTickets', 'Completed Tickets');
      case 'Độ Tuần Thủ SLA':
      case 'SLA Compliance':
        return t('platformAnalytics.kpiSlaCompliance', 'SLA Compliance');
      case 'Thời Gian Phản Hồi TB':
      case 'Avg Response Time':
        return t('platformAnalytics.kpiAvgResponseTime', 'Avg Response Time');
      case 'Điểm Hài Lòng Cư Dân':
      case 'Resident Satisfaction':
        return t('platformAnalytics.kpiResidentSatisfaction', 'Resident Satisfaction');
      case 'Phiếu Mới Cần Xử Lý':
      case 'New Tickets':
        return t('platformAnalytics.kpiNewTickets', 'New Tickets');
      case 'Đang Được Tiến Hành':
      case 'In Progress':
        return t('platformAnalytics.kpiInProgress', 'In Progress');
      case 'Đã Hoàn Tất Xử Lý':
        return t('platformAnalytics.kpiCompleted', 'Completed');
      case 'Yêu Cầu Chuyển Phòng':
      case 'Room Transfer Requests':
        return t('platformAnalytics.kpiRoomTransfers', 'Room Transfer Requests');
      case 'Tổng Sinh viên':
      case 'Total Residents':
        return t('platformAnalytics.kpiTotalResidents', 'Total Residents');
      case 'Tỷ lệ Lấp đầy':
      case 'Occupancy Rate':
        return t('platformAnalytics.kpiOccupancyRate', 'Occupancy Rate');
      case 'Phiếu Hỗ trợ Đang xử lý':
      case 'Active Tickets':
        return t('platformAnalytics.kpiActiveTickets', 'Active Tickets');
      case 'Chỗ trống Khả dụng':
      case 'Available Beds':
        return t('platformAnalytics.kpiAvailableBeds', 'Available Beds');
      case 'Sinh viên Đang cư trú':
      case 'Resident Students':
        return t('platformAnalytics.kpiResidentStudents', 'Resident Students');
      case 'Hồ sơ Đã xác thực':
      case 'Verified Profiles':
        return t('platformAnalytics.kpiVerifiedProfiles', 'Verified Profiles');
      case 'Chuyển phòng Thành công':
      case 'Successful Transfers':
        return t('platformAnalytics.kpiSuccessfulTransfers', 'Successful Transfers');
      case 'Đăng ký mới Tháng này':
      case 'New Registrations':
        return t('platformAnalytics.kpiNewRegistrations', 'New Registrations');
      default:
        return label;
    }
  };

  const getLocalizedValue = (val: number | string | null | undefined) => {
    if (val === null || val === undefined) {
      return t('platformAnalytics.insufficientData', 'Insufficient data.');
    }
    if (typeof val === 'string') {
      if (language === 'en') {
        return val.replace('phút', 'min').replace('ngày', 'days');
      } else {
        return val.replace('min', 'phút').replace('days', 'ngày');
      }
    }
    return val;
  };

  const getTrendIcon = () => {
    if (data.trend === 'up') return <ArrowUp className="h-3.5 w-3.5 text-emerald-600" />;
    if (data.trend === 'down') return <ArrowDown className="h-3.5 w-3.5 text-red-600" />;
    return <Minus className="h-3.5 w-3.5 text-stone-400" />;
  };
  
  const getTrendColor = () => {
    if (data.trend === 'up') return 'text-emerald-600 bg-emerald-50';
    if (data.trend === 'down') return 'text-red-600 bg-red-50';
    return 'text-stone-500 bg-stone-100';
  };
  
  const localizedValue = getLocalizedValue(data.value);
  const isInsufficient =
    data.value === null ||
    data.value === undefined ||
    String(localizedValue).toLowerCase().includes('insufficient data') ||
    String(localizedValue).toLowerCase().includes('chưa đủ dữ liệu');

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
    >
      <p className="text-sm font-medium text-stone-500 leading-snug">{getLocalizedLabel(data.label)}</p>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span
          className={cn(
            isInsufficient
              ? 'text-sm font-medium text-stone-500 leading-snug'
              : 'text-3xl font-semibold text-stone-900 tabular-nums'
          )}
        >
          {localizedValue}
        </span>
        {data.change !== undefined && data.change !== null && (
          <div className={cn("shrink-0 whitespace-nowrap flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", getTrendColor())}>
            {getTrendIcon()}
            <span>{Math.abs(data.change)}%</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}