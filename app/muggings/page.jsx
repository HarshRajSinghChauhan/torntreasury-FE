'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { MuggingsHub } from '../../components/MuggingsHub';

export default function MuggingsPage() {
  const { muggings, lastSynced } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <MuggingsHub data={muggings} lastSynced={lastSynced} />
    </div>
  );
}
