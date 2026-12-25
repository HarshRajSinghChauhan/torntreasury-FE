'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useTreasury } from '../../components/TreasuryProvider';
import { SalesLedger } from '../../components/SalesLedger';

export default function SalesLedgerPage() {
  const { lastSynced } = useTreasury();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    api.getSalesLedger({ playersPage: 1, playersLimit: 10, itemsPage: 1, itemsLimit: 10 })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Failed to load trade & market sales ledger');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lastSynced]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs font-mono text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}
      <SalesLedger data={data} loading={loading} lastSynced={lastSynced} />
    </div>
  );
}
