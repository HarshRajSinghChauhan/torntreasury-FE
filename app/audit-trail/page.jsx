'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { CashFlowStream } from '../../components/CashFlowStream';

export default function AuditTrailPage() {
  const { logs } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <CashFlowStream logs={logs} />
    </div>
  );
}
