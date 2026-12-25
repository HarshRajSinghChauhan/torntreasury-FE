'use client';

import React, { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useDebouncedValue, usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatCurrency, formatCompactCurrency, formatTornTimestamp } from '../lib/utils';
import {
  Receipt,
  Plane,
  ShoppingCart,
  Store,
  Coins,
  Home,
  Search,
  Layers,
  ListOrdered,
  Wallet,
} from 'lucide-react';

const CHANNEL_STYLES = {
  travel: {
    label: 'Travel Abroad',
    badge: 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-500/30',
    bar: 'bg-teal-500',
    dot: 'bg-teal-500 dark:bg-teal-400',
  },
  market: {
    label: 'Item Market',
    badge: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
    bar: 'bg-indigo-500',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
  },
  npc: {
    label: 'NPC Shops',
    badge: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
    bar: 'bg-sky-500',
    dot: 'bg-sky-500 dark:bg-sky-400',
  },
  points: {
    label: 'Points Market',
    badge: 'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-500/30',
    bar: 'bg-violet-500',
    dot: 'bg-violet-500 dark:bg-violet-400',
  },
  trade: {
    label: 'Trades',
    badge: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
    bar: 'bg-emerald-500',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  operating: {
    label: 'Upkeep & Tickets',
    badge: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
    bar: 'bg-amber-500',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
};

const DEFAULT_EXPENSES_PARAMS = { page: 1, limit: 10, view: 'grouped', channel: 'all', search: '' };

export function ExpensesTracker({ data: initialData, lastSynced = null }) {
  const [activeChannel, setActiveChannel] = useState('all');
  const [viewMode, setViewMode] = useState('grouped'); // 'grouped' | 'transactions'
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 250);
  const queryParams = useMemo(
    () => ({ page, limit, view: viewMode, channel: activeChannel, search: debouncedSearch }),
    [page, limit, viewMode, activeChannel, debouncedSearch]
  );

  const { data, loading } = usePaginatedQuery({
    initialData,
    fetcher: api.getExpenses,
    params: queryParams,
    defaultParams: DEFAULT_EXPENSES_PARAMS,
    refreshKey: lastSynced,
  });

  const summary = data?.summary || {};
  const byChannel = data?.by_channel || [];
  const counts = data?.counts || {};
  const activeItems = data?.items || (viewMode === 'grouped' ? data?.item_breakdown : data?.transactions) || [];
  const filteredGrouped = viewMode === 'grouped' ? activeItems : [];
  const filteredTransactions = viewMode === 'transactions' ? activeItems : [];
  const pagination = data?.pagination || { page: 1, limit, total: activeItems.length, total_pages: 1 };
  const filteredTotal = data?.filtered_total ?? activeItems.reduce((sum, row) => sum + (row.total_spent ?? row.cost_total ?? 0), 0);
  const groupedTotalCount = counts.grouped ?? data?.item_breakdown?.length ?? 0;
  const transactionsTotalCount = counts.transactions ?? summary.transaction_count ?? data?.transactions?.length ?? 0;

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse border-amber-200/70 dark:border-amber-500/20">
        <div className="h-6 w-52 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-28 bg-slate-200/70 dark:bg-zinc-800/30 rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-amber-200/80 dark:border-amber-500/20">
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-16 -left-16 w-72 h-72 bg-amber-500/[0.08] dark:bg-amber-500/[0.10] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 right-1/4 w-72 h-72 bg-indigo-500/[0.05] dark:bg-indigo-500/[0.05] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.16)]">
            <Receipt className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Purchases & Expense Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Every item bought across Travel Abroad, Item Market, NPC Shops, Points Market, and Upkeep
            </p>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono self-start sm:self-auto">
          <button
            type="button"
            onClick={() => { setViewMode('grouped'); setPage(1); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              viewMode === 'grouped'
                ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            By Item ({groupedTotalCount})
          </button>
          <button
            type="button"
            onClick={() => { setViewMode('transactions'); setPage(1); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              viewMode === 'transactions'
                ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            All Logs ({transactionsTotalCount})
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3.5 mt-5">
        <div className="p-3 sm:p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/25 min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-400 font-mono truncate">
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Total Spent</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-amber-700 dark:text-amber-400 mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.total_spent)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-zinc-400 font-mono block truncate mt-1">
            {summary.transaction_count} transactions
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-indigo-600 dark:text-indigo-400 font-mono truncate">
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Item Market</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.market_bazaar_spent)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            Market & Bazaar buys
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-teal-600 dark:text-teal-400 font-mono truncate">
            <Plane className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Travel Abroad</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.travel_abroad_spent)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            Foreign imports
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-sky-600 dark:text-sky-400 font-mono truncate">
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">NPC Shops</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.npc_shop_spent)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            City stores & ammo
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-violet-600 dark:text-violet-400 font-mono truncate">
            <Coins className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Points Market</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.points_market_spent)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            Points purchased
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono truncate">
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Upkeep & Tickets</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.operating_spent)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            Property, tickets, gym
          </span>
        </div>
      </div>

      {/* Spend Allocation Progress Bar */}
      {byChannel.length > 0 && summary.total_spent > 0 && (
        <div className="relative mt-5 p-3.5 sm:p-4 rounded-2xl bg-slate-50/80 dark:bg-[#090d16]/75 border border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-2">
            <span>Spending Distribution by Channel</span>
            <span className="tabular-nums font-semibold text-slate-700 dark:text-zinc-200">
              {summary.total_items_bought?.toLocaleString() || 0} units bought
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-zinc-900 overflow-hidden flex gap-0.5">
            {byChannel
              .filter((c) => c.share_pct > 0)
              .map((c) => (
                <div
                  key={c.key}
                  style={{ width: `${Math.max(c.share_pct, 1.5)}%` }}
                  className={`${CHANNEL_STYLES[c.key]?.bar || 'bg-slate-400'} h-full transition-all`}
                  title={`${c.label}: ${formatCurrency(c.spent)} (${c.share_pct}%)`}
                />
              ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-[11px] font-mono">
            {byChannel
              .filter((c) => c.spent > 0)
              .map((c) => (
                <div key={c.key} className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
                  <span className={`w-2 h-2 rounded-full ${CHANNEL_STYLES[c.key]?.dot || 'bg-slate-400'}`} />
                  <span>{c.label}:</span>
                  <span className="font-semibold tabular-nums">{c.share_pct}%</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Channel Filter Pills & Search */}
      <div className="relative mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => { setActiveChannel('all'); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              activeChannel === 'all'
                ? 'bg-white dark:bg-white/[0.09] text-slate-900 dark:text-white font-semibold border border-slate-200 dark:border-white/[0.12] shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            All ({transactionsTotalCount})
          </button>
          {byChannel.map((ch) => (
            <button
              key={ch.key}
              type="button"
              onClick={() => { setActiveChannel(ch.key); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                activeChannel === ch.key
                  ? `${CHANNEL_STYLES[ch.key]?.badge} font-semibold border shadow-sm`
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              {ch.label} ({ch.count})
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Filter item, shop, country..."
            className="w-full pl-8 pr-3 py-2 sm:py-1.5 rounded-xl bg-slate-100/90 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] text-base sm:text-xs font-mono text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-amber-400 dark:focus:border-amber-500/40"
          />
        </div>
      </div>

      {/* Mobile Cards View */}
      <div className={`relative mt-4 space-y-2.5 md:hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {viewMode === 'grouped' ? (
          filteredGrouped.length === 0 ? (
            <div className="text-center py-8 text-slate-400 dark:text-zinc-500 font-mono text-xs rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/60 dark:bg-[#0d121f]/60">
              No matching expenses found.
            </div>
          ) : (
            filteredGrouped.map((item) => {
              const style = CHANNEL_STYLES[item.channel] || CHANNEL_STYLES.operating;
              const { tct } = formatTornTimestamp(item.last_timestamp);

              return (
                <div
                  key={item.key}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#0d121f]/75 font-mono text-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-semibold mb-1 ${style.badge}`}>
                        {style.label}
                      </span>
                      <div className="font-semibold text-slate-900 dark:text-white truncate">{item.item_name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                        {item.source} &bull; {item.item_type}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-amber-600 dark:text-amber-400 tabular-nums text-sm">
                        {formatCompactCurrency(item.total_spent)}
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500 tabular-nums">
                        {item.total_qty.toLocaleString()} {item.is_item_purchase ? 'pcs' : 'tx'} ({item.tx_count}×)
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px] text-slate-500 dark:text-zinc-400">
                    <span>Avg: <strong className="text-slate-700 dark:text-zinc-200 tabular-nums">{formatCurrency(item.avg_price)}</strong></span>
                    <span className="truncate">{tct}</span>
                  </div>
                </div>
              );
            })
          )
        ) : filteredTransactions.length === 0 ? (
          <div className="text-center py-8 text-slate-400 dark:text-zinc-500 font-mono text-xs rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/60 dark:bg-[#0d121f]/60">
            No matching expense logs found.
          </div>
        ) : (
          filteredTransactions.map((tx) => {
            const style = CHANNEL_STYLES[tx.channel] || CHANNEL_STYLES.operating;
            const { tct } = formatTornTimestamp(tx.timestamp);

            return (
              <div
                key={tx.id}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#0d121f]/75 font-mono text-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-semibold mb-1 ${style.badge}`}>
                      {style.label}
                    </span>
                    <div className="font-semibold text-slate-900 dark:text-white truncate">{tx.item_name}</div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">{tx.source}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-amber-600 dark:text-amber-400 tabular-nums text-sm">
                      -{formatCompactCurrency(tx.cost_total)}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-zinc-500 tabular-nums">
                      {tx.quantity.toLocaleString()} × {formatCurrency(tx.cost_each)}
                    </div>
                  </div>
                </div>
                <div className="pt-1.5 border-t border-slate-200/70 dark:border-white/[0.05] text-[10px] text-slate-400 dark:text-zinc-500">
                  {tct}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table View */}
      <div className={`relative mt-4 hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.08] transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {viewMode === 'grouped' ? (
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-100/90 dark:bg-[#090d16]/95 text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/[0.07]">
              <tr>
                <th className="py-3 px-4 font-semibold">Item / Expense</th>
                <th className="py-3 px-4 font-semibold">Channel</th>
                <th className="py-3 px-4 font-semibold">Origin / Shop / Source</th>
                <th className="py-3 px-4 font-semibold">Qty Bought</th>
                <th className="py-3 px-4 font-semibold">Avg Price Each</th>
                <th className="py-3 px-4 font-semibold">Purchases</th>
                <th className="py-3 px-4 font-semibold">Total Spent</th>
                <th className="py-3 px-4 font-semibold">Last Bought</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.05] bg-white/60 dark:bg-[#0d121f]/60">
              {filteredGrouped.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400 dark:text-zinc-500">
                    No matching expenses found.
                  </td>
                </tr>
              ) : (
                filteredGrouped.map((item) => {
                  const style = CHANNEL_STYLES[item.channel] || CHANNEL_STYLES.operating;
                  const { tct } = formatTornTimestamp(item.last_timestamp);
                  const hasRange = item.tx_count > 1 && item.min_price !== item.max_price;

                  return (
                    <tr key={item.key} className="hover:bg-slate-100/60 dark:hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 dark:text-white">{item.item_name}</div>
                        <div className="text-[10px] text-slate-400 dark:text-zinc-500">{item.item_type}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${style.badge}`}>
                          {style.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.source}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-800 dark:text-zinc-200 tabular-nums">
                        {item.total_qty.toLocaleString()} {item.is_item_purchase ? 'pcs' : 'tx'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-300 tabular-nums">
                        <div>{formatCurrency(item.avg_price)}</div>
                        {hasRange && (
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                            {formatCurrency(item.min_price)} – {formatCurrency(item.max_price)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-500 dark:text-zinc-400 tabular-nums">
                        {item.tx_count}×
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        {formatCurrency(item.total_spent)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[11px] text-slate-500 dark:text-zinc-400">
                        {tct}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-100/90 dark:bg-[#090d16]/95 text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/[0.07]">
              <tr>
                <th className="py-3 px-4 font-semibold">Time (TCT)</th>
                <th className="py-3 px-4 font-semibold">Channel</th>
                <th className="py-3 px-4 font-semibold">Item / Description</th>
                <th className="py-3 px-4 font-semibold">Source / Seller / Shop</th>
                <th className="py-3 px-4 font-semibold">Qty</th>
                <th className="py-3 px-4 font-semibold">Price Each</th>
                <th className="py-3 px-4 font-semibold">Total Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.05] bg-white/60 dark:bg-[#0d121f]/60">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400 dark:text-zinc-500">
                    No matching expense logs found.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const style = CHANNEL_STYLES[tx.channel] || CHANNEL_STYLES.operating;
                  const { tct } = formatTornTimestamp(tx.timestamp);

                  return (
                    <tr key={tx.id} className="hover:bg-slate-100/60 dark:hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap text-[11px] text-slate-500 dark:text-zinc-400">
                        {tct}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${style.badge}`}>
                          {style.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                        {tx.item_name}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {tx.source}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-800 dark:text-zinc-200 tabular-nums">
                        {tx.quantity.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-500 dark:text-zinc-400 tabular-nums">
                        {formatCurrency(tx.cost_each)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        -{formatCurrency(tx.cost_total)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Filtered Total Footer & Pagination */}
      <div className="relative mt-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-2 text-xs font-mono text-slate-500 dark:text-zinc-400">
          <span>
            {pagination.total} {viewMode === 'grouped' ? 'distinct items' : 'transactions'}
            {activeChannel !== 'all' ? ` in ${CHANNEL_STYLES[activeChannel]?.label}` : ''}
          </span>
          <div className="flex items-center gap-2">
            <span>Filtered Total:</span>
            <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {formatCurrency(filteredTotal)}
            </span>
          </div>
        </div>

        <PaginationBar
          page={pagination.page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.total_pages}
          loading={loading}
          itemLabel={viewMode === 'grouped' ? 'items' : 'logs'}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}
