'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw, Clock, Key, Settings, X, Check, AlertTriangle, ExternalLink, Activity, Zap } from 'lucide-react';
import { api, KeyStatus, RateLimitInfo } from '../lib/api';

interface HeaderProps {
  lastSynced: number | null;
  onSync: () => Promise<void>;
  isSyncing: boolean;
  backendOnline: boolean;
  rateLimit: RateLimitInfo | null;
  onKeyUpdated?: () => void;
}

export function Header({ lastSynced, onSync, isSyncing, backendOnline, rateLimit, onKeyUpdated }: HeaderProps) {
  const [tctTime, setTctTime] = useState<string>('');
  const [localTime, setLocalTime] = useState<string>('');
  const [showSettings, setShowSettings] = useState(false);
  const [keyStatus, setKeyStatus] = useState<KeyStatus | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [clearDemoCheck, setClearDemoCheck] = useState(true);
  const [savingKey, setSavingKey] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    function updateClocks() {
      const now = new Date();
      const utcHours = String(now.getUTCHours()).padStart(2, '0');
      const utcMinutes = String(now.getUTCMinutes()).padStart(2, '0');
      const utcSeconds = String(now.getUTCSeconds()).padStart(2, '0');
      setTctTime(`${utcHours}:${utcMinutes}:${utcSeconds} TCT`);

      const locHours = String(now.getHours()).padStart(2, '0');
      const locMinutes = String(now.getMinutes()).padStart(2, '0');
      const locSeconds = String(now.getSeconds()).padStart(2, '0');
      setLocalTime(`${locHours}:${locMinutes}:${locSeconds} Local`);
    }

    updateClocks();
    const interval = setInterval(updateClocks, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (backendOnline) {
      api.getKeyStatus().then(setKeyStatus).catch(() => null);
    }
  }, [backendOnline]);

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim()) return;

    setSavingKey(true);
    setSettingsMsg(null);
    try {
      await api.updateKey(apiKeyInput.trim(), clearDemoCheck);
      setSettingsMsg({ type: 'success', text: 'Torn API Key validated and connected! Live data pulled.' });
      setApiKeyInput('');
      const updatedStatus = await api.getKeyStatus();
      setKeyStatus(updatedStatus);
      if (onKeyUpdated) onKeyUpdated();
      setTimeout(() => setShowSettings(false), 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to validate key';
      setSettingsMsg({ type: 'error', text: msg });
    } finally {
      setSavingKey(false);
    }
  };

  const handleClearDemoOnly = async () => {
    if (!confirm('Clear the initial sample seed records from your database?')) return;
    try {
      await api.clearDemoData();
      alert('Sample demo data cleared.');
      if (onKeyUpdated) onKeyUpdated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error clearing demo data');
    }
  };

  // Determine rate limit colors & fill
  const used = rateLimit?.used ?? 0;
  const limit = rateLimit?.limit ?? 100;
  const remaining = rateLimit?.remaining ?? 100;
  const usagePercent = Math.min(100, Math.round((used / limit) * 100));

  let rateBadgeColor = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400';
  let rateFillColor = 'bg-emerald-400';
  if (used >= 80) {
    rateBadgeColor = 'border-red-500/40 bg-red-500/15 text-red-400 animate-pulse';
    rateFillColor = 'bg-red-500';
  } else if (used >= 50) {
    rateBadgeColor = 'border-amber-500/40 bg-amber-500/10 text-amber-400';
    rateFillColor = 'bg-amber-400';
  }

  return (
    <>
      <header className="border-b border-slate-800/80 bg-[#0b101b]/90 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Brand & Identity */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500/20 to-emerald-950 border border-emerald-500/40 flex items-center justify-center shadow-lg shadow-emerald-950/50">
              <span className="text-emerald-400 font-mono font-black text-xl tracking-tighter">TT</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  TornTreasury
                  <span className="text-[10px] font-mono tracking-widest uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    OS v1.0
                  </span>
                </h1>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Every Single Penny. Every Single Mug. Complete Financial Sovereignty.
              </p>
            </div>
          </div>

          {/* Status, Dual Clock, Rate Limit & Controls */}
          <div className="flex flex-wrap items-center gap-2.5 md:gap-3.5">
            {/* Dual Clock Ticker */}
            <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg font-mono text-xs shadow-inner">
              <Clock className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span className="font-bold text-emerald-400">{tctTime || '--:--:-- TCT'}</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-300">{localTime || '--:--:-- Local'}</span>
            </div>

            {/* API Calls Meter (100 / min limit) */}
            <div
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border font-mono text-xs shadow-inner cursor-help transition-all ${rateBadgeColor}`}
              title={`Torn API Rate Limit: ${used} / ${limit} calls made in the last 60 seconds (${remaining} remaining). Limit is 100 requests per minute.`}
            >
              <div className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span className="font-bold tracking-tight">
                  {used}<span className="text-slate-500 font-normal">/{limit}</span>
                </span>
                <span className="text-[10px] text-slate-400 hidden sm:inline">calls/min</span>
              </div>

              {/* Mini gauge bar */}
              <div className="w-12 h-1.5 bg-slate-950/80 rounded-full overflow-hidden border border-slate-800 hidden sm:block">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${rateFillColor}`}
                  style={{ width: `${Math.max(4, usagePercent)}%` }}
                />
              </div>
            </div>

            {/* Mode Indicator / Key Status Pill */}
            <button
              onClick={() => setShowSettings(true)}
              className={`flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-lg border transition-all ${
                keyStatus?.is_configured
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 animate-pulse'
              }`}
              title="Click to configure your Torn API Key"
            >
              <Key className="w-3.5 h-3.5" />
              <span>{keyStatus?.is_configured ? 'Key Connected' : 'Demo Mode (Add Key)'}</span>
            </button>

            {/* Settings Modal Toggle */}
            <button
              onClick={() => setShowSettings(true)}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Settings & API Limits"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Sync Button */}
            <button
              onClick={onSync}
              disabled={isSyncing}
              className="flex items-center gap-2 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-medium text-xs rounded-lg transition-all shadow-md shadow-emerald-950/40 active:scale-95 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Settings / API Key Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1422] border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setShowSettings(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white font-mono">Torn API Key & Rate Limits</h3>
                <p className="text-xs text-slate-400">Manage account credentials and inspect API call quota</p>
              </div>
            </div>

            {/* Live Rate Limit Box */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 mb-4 font-mono">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-emerald-400" /> 60-Second Rate Limit Window
                </span>
                <span className={`font-bold ${used >= 80 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {used} / {limit} calls used
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800 mb-2">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${rateFillColor}`}
                  style={{ width: `${Math.max(3, usagePercent)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Remaining Quota: <strong className="text-white">{remaining} calls</strong></span>
                {rateLimit?.reset_in_seconds ? (
                  <span>Decay resets in: <strong className="text-emerald-400">{rateLimit.reset_in_seconds}s</strong></span>
                ) : (
                  <span>Window fresh (0s queue)</span>
                )}
              </div>
            </div>

            {/* Key Status Pill */}
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 mb-4 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Account Mode:</span>
                <span className={keyStatus?.is_configured ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                  {keyStatus?.is_configured ? 'Live Mode Active' : 'Demo / Sample Mode'}
                </span>
              </div>
              {keyStatus?.masked_key && (
                <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-800/80">
                  <span className="text-slate-500">Active Key:</span>
                  <span className="text-slate-300 font-semibold">{keyStatus.masked_key}</span>
                </div>
              )}
            </div>

            {/* Form */}
            <form onSubmit={handleSaveKey} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1">
                  Enter Your Torn City API Key:
                </label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste 16-character Torn API key..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm font-mono text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                  required
                />
                <span className="text-[11px] text-slate-500 font-mono mt-1 block">
                  Requires <strong>Limited Access</strong> or <strong>Full Access</strong> key from{' '}
                  <a
                    href="https://www.torn.com/preferences.php#tab=api"
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 hover:underline inline-flex items-center gap-0.5"
                  >
                    Torn Preferences &gt; API Keys <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="clearDemo"
                  checked={clearDemoCheck}
                  onChange={(e) => setClearDemoCheck(e.target.checked)}
                  className="rounded border-slate-800 text-emerald-500 focus:ring-0 bg-slate-950"
                />
                <label htmlFor="clearDemo" className="text-xs text-slate-300 font-mono cursor-pointer">
                  Wipe sample demo records & replace with my genuine Torn City data
                </label>
              </div>

              {settingsMsg && (
                <div
                  className={`p-3 rounded-lg text-xs font-mono flex items-center gap-2 ${
                    settingsMsg.type === 'success'
                      ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/30'
                      : 'bg-red-950/40 text-red-400 border border-red-500/30'
                  }`}
                >
                  {settingsMsg.type === 'success' ? <Check className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                  <span>{settingsMsg.text}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClearDemoOnly}
                  className="px-3 py-2 text-xs font-mono text-slate-400 hover:text-red-400 transition-colors"
                >
                  Clear Demo Data Only
                </button>
                <button
                  type="submit"
                  disabled={savingKey}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-mono text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-950/50"
                >
                  {savingKey ? 'Validating with Torn...' : 'Save & Sync Live Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
