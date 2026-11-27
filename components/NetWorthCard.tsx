'use client';

import React from 'react';
import { WealthOverview } from '../lib/api';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import { Wallet, Landmark, Shield, TrendingUp, CircleDollarSign, Coins, Gem, Boxes } from 'lucide-react';

interface NetWorthCardProps {
  data: WealthOverview | null;
}

export function NetWorthCard({ data }: NetWorthCardProps) {
  if (!data) {
    return (
      <div className="bg-[#101725] border border-slate-800 rounded-xl p-6 animate-pulse">
        <div className="h-6 w-48 bg-slate-800 rounded mb-4"></div>
        <div className="h-12 w-64 bg-slate-800 rounded mb-6"></div>
      </div>
    );
  }

  const { latest, breakdown } = data;
  const totalNetWorth = latest.total_net_worth || 0;

  const assetTiles = [
    { label: 'Item Inventory', amount: latest.items_value || 0, icon: Boxes, color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
    { label: 'Pocket Cash', amount: latest.pocket_money || 0, icon: Wallet, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    { label: 'City Bank', amount: latest.city_bank || 0, icon: Landmark, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
    { label: 'Points Market', amount: latest.points_value || 0, icon: CircleDollarSign, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    { label: 'Cayman Offshore', amount: latest.cayman_bank || 0, icon: Gem, color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20' },
    { label: 'Faction Vault', amount: latest.faction_vault || 0, icon: Shield, color: 'text-pink-400', bg: 'bg-pink-500/10', border: 'border-pink-500/20' },
    { label: 'Stock Portfolio', amount: latest.stock_value || 0, icon: TrendingUp, color: 'text-teal-400', bg: 'bg-teal-500/10', border: 'border-teal-500/20' },
    { label: 'Casino Chips', amount: latest.casino_chips || 0, icon: Coins, color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' }
  ];

  return (
    <div className="bg-[#0e1422] border border-slate-800/90 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      {/* Background Cyber Ambient Glow */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Net Worth Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <span className="text-xs font-mono font-semibold tracking-wider uppercase text-emerald-400">
            Total Net Worth Sovereign Balance
          </span>
          <div className="text-4xl md:text-5xl font-mono font-extrabold text-white tracking-tight mt-1">
            {formatCurrency(totalNetWorth)}
          </div>
        </div>
        <div className="text-xs text-slate-400 font-mono">
          Last Snapshot Recorded: <span className="text-slate-200">{new Date(latest.timestamp * 1000).toUTCString()}</span>
        </div>
      </div>

      {/* Proportional Asset Distribution Bar */}
      <div className="mt-6">
        <div className="flex justify-between items-center mb-2 text-xs font-mono">
          <span className="text-slate-400">Asset Distribution Ratio</span>
          <span className="text-slate-500">100% Capital Allocation</span>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-900 flex overflow-hidden p-0.5 border border-slate-800">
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

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs font-mono">
          {breakdown.map((item, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-slate-400">{item.name}:</span>
              <span className="text-slate-200 font-semibold">{item.percent}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Asset Tiles Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 mt-6">
        {assetTiles.map((tile, idx) => {
          const Icon = tile.icon;
          return (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border ${tile.border} ${tile.bg} bg-opacity-30 backdrop-blur-sm transition-all hover:border-slate-700`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-400">{tile.label}</span>
                <Icon className={`w-4 h-4 ${tile.color}`} />
              </div>
              <div className="text-base sm:text-lg font-mono font-bold text-white tracking-tight">
                {formatCurrency(tile.amount)}
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                {formatCompactCurrency(tile.amount)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
