'use client';

import React, { useState, useEffect } from 'react';
import { BankInvestment } from '../lib/api';
import { formatCurrency } from '../lib/utils';
import { Landmark, Timer, TrendingUp, Sparkles, CheckCircle2 } from 'lucide-react';

interface BankInvestmentCardProps {
  investment: BankInvestment | null;
}

export function BankInvestmentCard({ investment }: BankInvestmentCardProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [liveAccruedProfit, setLiveAccruedProfit] = useState<number>(0);

  useEffect(() => {
    if (!investment) return;

    setSecondsRemaining(investment.remaining_seconds);
    setLiveAccruedProfit(investment.accrued_profit);

    const interval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const remaining = Math.max(0, investment.maturity_timestamp - now);
      setSecondsRemaining(remaining);

      // Recalculate dynamic accrued profit to the second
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
      <div className="bg-[#0e1422] border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col items-center justify-center min-h-[220px]">
        <Landmark className="w-10 h-10 text-slate-600 mb-2" />
        <p className="text-slate-400 font-mono text-sm">No active Torn City Bank investment found.</p>
        <p className="text-slate-500 text-xs mt-1">Invest at Torn City Bank to earn guaranteed interest.</p>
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
    <div className="bg-[#0e1422] border border-blue-900/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
              Torn City Bank Vault
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                {investment.duration_days} Days Lock
              </span>
            </h2>
            <p className="text-xs text-slate-400">Guaranteed principal with compounding dividend interest</p>
          </div>
        </div>

        {investment.is_matured ? (
          <span className="flex items-center gap-1 text-xs font-mono px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 className="w-3.5 h-3.5" /> Matured & Ready!
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30">
            <Timer className="w-3.5 h-3.5 animate-pulse" /> Active Term
          </span>
        )}
      </div>

      {/* Main Figures Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
        <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800/80">
          <span className="text-xs text-slate-400 font-mono">Invested Principal</span>
          <div className="text-xl font-mono font-bold text-white mt-1">
            {formatCurrency(investment.principal)}
          </div>
          <span className="text-[10px] text-blue-400 font-mono">Max $2B Cap</span>
        </div>

        <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800/80">
          <span className="text-xs text-slate-400 font-mono">Interest Rate</span>
          <div className="text-xl font-mono font-bold text-emerald-400 mt-1">
            +{investment.interest_rate}%
          </div>
          <span className="text-[10px] text-slate-400 font-mono">10/10 Merits Applied</span>
        </div>

        <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800/80">
          <span className="text-xs text-slate-400 font-mono">Accrued Interest (Live)</span>
          <div className="text-xl font-mono font-bold text-emerald-400 mt-1 flex items-center gap-1">
            <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
            {formatCurrency(liveAccruedProfit)}
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            of {formatCurrency(investment.expected_profit)} expected
          </span>
        </div>

        <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800/80">
          <span className="text-xs text-slate-400 font-mono">Total Payout at Maturity</span>
          <div className="text-xl font-mono font-bold text-blue-300 mt-1">
            {formatCurrency(investment.total_at_maturity)}
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Principal + Profit</span>
        </div>
      </div>

      {/* Maturity Countdown & Animated Progress Bar */}
      <div className="mt-5 p-4 rounded-xl bg-slate-950/80 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 font-mono text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Timer className="w-4 h-4 text-blue-400" />
            <span>Time to Maturity:</span>
            <span className="text-white font-bold tracking-wider">
              {days}d {hours}h {minutes}m {seconds}s
            </span>
          </div>
          <div className="text-blue-400 font-bold">
            {currentProgressPercent.toFixed(1)}% Completed
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-400 rounded-full transition-all duration-1000"
            style={{ width: `${currentProgressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
