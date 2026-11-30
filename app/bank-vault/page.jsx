'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { BankInvestmentCard } from '../../components/BankInvestmentCard';
import { VaultCard } from '../../components/VaultCard';
import { NetWorthCard } from '../../components/NetWorthCard';

export default function BankVaultPage() {
  const { bank, vault, wealth, wealthHistory, keyStatus, isSyncing, handleSync, loadAllData } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch">
        <div className="lg:col-span-2 flex flex-col">
          <BankInvestmentCard investment={bank} />
        </div>
        <div className="flex flex-col">
          <VaultCard data={vault} onBalanceUpdated={loadAllData} />
        </div>
      </div>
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
