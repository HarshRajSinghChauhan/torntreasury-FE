'use client';

import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, Key, Eye, EyeOff, ArrowRight, AlertTriangle, ExternalLink, Sun, Moon } from 'lucide-react';
import { api } from '../lib/api';
import { useTheme } from './ThemeProvider';

export function AuthScreen({ onAuthenticated }) {
  const { theme, toggleTheme, mounted } = useTheme();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tornApiKey, setTornApiKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      let data;
      if (mode === 'login') {
        data = await api.login(email.trim(), password);
      } else {
        data = await api.signup(email.trim(), password, tornApiKey.trim() || null);
      }

      if (data?.token && data?.user) {
        onAuthenticated(data.token, data.user);
      } else {
        throw new Error('Unexpected authentication response from server.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#f4f6fa] dark:bg-[#07090e] text-slate-900 dark:text-zinc-100 flex flex-col justify-center items-center p-4 py-14 sm:py-8 relative overflow-hidden transition-colors duration-200">
      {/* Ambient Background Glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/[0.10] dark:bg-emerald-500/[0.12] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-teal-500/[0.08] dark:bg-teal-500/[0.10] rounded-full blur-3xl pointer-events-none" />

      {/* Theme Toggle */}
      <div className="absolute top-4 right-4 z-10">
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-full bg-white/80 dark:bg-zinc-900/70 border border-slate-200 dark:border-white/[0.08] text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white shadow-sm transition-all"
          aria-label="Toggle color theme"
        >
          {mounted && theme === 'light' ? (
            <Moon className="w-4 h-4 text-slate-700" />
          ) : (
            <Sun className="w-4 h-4 text-amber-400" />
          )}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-[1.5px] shadow-xl shadow-emerald-500/20 mb-3">
            <div className="w-full h-full bg-white dark:bg-[#080a10] rounded-[14px] flex items-center justify-center">
              <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-lg tracking-tight">TT</span>
            </div>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            TornTreasury
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Multi-User Torn City Financial Operating System
          </p>
        </div>

        {/* Auth Card */}
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl border border-slate-200/80 dark:border-white/[0.08]">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] mb-6 text-xs font-mono">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className={`py-2 rounded-lg transition-all font-semibold ${
                mode === 'login'
                  ? 'bg-white dark:bg-emerald-500/15 text-slate-900 dark:text-emerald-300 border border-slate-200 dark:border-emerald-500/30 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(null); }}
              className={`py-2 rounded-lg transition-all font-semibold ${
                mode === 'signup'
                  ? 'bg-white dark:bg-emerald-500/15 text-slate-900 dark:text-emerald-300 border border-slate-200 dark:border-emerald-500/30 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-zinc-950/80 border border-slate-300 dark:border-white/[0.1] rounded-xl text-base sm:text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-zinc-950/80 border border-slate-300 dark:border-white/[0.1] rounded-xl text-base sm:text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-300"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Optional Torn API Key on Signup */}
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                  Torn API Key <span className="text-slate-400 dark:text-zinc-500 font-normal">(Optional — can add later)</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    value={tornApiKey}
                    onChange={(e) => setTornApiKey(e.target.value)}
                    placeholder="16-character Torn key"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-zinc-950/80 border border-slate-300 dark:border-white/[0.1] rounded-xl text-base sm:text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1.5 block">
                  Encrypted at rest.{' '}
                  <a
                    href="https://www.torn.com/preferences.php#tab=api"
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5"
                  >
                    Get key in Torn Preferences <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl text-xs bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/25 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-300 dark:disabled:bg-zinc-800 text-zinc-950 font-semibold text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              <span>
                {submitting
                  ? (mode === 'login' ? 'Authenticating...' : 'Creating Account...')
                  : (mode === 'login' ? 'Sign In to Treasury' : 'Create Isolated Account')}
              </span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-white/[0.06] flex items-center justify-center gap-2 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Per-user isolated UUID ledger &amp; JWT session</span>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] font-mono text-slate-500 dark:text-zinc-500">
          Built by{' '}
          <a
            href="https://www.torn.com/profiles.php?XID=4192781"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-slate-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            AuraFarm [4192781]
          </a>
        </p>
      </div>
    </div>
  );
}
