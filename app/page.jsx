'use client';

import React from 'react';
import { useTreasury } from '../components/TreasuryProvider';
import { NetWorthCard } from '../components/NetWorthCard';
import { TodaySalesChart } from '../components/TodaySalesChart';
import { WeeklyEarningsChart } from '../components/WeeklyEarningsChart';
import { MonthlyEarningsChart } from '../components/MonthlyEarningsChart';

export default function DashboardPage() {
  const {
    wealth,
    wealthHistory,
    dashboardAnalytics,
    keyStatus,
    isSyncing,
    handleSync,
  } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-5">
      <NetWorthCard
        data={wealth}
        history={wealthHistory}
        keyStatus={keyStatus}
        onSync={handleSync}
        isSyncing={isSyncing}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
        <TodaySalesChart data={dashboardAnalytics?.today_sales} />
        <WeeklyEarningsChart data={dashboardAnalytics?.last_7_days} />
      </div>

      <MonthlyEarningsChart data={dashboardAnalytics?.last_30_days} />
    </div>
  );
}
