'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { WarHitsTracker } from '../../components/WarHitsTracker';

export default function WarHitsPage() {
  const { war, selectedWarId, selectWar, lastSynced } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <WarHitsTracker
        data={war}
        selectedWarId={selectedWarId}
        onSelectWar={selectWar}
        lastSynced={lastSynced}
      />
    </div>
  );
}
