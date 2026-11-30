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
import { AlertCircle, LayoutDashboard, Shield, Landmark, Plane, Activity } from 'lucide-react';

export default function Home() {
  const [wealth, setWealth] = useState<WealthOverview | null>(null);
  const [bank, setBank] = useState<BankInvestment | null>(null);
  const [muggings, setMuggings] = useState<MuggingsData | null>(null);
  const [ledger, setLedger] = useState<LedgerData | null>(null);
  const [vault, setVault] = useState<VaultData | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [keyStatus, setKeyStatus] = useState<KeyStatus | null>(null);
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);

  const [activeTab, setActiveTab] = useState<'overview' | 'bank_vault' | 'muggings' | 'ledger' | 'logs'>('overview');
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const loadAllData = useCallback(async () => {
    try {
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

      const isOnline = !!(wealthRes || statusRes || bankRes || muggingsRes);
      setBackendOnline(isOnline);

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
    const interval = setInterval(loadAllData, 30000);
    return () => clearInterval(interval);
  }, [loadAllData]);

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

  const navTabs = [
    { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
    { id: 'bank_vault', label: 'Bank & Vault Reserves', icon: Landmark },
    { id: 'muggings', label: 'Mugging Defense', icon: Shield },
    { id: 'ledger', label: 'Travel & COGS Ledger', icon: Plane },
    { id: 'logs', label: 'Audit Trail', icon: Activity }
  ] as const;

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-black">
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
        <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-300 px-4 py-2.5 text-xs font-mono text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Demo Mode Active</strong>: You are viewing sample seed data. Click the <strong>&quot;Add Key&quot;</strong> button in the top bar to connect your real Torn City account!
          </span>
        </div>
      )}

      {/* Sync Status Banner */}
      {syncNotice && (
        <div className="bg-emerald-500/10 border-b border-emerald-500/20 text-emerald-300 px-4 py-2 text-xs font-mono text-center flex items-center justify-center gap-2">
          <span>{syncNotice}</span>
        </div>
      )}

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-1 sm:gap-1.5 p-1 rounded-2xl bg-zinc-900/40 border border-white/[0.06] backdrop-blur-md overflow-x-auto no-scrollbar scroll-smooth">
          {navTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white/[0.08] text-white shadow-sm font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-400' : 'text-zinc-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Views Based on Active Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-4 sm:space-y-6">
            <NetWorthCard data={wealth} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch">
              <div className="lg:col-span-2 flex flex-col">
                <BankInvestmentCard investment={bank} />
              </div>
              <div className="flex flex-col">
                <VaultCard data={vault} onBalanceUpdated={loadAllData} />
              </div>
            </div>
            <MuggingsHub data={muggings} />
            <CogsLedger data={ledger} />
            <CashFlowStream logs={logs} />
          </div>
        )}

        {activeTab === 'bank_vault' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch">
              <div className="lg:col-span-2 flex flex-col">
                <BankInvestmentCard investment={bank} />
              </div>
              <div className="flex flex-col">
                <VaultCard data={vault} onBalanceUpdated={loadAllData} />
              </div>
            </div>
            <NetWorthCard data={wealth} />
          </div>
        )}

        {activeTab === 'muggings' && (
          <div className="space-y-4 sm:space-y-6">
            <MuggingsHub data={muggings} />
            <CashFlowStream logs={logs.filter(l => l.category === 'Attacking' || l.category === 'Hospital')} />
          </div>
        )}

        {activeTab === 'ledger' && (
          <div className="space-y-4 sm:space-y-6">
            <CogsLedger data={ledger} />
            <CashFlowStream logs={logs.filter(l => l.category === 'Travel' || l.category === 'Item market' || l.category === 'Shops')} />
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="space-y-4 sm:space-y-6">
            <CashFlowStream logs={logs} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#07090e] py-6 text-center text-xs text-zinc-500 font-mono">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            TornTreasury OS &bull; Personal Financial Sovereignty &bull; Single-User Encrypted Security
          </div>
          <div className="text-[11px] text-zinc-600">
            Node.js/Express + PostgreSQL + Next.js App Router
          </div>
        </div>
      </footer>
    </div>
  );
}
