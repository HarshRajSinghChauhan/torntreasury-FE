'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { CogsLedger } from '../../components/CogsLedger';

export default function LedgerPage() {
  const { ledger, lastSynced } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <CogsLedger data={ledger} lastSynced={lastSynced} />
    </div>
  );
}
