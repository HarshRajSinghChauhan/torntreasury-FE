'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { PlayerTransfersTracker } from '../../components/PlayerTransfersTracker';

export default function TransfersPage() {
  const { transfers, updateTransferComment, lastSynced } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <PlayerTransfersTracker
        data={transfers}
        onUpdateComment={updateTransferComment}
        lastSynced={lastSynced}
      />
    </div>
  );
}
