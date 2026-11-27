'use client';

import React from 'react';
import { WealthOverview } from '../lib/api';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import { Wallet, Landmark, Shield, TrendingUp, CircleDollarSign, Coins, Gem, Boxes, ArrowUpRight } from 'lucide-react';

interface NetWorthCardProps {
  data: WealthOverview | null;
}

export function NetWorthCard({ data }: NetWorthCardProps) {
  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-8 animate-pulse">
        <div className="h-6 w-48 bg-zinc-800/60 rounded-full mb-4"></div>
        <div className="h-14 w-80 bg-zinc-800/60 rounded-xl mb-6"></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-24 bg-zinc-800/40 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  const { latest, breakdown } = data;
  const totalNetWorth = latest.total_net_worth || 0;

  const assetTiles = [
    { label: 'Item Inventory', amount: latest.items_value || 0, icon: Boxes, color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
    { label: 'Faction Vault', amount: latest.faction_vault || 0, icon: Shield, color: 'text-pink-400', bg: 'bg-pink-500/10', border: 'border-pink-500/20' },
    { label: 'Cash on Hand', amount: latest.pocket_money || 0, icon: Wallet, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    { label: 'Points Market', amount: latest.points_value || 0, icon: CircleDollarSign, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    { label: 'City Bank', amount: latest.city_bank || 0, icon: Landmark, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
    { label: 'Cayman Offshore', amount: latest.cayman_bank || 0, icon: Gem, color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20' },
    { label: 'Stock Portfolio', amount: latest.stock_value || 0, icon: TrendingUp, color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/20' },
    { label: 'Casino Chips', amount: latest.casino_chips || 0, icon: Coins, color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' }
  ];

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-all">
      {/* Background Subtle Radial Glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/[0.04] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-10 -left-10 w-80 h-80 bg-violet-500/[0.03] rounded-full blur-3xl pointer-events-none"></div>

      {/* Hero Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-mono font-medium tracking-wider uppercase text-zinc-400">
              Total Sovereign Wealth
            </span>
          </div>
          <div className="text-4xl sm:text-5xl lg:text-6xl font-bold font-mono text-white tracking-tight tabular-nums">
            {formatCurrency(totalNetWorth)}
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs font-mono text-zinc-400 block mb-1">Last Snapshot Recorded</span>
          <span className="text-xs font-mono text-zinc-300 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.06] inline-block">
            {new Date(latest.timestamp * 1000).toUTCString().replace('GMT', 'TCT')}
          </span>
        </div>
      </div>

      {/* Segmented Capital Allocation Bar */}
      <div className="mt-6">
        <div className="flex justify-between items-center mb-2.5 text-xs font-mono">
          <span className="text-zinc-400 font-medium">Asset Allocation Composition</span>
          <span className="text-zinc-500">100% Capital Monitored</span>
        </div>
        
        {/* Visual Multi-Segment Bar */}
        <div className="w-full h-3 rounded-full bg-zinc-950/80 p-0.5 border border-white/[0.06] flex overflow-hidden gap-0.5">
          {breakdown.map((item, idx) => {
            const pct = parseFloat(item.percent);
            if (pct <= 0) return null;
            return (
              <div
                key={idx}
                style={{ width: `${pct}%`, backgroundColor: item.color }}
                className="h-full first:rounded-l-full last:rounded-r-full transition-all hover:opacity-80"
                title={`${item.name}: ${item.percent}% (${formatCurrency(item.amount)})`}
              />
            );
          })}
        </div>

        {/* Legend Pills */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3.5 text-xs font-mono">
          {breakdown.map((item, idx) => {
            const pct = parseFloat(item.percent);
            if (pct <= 0) return null;
            return (
              <div key={idx} className="flex items-center gap-1.5 bg-white/[0.02] border border-white/[0.05] px-2.5 py-1 rounded-lg">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-zinc-400">{item.name}</span>
                <span className="text-white font-medium tabular-nums">{item.percent}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Granular Asset Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-7">
        {assetTiles.map((tile, idx) => {
          const Icon = tile.icon;
          const pctShare = totalNetWorth > 0 ? ((tile.amount / totalNetWorth) * 100).toFixed(1) : '0.0';

          return (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-zinc-900/30 border border-white/[0.06] hover:border-white/[0.12] transition-all group relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-zinc-400">{tile.label}</span>
                <div className={`p-1.5 rounded-lg ${tile.bg} ${tile.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="text-lg sm:text-xl font-mono font-bold text-white tracking-tight tabular-nums">
                {formatCurrency(tile.amount)}
              </div>

              <div className="flex items-center justify-between mt-1 text-[11px] font-mono text-zinc-500">
                <span>{formatCompactCurrency(tile.amount)}</span>
                <span className="text-zinc-400 tabular-nums">{pctShare}% share</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
