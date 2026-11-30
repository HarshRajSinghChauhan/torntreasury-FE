'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { MuggingsHub } from '../../components/MuggingsHub';
import { CashFlowStream } from '../../components/CashFlowStream';

export default function MuggingsPage() {
  const { muggings, logs } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <MuggingsHub data={muggings} />
      <CashFlowStream logs={(logs || []).filter(l => l.category === 'Attacking' || l.category === 'Hospital')} />
    </div>
  );
}
