'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw, Clock, Key, Settings, X, Check, AlertTriangle, ExternalLink, Zap, Sun, Moon, Menu, LogOut, User } from 'lucide-react';
import { api } from '../lib/api';
import { useTheme } from './ThemeProvider';

export function Header({ user, onLogout, lastSynced, onSync, isSyncing, backendOnline, rateLimit, onKeyUpdated, onOpenMobileMenu }) {
  const { theme, toggleTheme, setTheme, mounted } = useTheme();
  const [tctTime, setTctTime] = useState('');
  const [localTime, setLocalTime] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [keyStatus, setKeyStatus] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [clearDemoCheck, setClearDemoCheck] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState(null);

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
    if (backendOnline && user?.id) {
      api.getKeyStatus().then(setKeyStatus).catch(() => null);
    } else {
      setKeyStatus(null);
    }
  }, [backendOnline, user?.id]);

  const handleSaveKey = async (e) => {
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
    } catch (err) {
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
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error clearing demo data');
    }
  };

  const used = rateLimit?.used ?? 0;
  const limit = rateLimit?.limit ?? 100;
  const remaining = rateLimit?.remaining ?? 100;
  const usagePercent = Math.min(100, Math.round((used / limit) * 100));

  let rateColor = 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20';
  let rateFill = 'bg-emerald-500 dark:bg-emerald-400';
  if (used >= 80) {
    rateColor = 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 animate-pulse';
    rateFill = 'bg-rose-500';
  } else if (used >= 50) {
    rateColor = 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/25';
    rateFill = 'bg-amber-500 dark:bg-amber-400';
  }

  return (
    <>
      <header className="border-b border-slate-200/80 dark:border-white/[0.06] bg-white/80 dark:bg-[#07090e]/80 backdrop-blur-xl sticky top-0 z-40 transition-colors w-full">
        <div className="w-full px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo & Brand Identity */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {onOpenMobileMenu && (
              <button
                type="button"
                onClick={onOpenMobileMenu}
                className="lg:hidden p-2 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white transition-all shrink-0"
                aria-label="Open navigation menu"
                title="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-[1px] shadow-lg shadow-emerald-500/10 shrink-0">
              <div className="w-full h-full bg-white dark:bg-[#080a10] rounded-[11px] flex items-center justify-center">
                <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-xs sm:text-sm tracking-tight">TT</span>
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-semibold text-slate-900 dark:text-white tracking-tight text-sm truncate">TornTreasury</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-white/[0.08] hidden sm:inline-block shrink-0">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 hidden lg:block">
                Personal Financial Operating System
              </p>
            </div>
          </div>

          {/* Right Header Widgets */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Dual Clocks Capsule */}
            <div className="hidden md:flex items-center gap-2.5 bg-slate-100 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/[0.07] px-3 py-1 rounded-full text-xs font-mono text-slate-700 dark:text-zinc-300">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">{tctTime || '--:--:-- TCT'}</span>
              <span className="text-slate-300 dark:text-zinc-600">|</span>
              <span className="text-slate-500 dark:text-zinc-400 tabular-nums">{localTime || '--:--:-- Local'}</span>
            </div>

            {/* Rate Limit Pill */}
            <div
              className={`hidden xs:flex items-center gap-1 sm:gap-2 px-2 sm:px-2.5 py-1 rounded-full border text-[11px] sm:text-xs font-mono transition-all ${rateColor}`}
              title={`Torn API Rate Limit: ${used}/${limit} calls in rolling 60s (${remaining} left).`}
            >
              <Zap className="w-3 h-3 shrink-0" />
              <span className="tabular-nums font-semibold">{used}</span>
              <span className="text-slate-400 dark:text-zinc-500">/</span>
              <span className="text-slate-600 dark:text-zinc-400 tabular-nums">{limit}</span>
              <div className="w-8 h-1 bg-slate-200 dark:bg-black/40 rounded-full overflow-hidden ml-0.5 hidden sm:block">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${rateFill}`}
                  style={{ width: `${Math.max(6, usagePercent)}%` }}
                />
              </div>
            </div>

            {/* API Key Status Pill (always visible on sm+; on mobile only when unconfigured as an alert) */}
            <button
              onClick={() => setShowSettings(true)}
              className={`${
                keyStatus?.is_configured ? 'hidden sm:flex' : 'flex'
              } items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-mono border transition-all ${
                keyStatus?.is_configured
                  ? 'bg-slate-100 hover:bg-slate-200/70 dark:bg-white/[0.03] dark:hover:bg-white/[0.06] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-300'
                  : 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 animate-pulse'
              }`}
              title={keyStatus?.is_configured ? 'API Connected' : 'Connect Torn API Key'}
              aria-label={keyStatus?.is_configured ? 'API Connected' : 'Connect Torn API Key'}
            >
              <Key className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">
                {keyStatus?.is_configured ? 'API Connected' : 'Add Key'}
              </span>
            </button>

            {/* Theme Toggle Button (desktop/tablet; mobile uses drawer or settings modal) */}
            <button
              onClick={toggleTheme}
              className="hidden sm:inline-flex p-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-all"
              title={mounted && theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle color theme"
            >
              {mounted && theme === 'light' ? (
                <Moon className="w-3.5 h-3.5 text-slate-700" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              )}
            </button>

            {/* Settings Toggle */}
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 sm:p-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-all"
              title="Settings & API Limits"
              aria-label="Settings and API Limits"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>

            {/* Sync Now Button */}
            <button
              onClick={onSync}
              disabled={isSyncing}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-300 dark:disabled:bg-zinc-800 text-zinc-950 font-semibold text-[11px] sm:text-xs rounded-full transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing' : 'Sync'}</span>
            </button>

            {/* Logout Button (desktop/tablet; mobile uses drawer) */}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="hidden sm:inline-flex p-1.5 rounded-full bg-slate-100 hover:bg-rose-50 dark:bg-white/[0.04] dark:hover:bg-rose-500/15 border border-slate-200 dark:border-white/[0.08] hover:border-rose-300 dark:hover:border-rose-500/30 text-slate-600 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 transition-all"
                title={`Sign out (${user?.email || 'account'})`}
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-[#0c0e17] border border-slate-200 dark:border-white/[0.1] rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 shadow-2xl relative">
            <button
              onClick={() => setShowSettings(false)}
              className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors p-1.5"
              aria-label="Close settings"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5 pr-8">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <Key className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">Account &amp; Torn API Settings</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 truncate flex items-center gap-1.5 flex-wrap">
                  <User className="w-3 h-3 shrink-0" />
                  <span className="truncate">{user?.email || 'Authenticated User'}</span>
                  {keyStatus?.masked_key && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                      {keyStatus.masked_key}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Appearance Toggle Row */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200 dark:border-white/[0.06] mb-4 flex flex-col xs:flex-row xs:items-center justify-between gap-2.5">
              <div>
                <div className="text-xs font-medium text-slate-800 dark:text-zinc-200">Interface Theme</div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">Switch between Dark Tactical and Light mode</div>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/80 dark:bg-zinc-950 border border-slate-300/70 dark:border-white/[0.08] self-start xs:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    theme === 'light'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    theme === 'dark'
                      ? 'bg-zinc-800 text-white shadow-sm'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            {/* Rate Limit Box */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200 dark:border-white/[0.06] mb-4 font-mono">
              <div className="flex items-center justify-between text-xs mb-2 gap-2">
                <span className="text-slate-700 dark:text-zinc-300 flex items-center gap-1.5 font-medium">
                  <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" /> Rolling 60s Call Quota
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold tabular-nums shrink-0">
                  {used} / {limit} calls
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-zinc-950 rounded-full overflow-hidden border border-slate-300/60 dark:border-white/[0.05] mb-2">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${rateFill}`}
                  style={{ width: `${Math.max(4, usagePercent)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                <span>Remaining: <strong className="text-slate-900 dark:text-white tabular-nums">{remaining} calls</strong></span>
                {rateLimit?.reset_in_seconds ? (
                  <span>Decay resets in: <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">{rateLimit.reset_in_seconds}s</strong></span>
                ) : (
                  <span>Window clear</span>
                )}
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveKey} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                  {keyStatus?.is_configured ? 'Update / Replace Torn API Key' : 'Connect Torn API Key'}
                </label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste 16-character Torn key..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-950/80 border border-slate-300 dark:border-white/[0.1] rounded-xl text-base sm:text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                  required
                />
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1.5 block">
                  Requires <strong>Limited Access</strong> or <strong>Full Access</strong> from{' '}
                  <a
                    href="https://www.torn.com/preferences.php#tab=api"
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5"
                  >
                    Torn Preferences &gt; API Keys <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </span>
              </div>

              <div className="flex items-start sm:items-center gap-2.5 pt-1">
                <input
                  type="checkbox"
                  id="clearDemo"
                  checked={clearDemoCheck}
                  onChange={(e) => setClearDemoCheck(e.target.checked)}
                  className="rounded border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-emerald-500 focus:ring-0 w-4 h-4 cursor-pointer mt-0.5 sm:mt-0 shrink-0"
                />
                <label htmlFor="clearDemo" className="text-xs text-slate-600 dark:text-zinc-300 cursor-pointer leading-snug">
                  Wipe sample seed data and replace with live account data
                </label>
              </div>

              {settingsMsg && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    settingsMsg.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20'
                      : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20'
                  }`}
                >
                  {settingsMsg.type === 'success' ? <Check className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                  <span>{settingsMsg.text}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={handleClearDemoOnly}
                  className="text-xs text-slate-500 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                >
                  Clear Demo Data Only
                </button>
                <button
                  type="submit"
                  disabled={savingKey}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-300 dark:disabled:bg-zinc-800 text-zinc-950 font-semibold text-xs rounded-xl transition-all shadow-md shadow-emerald-500/20"
                >
                  {savingKey ? 'Validating...' : 'Save & Sync Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
