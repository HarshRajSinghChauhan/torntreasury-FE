'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api, WealthOverview, BankInvestment, MuggingsData, LedgerData, VaultData, ActivityLog, KeyStatus, RateLimitInfo } from '../lib/api';
import { Header } from '../components/Header';
import { NetWorthCard } from '../components/NetWorthCard';
import { BankInvestmentCard } from '../components/BankInvestmentCard';
import { MuggingsHub } from '../components/MuggingsHub';
import { CogsLedger } from '../components/CogsLedger';
import { VaultCard } from '../components/VaultCard';
import { CashFlowStream } from '../components/CashFlowStream';
import { AlertCircle } from 'lucide-react';

export default function Home() {
  const [wealth, setWealth] = useState<WealthOverview | null>(null);
  const [bank, setBank] = useState<BankInvestment | null>(null);
  const [muggings, setMuggings] = useState<MuggingsData | null>(null);
  const [ledger, setLedger] = useState<LedgerData | null>(null);
  const [vault, setVault] = useState<VaultData | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [keyStatus, setKeyStatus] = useState<KeyStatus | null>(null);
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);

  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const loadAllData = useCallback(async () => {
    try {
      const isOnline = await api.checkHealth();
      setBackendOnline(isOnline);

      if (!isOnline) {
        console.warn('Backend server is offline or unreachable.');
        setLoading(false);
        return;
      }

      const [wealthRes, bankRes, muggingsRes, ledgerRes, vaultRes, logsRes, statusRes, rateRes] = await Promise.all([
        api.getWealthOverview().catch(e => { console.error('Wealth err:', e); return null; }),
        api.getActiveBank().catch(e => { console.error('Bank err:', e); return null; }),
        api.getMuggings().catch(e => { console.error('Muggings err:', e); return null; }),
        api.getLedger().catch(e => { console.error('Ledger err:', e); return null; }),
        api.getVault().catch(e => { console.error('Vault err:', e); return null; }),
        api.getLogs().catch(e => { console.error('Logs err:', e); return []; }),
        api.getKeyStatus().catch(() => null),
        api.getRateLimit().catch(() => null)
      ]);

      if (wealthRes) setWealth(wealthRes);
      if (bankRes) setBank(bankRes);
      if (muggingsRes) setMuggings(muggingsRes);
      if (ledgerRes) setLedger(ledgerRes);
      if (vaultRes) setVault(vaultRes);
      if (logsRes) setLogs(logsRes);
      if (statusRes) {
        setKeyStatus(statusRes);
        if (statusRes.rate_limit) setRateLimit(statusRes.rate_limit);
      }
      if (rateRes) setRateLimit(rateRes);

      if (wealthRes?.timestamp) {
        setLastSynced(wealthRes.timestamp);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
    // Auto-refresh full data every 30 seconds
    const interval = setInterval(loadAllData, 30000);
    return () => clearInterval(interval);
  }, [loadAllData]);

  // Frequently refresh rate limit counters every 10 seconds for live ticking accuracy
  useEffect(() => {
    if (!backendOnline) return;
    const rateInterval = setInterval(async () => {
      try {
        const rate = await api.getRateLimit();
        if (rate) setRateLimit(rate);
      } catch {
        // silent
      }
    }, 10000);
    return () => clearInterval(rateInterval);
  }, [backendOnline]);

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncNotice(null);
    try {
      const res = await api.triggerSync();
      setLastSynced(res.synced_at);
      if (res.rate_limit) {
        setRateLimit(res.rate_limit);
      }
      if (res.message) {
        setSyncNotice(res.message);
      } else {
        setSyncNotice('Sync completed successfully!');
      }
      await loadAllData();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Sync failed';
      setSyncNotice(`Sync Error: ${errorMsg}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncNotice(null), 7000);
    }
  };

  return (
    <div className="min-h-screen bg-[#070a10] text-slate-100 flex flex-col font-sans">
      <Header
        lastSynced={lastSynced}
        onSync={handleSync}
        isSyncing={isSyncing}
        backendOnline={backendOnline}
        rateLimit={rateLimit}
        onKeyUpdated={loadAllData}
      />

      {/* Demo Mode Notice Banner */}
      {keyStatus && !keyStatus.is_configured && (
        <div className="bg-amber-950/40 border-b border-amber-500/30 text-amber-300 px-4 py-2.5 text-xs font-mono text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Demo Mode Active</strong>: You are viewing sample seed data. Click the <strong>&quot;Demo Mode (Add Key)&quot;</strong> button in the top bar or edit <code className="bg-black/50 px-1 py-0.5 rounded text-amber-200">trontreasury-be/.env</code> to connect your real Torn City account!
          </span>
        </div>
      )}

      {/* Sync Status Banner */}
      {syncNotice && (
        <div className="bg-emerald-950/80 border-b border-emerald-500/40 text-emerald-300 px-4 py-2 text-xs font-mono text-center flex items-center justify-center gap-2">
          <span>{syncNotice}</span>
        </div>
      )}

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Tier: Net Worth Sovereign Balance */}
        <NetWorthCard data={wealth} />

        {/* Bank & Faction Vault Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <BankInvestmentCard investment={bank} />
          </div>
          <div>
            <VaultCard data={vault} onBalanceUpdated={loadAllData} />
          </div>
        </div>

        {/* Mugging Casualties & Defense Hub */}
        <MuggingsHub data={muggings} />

        {/* Itemized Travel & Bazaar Ledger (COGS) */}
        <CogsLedger data={ledger} />

        {/* Permanent Historical Cash Flow Stream */}
        <CashFlowStream logs={logs} />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-[#090d16] py-6 text-center text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            TornTreasury OS &bull; Personal Financial Tracker &bull; Single-User Security
          </div>
          <div className="text-[11px] text-slate-600">
            Powered by Node.js/Express + PostgreSQL + Next.js App Router
          </div>
        </div>
      </footer>
    </div>
  );
}
