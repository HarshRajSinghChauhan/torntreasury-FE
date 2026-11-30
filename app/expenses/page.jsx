'use client';

import React from 'react';
import { useTreasury } from '../../components/TreasuryProvider';
import { ExpensesTracker } from '../../components/ExpensesTracker';

export default function ExpensesPage() {
  const { expenses } = useTreasury();

  return (
    <div className="space-y-4 sm:space-y-6">
      <ExpensesTracker data={expenses} />
    </div>
  );
}
