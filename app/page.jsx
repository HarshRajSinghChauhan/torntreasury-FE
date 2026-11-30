'use client';

import React from 'react';
import { useTreasury } from '../components/TreasuryProvider';
import { NetWorthCard } from '../components/NetWorthCard';

export default function DashboardPage() {
  const { wealth, wealthHistory, keyStatus, isSyncing, handleSync } = useTreasury();

  return (
    <div className="space-y-4">
      <NetWorthCard
        data={wealth}
        history={wealthHistory}
        keyStatus={keyStatus}
        onSync={handleSync}
        isSyncing={isSyncing}
      />
    </div>
  );
}
