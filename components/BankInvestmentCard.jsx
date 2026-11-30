'use client';

import React, { useState, useEffect } from 'react';
import { formatCurrency } from '../lib/utils';
import { Landmark, Timer, Sparkles, CheckCircle2 } from 'lucide-react';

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
      <div className="glass-panel rounded-3xl p-6 flex flex-col items-center justify-center min-h-[240px]">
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
    <div className="glass-panel rounded-3xl p-5 sm:p-7 shadow-xl relative overflow-hidden transition-all h-full flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.06] gap-2.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
              Torn City Bank Vault
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20">
                {investment.duration_days}d Term
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Compounding interest term investment</p>
          </div>
        </div>

        <div>
          {investment.is_matured ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
              <CheckCircle2 className="w-3.5 h-3.5" /> Matured
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20">
              <Timer className="w-3.5 h-3.5 animate-pulse" /> In Progress
            </span>
          )}
        </div>
      </div>

      {/* Figures Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 my-auto py-4">
        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium block truncate">Principal Deposited</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums truncate">
            {formatCurrency(investment.principal)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Principal Locked</span>
        </div>

        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium block truncate">Interest Yield</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums truncate">
            +{investment.interest_rate}%
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Merits Factor</span>
        </div>

        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium block truncate">Accrued Interest (Live)</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums flex items-center gap-1 truncate">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 animate-pulse shrink-0" />
            <span>{formatCurrency(liveAccruedProfit)}</span>
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">of {formatCurrency(investment.expected_profit)}</span>
        </div>

        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium block truncate">Total at Maturity</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-blue-600 dark:text-blue-300 mt-1 tabular-nums truncate">
            {formatCurrency(investment.total_at_maturity)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Principal + Dividends</span>
        </div>
      </div>

      {/* Progress & Countdown */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-100/80 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-white/[0.06]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 mb-2 font-mono text-xs">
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

        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-zinc-900 border border-slate-300/60 dark:border-white/[0.05] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-teal-400 to-emerald-400 rounded-full transition-all duration-1000"
            style={{ width: `${currentProgressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
