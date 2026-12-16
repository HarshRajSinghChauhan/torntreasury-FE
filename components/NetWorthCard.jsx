'use client';

import React from 'react';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import {
  Wallet,
  Landmark,
  Shield,
  TrendingUp,
  CircleDollarSign,
  Coins,
  Gem,
  Boxes,
  Clock,
  RefreshCw,
} from 'lucide-react';

function AssetSparkline({ values, strokeColor, gradId }) {
  const width = 56;
  const height = 20;
  const padY = 2.5;

  const pointsData = values && values.length >= 2 ? values : [0.35, 0.42, 0.38, 0.62, 0.56, 0.78, 0.92];
  const min = Math.min(...pointsData);
  const max = Math.max(...pointsData);
  const span = max - min;

  const coords = pointsData.map((val, idx) => {
    const x = (idx / Math.max(1, pointsData.length - 1)) * width;
    const normalized = span === 0 ? 0.5 : (val - min) / span;
    const y = height - padY - normalized * (height - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.35" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const NAME_DISPLAY_MAP = {
  'Points Value': 'Points Market',
  'Stock Market': 'Stock Portfolio',
};

export function NetWorthCard({ data, history = [], keyStatus = null, onSync, isSyncing = false }) {
  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-8 animate-pulse">
        <div className="h-6 w-48 bg-slate-200 dark:bg-zinc-800/60 rounded-full mb-4"></div>
        <div className="h-14 w-80 bg-slate-200 dark:bg-zinc-800/60 rounded-xl mb-6"></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-200/70 dark:bg-zinc-800/40 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  const { latest, breakdown = [] } = data;
  const totalNetWorth = parseFloat(latest.total_net_worth) || 0;

  // Compute snapshot delta percentage when >= 2 snapshots exist
  let deltaPercent = 0;
  if (Array.isArray(history) && history.length >= 2) {
    const newest = parseFloat(history[0]?.total_net_worth) || totalNetWorth;
    const prev = parseFloat(history[1]?.total_net_worth) || 0;
    if (prev > 0) {
      deltaPercent = ((newest - prev) / prev) * 100;
    }
  }
  const isDeltaPositive = deltaPercent >= 0;
  const formattedDelta = `${isDeltaPositive ? '+' : ''}${deltaPercent.toFixed(2)}%`;

  // Sort allocation breakdown descending by amount so dominant assets appear first
  const sortedBreakdown = [...breakdown].sort((a, b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0));
  const topPercent = sortedBreakdown.length > 0
    ? Math.max(...sortedBreakdown.map((b) => parseFloat(b.percent) || 0)).toFixed(1)
    : '0.0';

  const chronologicalHistory = Array.isArray(history) ? [...history].reverse() : [];

  const assetTiles = [
    {
      key: 'items_value',
      label: 'Item Inventory',
      amount: latest.items_value || 0,
      icon: Boxes,
      stroke: '#a855f7',
      cardBg: 'bg-gradient-to-br from-violet-50/90 to-white dark:from-violet-500/[0.13] dark:via-violet-500/[0.04] dark:to-zinc-900/40',
      border: 'border-violet-200/90 dark:border-violet-500/25 hover:border-violet-300 dark:hover:border-violet-400/45',
      iconBox: 'bg-violet-100 dark:bg-violet-500/15 border-violet-200 dark:border-violet-500/30 text-violet-600 dark:text-violet-400',
    },
    {
      key: 'faction_vault',
      label: 'Faction Vault',
      amount: latest.faction_vault || 0,
      icon: Shield,
      stroke: '#ec4899',
      cardBg: 'bg-gradient-to-br from-pink-50/90 to-white dark:from-pink-500/[0.13] dark:via-pink-500/[0.04] dark:to-zinc-900/40',
      border: 'border-pink-200/90 dark:border-pink-500/25 hover:border-pink-300 dark:hover:border-pink-400/45',
      iconBox: 'bg-pink-100 dark:bg-pink-500/15 border-pink-200 dark:border-pink-500/30 text-pink-600 dark:text-pink-400',
    },
    {
      key: 'pocket_money',
      label: 'Cash on Hand',
      amount: latest.pocket_money || 0,
      icon: Wallet,
      stroke: '#10b981',
      cardBg: 'bg-gradient-to-br from-emerald-50/90 to-white dark:from-emerald-500/[0.13] dark:via-emerald-500/[0.04] dark:to-zinc-900/40',
      border: 'border-emerald-200/90 dark:border-emerald-500/25 hover:border-emerald-300 dark:hover:border-emerald-400/45',
      iconBox: 'bg-emerald-100 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400',
    },
    {
      key: 'points_value',
      label: 'Points Market',
      amount: latest.points_value || 0,
      icon: CircleDollarSign,
      stroke: '#f59e0b',
      cardBg: 'bg-gradient-to-br from-amber-50/90 to-white dark:from-amber-500/[0.11] dark:via-amber-500/[0.03] dark:to-zinc-900/40',
      border: 'border-amber-200/90 dark:border-amber-500/25 hover:border-amber-300 dark:hover:border-amber-400/45',
      iconBox: 'bg-amber-100 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400',
    },
    {
      key: 'city_bank',
      label: 'City Bank',
      amount: latest.city_bank || 0,
      icon: Landmark,
      stroke: '#3b82f6',
      cardBg: 'bg-gradient-to-br from-blue-50/90 to-white dark:from-blue-500/[0.13] dark:via-blue-500/[0.04] dark:to-zinc-900/40',
      border: 'border-blue-200/90 dark:border-blue-500/25 hover:border-blue-300 dark:hover:border-blue-400/45',
      iconBox: 'bg-blue-100 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400',
    },
    {
      key: 'cayman_bank',
      label: 'Cayman Offshore',
      amount: latest.cayman_bank || 0,
      icon: Gem,
      stroke: '#06b6d4',
      cardBg: 'bg-gradient-to-br from-cyan-50/90 to-white dark:from-cyan-500/[0.13] dark:via-cyan-500/[0.04] dark:to-zinc-900/40',
      border: 'border-cyan-200/90 dark:border-cyan-500/25 hover:border-cyan-300 dark:hover:border-cyan-400/45',
      iconBox: 'bg-cyan-100 dark:bg-cyan-500/15 border-cyan-200 dark:border-cyan-500/30 text-cyan-600 dark:text-cyan-400',
    },
    {
      key: 'stock_value',
      label: 'Stock Portfolio',
      amount: latest.stock_value || 0,
      icon: TrendingUp,
      stroke: '#14b8a6',
      cardBg: 'bg-gradient-to-br from-teal-50/90 to-white dark:from-teal-500/[0.10] dark:via-teal-500/[0.03] dark:to-zinc-900/40',
      border: 'border-teal-200/90 dark:border-teal-500/20 hover:border-teal-300 dark:hover:border-teal-400/40',
      iconBox: 'bg-teal-100 dark:bg-teal-500/15 border-teal-200 dark:border-teal-500/30 text-teal-600 dark:text-teal-400',
    },
    {
      key: 'casino_chips',
      label: 'Casino Chips',
      amount: latest.casino_chips || 0,
      icon: Coins,
      stroke: '#f43f5e',
      cardBg: 'bg-gradient-to-br from-rose-50/90 to-white dark:from-rose-500/[0.11] dark:via-rose-500/[0.03] dark:to-zinc-900/40',
      border: 'border-rose-200/90 dark:border-rose-500/20 hover:border-rose-300 dark:hover:border-rose-400/40',
      iconBox: 'bg-rose-100 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400',
    },
  ];

  const liveBadgeText = keyStatus && !keyStatus.is_configured ? 'DEMO' : 'LIVE';

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl relative overflow-hidden transition-all">
      {/* Background Subtle Radial Glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.04] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-10 -left-10 w-80 h-80 bg-violet-500/[0.05] dark:bg-violet-500/[0.03] rounded-full blur-3xl pointer-events-none"></div>

      {/* Hero Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-200 dark:border-white/[0.06]">
        <div>
          <div className="flex items-center flex-wrap gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
              <span className="text-[10px] sm:text-[11px] font-mono font-medium tracking-wider uppercase text-slate-500 dark:text-zinc-400">
                Total Sovereign Wealth
              </span>
            </span>
            <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-zinc-400">
              Sovereign Wealth Dashboard &bull; {liveBadgeText}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-2.5 sm:gap-3">
            <div className="text-2xl sm:text-3xl lg:text-4xl font-bold font-mono text-slate-900 dark:text-white tracking-tight tabular-nums break-words leading-none">
              {formatCurrency(totalNetWorth)}
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full border ${
                isDeltaPositive
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-400'
              }`}
            >
              <span className="tabular-nums">{formattedDelta}</span>
              <span className="opacity-60">&bull;</span>
              <span>Sync Verified</span>
            </span>
          </div>
        </div>

        <div className="text-left lg:text-right min-w-0">
          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 block mb-1">
            Last Snapshot Recorded
          </span>
          <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[10.5px] sm:text-[11px] font-mono text-slate-700 dark:text-zinc-300 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] max-w-full">
            <Clock className="w-3 h-3 text-slate-400 dark:text-zinc-400 shrink-0" />
            <span className="truncate">{new Date(latest.timestamp * 1000).toUTCString().replace('GMT', 'TCT')}</span>
            {onSync && (
              <button
                type="button"
                onClick={onSync}
                disabled={isSyncing}
                title="Refresh wealth snapshot"
                aria-label="Refresh wealth snapshot"
                className="text-slate-400 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400 transition-colors disabled:opacity-50 shrink-0"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin text-emerald-500' : ''}`} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Segmented Capital Allocation Bar */}
      <div className="mt-4">
        <div className="flex justify-between items-center mb-1.5 text-[11px] font-mono">
          <span className="text-slate-600 dark:text-zinc-300 font-medium">Asset Allocation Composition</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 dark:text-zinc-500 hidden xs:inline">Percentage Total</span>
            <span className="text-slate-900 dark:text-white font-semibold tabular-nums">{topPercent}%</span>
          </div>
        </div>

        {/* Visual Multi-Segment Bar */}
        <div className="w-full h-2.5 sm:h-3 rounded-full bg-slate-200/80 dark:bg-[#090d16] p-0.5 border border-slate-300/60 dark:border-white/[0.07] flex items-center overflow-hidden gap-1">
          {sortedBreakdown.map((item, idx) => {
            const pct = parseFloat(item.percent);
            if (pct <= 0) return null;
            return (
              <div
                key={idx}
                style={{
                  width: `${pct}%`,
                  minWidth: '8px',
                  backgroundColor: item.color,
                  boxShadow: `0 0 10px ${item.color}55`,
                }}
                className="h-full rounded-full transition-all hover:brightness-110"
                title={`${NAME_DISPLAY_MAP[item.name] || item.name}: ${item.percent}% (${formatCurrency(item.amount)})`}
              />
            );
          })}
        </div>

        {/* Legend Pills */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2.5 text-[10px] sm:text-[11px] font-mono">
          {sortedBreakdown.map((item, idx) => {
            const pct = parseFloat(item.percent);
            if (pct <= 0) return null;
            const displayName = NAME_DISPLAY_MAP[item.name] || item.name;
            return (
              <div
                key={idx}
                className="flex items-center gap-1.5 bg-slate-100/90 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.07] px-2 py-0.5 rounded-full"
              >
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-slate-600 dark:text-zinc-400">{displayName}</span>
                <span className="text-slate-900 dark:text-white font-semibold tabular-nums">{item.percent}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Granular Asset Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 mt-4">
        {assetTiles.map((tile, idx) => {
          const Icon = tile.icon;
          const amountNum = parseFloat(tile.amount) || 0;
          const pctShareNum = totalNetWorth > 0 ? (amountNum / totalNetWorth) * 100 : 0;
          const pctShare = pctShareNum.toFixed(1);

          const series = chronologicalHistory.map((snap) => parseFloat(snap[tile.key]) || 0);
          const hasSeriesVariation = series.length >= 2 && Math.max(...series) !== Math.min(...series);
          const showSparkline = hasSeriesVariation || pctShareNum >= 5;

          return (
            <div
              key={idx}
              className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border transition-all group relative overflow-hidden flex flex-col justify-between min-w-0 ${tile.cardBg} ${tile.border}`}
            >
              <div className="flex items-center justify-between mb-1.5 gap-1">
                <span className="text-[10.5px] sm:text-[11px] font-medium text-slate-600 dark:text-zinc-300 truncate">
                  {tile.label}
                </span>
                <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-lg border flex items-center justify-center shrink-0 ${tile.iconBox}`}>
                  <Icon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                </div>
              </div>

              <div className="flex items-end justify-between gap-2 my-0.5 min-w-0">
                <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-slate-900 dark:text-white tracking-tight tabular-nums truncate">
                  {formatCurrency(amountNum)}
                </div>
                {showSparkline && (
                  <div className="hidden sm:block shrink-0">
                    <AssetSparkline
                      values={hasSeriesVariation ? series : null}
                      strokeColor={tile.stroke}
                      gradId={`spark-${tile.key}`}
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between mt-1.5 text-[10px] font-mono gap-1">
                <span className="text-slate-500 dark:text-zinc-400 truncate">
                  {formatCompactCurrency(amountNum)}
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-slate-200/70 dark:bg-white/[0.06] border border-slate-300/60 dark:border-white/[0.08] text-[9px] sm:text-[10px] text-slate-700 dark:text-zinc-300 tabular-nums shrink-0">
                  {pctShare}%
                  <span className="hidden sm:inline"> share</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
