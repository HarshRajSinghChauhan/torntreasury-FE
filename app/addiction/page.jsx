'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { AddictionTracker } from '../../components/AddictionTracker';

export default function AddictionPage() {
  const { addiction, updateAddictionMitigation } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <AddictionTracker
        data={addiction}
        onUpdateMitigation={updateAddictionMitigation}
      />
    </div>
  );
}
