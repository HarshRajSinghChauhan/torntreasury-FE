'use client';

import React, { useState, useEffect } from 'react';
import { formatCurrency } from '../lib/utils';
import { Landmark, Timer, Sparkles, CheckCircle2, Lock, TrendingUp, CalendarCheck2 } from 'lucide-react';

export function BankInvestmentCard({ investment }) {
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [liveAccruedProfit, setLiveAccruedProfit] = useState(0);

  useEffect(() => {
    if (!investment) return;

    setSecondsRemaining(investment.remaining_seconds);
    setLiveAccruedProfit(investment.accrued_profit);

    const interval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const remaining = Math.max(0, investment.maturity_timestamp - now);
      setSecondsRemaining(remaining);

      const started = investment.started_timestamp;
      const duration = Math.max(1, investment.maturity_timestamp - started);
      const elapsed = Math.max(0, Math.min(now - started, duration));
      const ratio = elapsed / duration;
      const profit = investment.expected_profit * ratio;
      setLiveAccruedProfit(Math.round(profit * 100) / 100);
    }, 1000);

    return () => clearInterval(interval);
  }, [investment]);

  if (!investment) {
    return (
      <div className="glass-panel rounded-3xl p-6 flex flex-col items-center justify-center min-h-[240px] border-blue-200/70 dark:border-blue-500/20">
        <Landmark className="w-8 h-8 text-slate-400 dark:text-zinc-600 mb-2" />
        <p className="text-slate-500 dark:text-zinc-400 font-mono text-xs">No active Torn City Bank investment found.</p>
        <p className="text-slate-400 dark:text-zinc-600 text-[11px] mt-1">Invest at the City Bank to earn guaranteed interest dividends.</p>
      </div>
    );
  }

  const days = Math.floor(secondsRemaining / 86400);
  const hours = Math.floor((secondsRemaining % 86400) / 3600);
  const minutes = Math.floor((secondsRemaining % 3600) / 60);
  const seconds = secondsRemaining % 60;

  const totalDuration = Math.max(1, investment.maturity_timestamp - investment.started_timestamp);
  const elapsedSec = totalDuration - secondsRemaining;
  const currentProgressPercent = Math.min(100, Math.max(0, (elapsedSec / totalDuration) * 100));

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all h-full flex flex-col justify-between border-blue-200/80 dark:border-blue-500/20">
      {/* Subtle Blue Ambient Radial Glow */}
      <div className="absolute -top-20 -left-20 w-72 h-72 bg-blue-500/[0.10] dark:bg-blue-500/[0.12] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 right-1/4 w-64 h-64 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.05] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-2.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 shadow-sm">
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
              Torn City Bank Vault
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/25">
                {investment.duration_days}d Term
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Compounding interest term investment</p>
          </div>
        </div>

        <div>
          {investment.is_matured ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25">
              <CheckCircle2 className="w-3.5 h-3.5" /> Matured
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/25">
              <Timer className="w-3.5 h-3.5 animate-pulse" /> In Progress
            </span>
          )}
        </div>
      </div>

      {/* Figures Grid */}
      <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5 my-auto py-4 sm:py-5">
        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] hover:border-blue-300 dark:hover:border-blue-500/30 transition-colors min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Principal Deposited</span>
            <Lock className="w-3.5 h-3.5 text-blue-500/70 dark:text-blue-400/70 shrink-0" />
          </div>
          <div className="text-sm sm:text-lg lg:text-xl font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {formatCurrency(investment.principal)}
          </div>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">Principal Locked</span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] hover:border-emerald-300 dark:hover:border-emerald-500/30 transition-colors min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Interest Yield</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="text-sm sm:text-lg lg:text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums truncate">
            +{investment.interest_rate}%
          </div>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">Merits Factor</span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-emerald-50/50 dark:bg-[#0d1822]/80 border border-emerald-200/80 dark:border-emerald-500/20 hover:border-emerald-300 dark:hover:border-emerald-500/35 transition-colors min-w-0">
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium block truncate">Accrued Interest (Live)</span>
          <div className="text-sm sm:text-lg lg:text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 animate-pulse shrink-0" />
            <span className="truncate">{formatCurrency(liveAccruedProfit)}</span>
          </div>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">of {formatCurrency(investment.expected_profit)}</span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] hover:border-blue-300 dark:hover:border-blue-500/30 transition-colors min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Total at Maturity</span>
            <CalendarCheck2 className="w-3.5 h-3.5 text-blue-500/80 dark:text-blue-400/80 shrink-0" />
          </div>
          <div className="text-sm sm:text-lg lg:text-xl font-mono font-bold text-blue-600 dark:text-blue-300 mt-1.5 tabular-nums truncate">
            {formatCurrency(investment.total_at_maturity)}
          </div>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">Principal + Dividends</span>
        </div>
      </div>

      {/* Progress & Countdown */}
      <div className="relative p-3.5 sm:p-4 rounded-2xl bg-slate-100/90 dark:bg-[#090d16]/85 border border-slate-200/80 dark:border-white/[0.07]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 mb-2.5 font-mono text-xs">
          <div className="flex items-center gap-2 text-slate-700 dark:text-zinc-300 flex-wrap">
            <Timer className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="text-slate-500 dark:text-zinc-400">Countdown:</span>
            <span className="text-slate-900 dark:text-white font-semibold tabular-nums tracking-wider">
              {days}d {hours}h {minutes}m {seconds}s
            </span>
          </div>
          <div className="text-blue-600 dark:text-blue-400 font-semibold tabular-nums text-left sm:text-right">
            {currentProgressPercent.toFixed(1)}% Completed
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-zinc-900/90 border border-slate-300/60 dark:border-white/[0.06] overflow-hidden p-[1px]">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 rounded-full transition-all duration-1000 shadow-[0_0_12px_rgba(45,212,191,0.45)]"
            style={{ width: `${currentProgressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
