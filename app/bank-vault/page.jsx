'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { BankInvestmentCard } from '../../components/BankInvestmentCard';
import { VaultCard } from '../../components/VaultCard';
import { CaymanOffshoreCard } from '../../components/CaymanOffshoreCard';

export default function BankVaultPage() {
  const { bank, vault, cayman, wealth, loadAllData, lastSynced } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <BankInvestmentCard investment={bank} />
      <VaultCard data={vault} onBalanceUpdated={loadAllData} lastSynced={lastSynced} />
      <CaymanOffshoreCard data={cayman} fallbackBalance={wealth?.latest?.cayman_bank || 0} lastSynced={lastSynced} />
    </div>
  );
}
