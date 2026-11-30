'use client';

import React from 'react';
import { useTreasury } from '../components/TreasuryProvider';
import { NetWorthCard } from '../components/NetWorthCard';
import { BankInvestmentCard } from '../components/BankInvestmentCard';
import { MuggingsHub } from '../components/MuggingsHub';
import { CogsLedger } from '../components/CogsLedger';
import { VaultCard } from '../components/VaultCard';
import { CashFlowStream } from '../components/CashFlowStream';

export default function OverviewPage() {
  const { wealth, wealthHistory, bank, muggings, ledger, vault, logs, keyStatus, isSyncing, handleSync, loadAllData } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <NetWorthCard
        data={wealth}
        history={wealthHistory}
        keyStatus={keyStatus}
        onSync={handleSync}
        isSyncing={isSyncing}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch">
        <div className="lg:col-span-2 flex flex-col">
          <BankInvestmentCard investment={bank} />
        </div>
        <div className="flex flex-col">
          <VaultCard data={vault} onBalanceUpdated={loadAllData} />
        </div>
      </div>
      <MuggingsHub data={muggings} />
      <CogsLedger data={ledger} />
      <CashFlowStream logs={logs} />
    </div>
  );
}
