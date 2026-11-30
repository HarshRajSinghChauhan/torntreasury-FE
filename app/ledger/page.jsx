'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { CogsLedger } from '../../components/CogsLedger';
import { CashFlowStream } from '../../components/CashFlowStream';

export default function LedgerPage() {
  const { ledger, logs } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <CogsLedger data={ledger} />
      <CashFlowStream logs={(logs || []).filter(l => l.category === 'Travel' || l.category === 'Item market' || l.category === 'Shops')} />
    </div>
  );
}
