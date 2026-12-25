'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { PropertiesTracker } from '../../components/PropertiesTracker';

export default function PropertiesPage() {
  const { properties, handleSync, isSyncing, lastSynced } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <PropertiesTracker data={properties} onSync={handleSync} isSyncing={isSyncing} lastSynced={lastSynced} />
    </div>
  );
}
