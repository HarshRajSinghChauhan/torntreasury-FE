'use client';

import React, { useState } from 'react';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import { Plane } from 'lucide-react';

export function CogsLedger({ data }) {
  const [activeTab, setActiveTab] = useState('all');

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse">
        <div className="h-6 w-48 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-24 bg-slate-200/70 dark:bg-zinc-800/30 rounded-xl"></div>
      </div>
    );
  }

  const { summary, items = [] } = data;

  const filteredItems = items.filter(item => {
    const name = (item.item_name || '').toLowerCase();
    if (activeTab === 'plushies') return name.includes('plushie');
    if (activeTab === 'flowers') return name.includes('flower') || name.includes('heather') || name.includes('violet') || name.includes('blossom') || name.includes('peony') || name.includes('edelweiss') || name.includes('orchid') || name.includes('rose') || name.includes('dahlia') || name.includes('crocus') || name.includes('tribulus');
    if (activeTab === 'drugs') return name.includes('xanax') || name.includes('drug') || name.includes('vicodin');
    return true;
  });

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-7 shadow-xl relative overflow-hidden transition-all">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.06] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0">
            <Plane className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              Itemized Travel & Bazaar Ledger (COGS)
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Overseas import cost of goods sold, sales revenue, and inventory asset valuation
            </p>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-zinc-950/80 border border-slate-200 dark:border-white/[0.06] p-1 rounded-xl text-xs font-mono overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'all' ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-medium border border-teal-200 dark:border-teal-500/20' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            All Items ({items.length})
          </button>
          <button
            onClick={() => setActiveTab('plushies')}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'plushies' ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-medium border border-teal-200 dark:border-teal-500/20' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Plushies
          </button>
          <button
            onClick={() => setActiveTab('flowers')}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'flowers' ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-medium border border-teal-200 dark:border-teal-500/20' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Flowers
          </button>
          <button
            onClick={() => setActiveTab('drugs')}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'drugs' ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-medium border border-teal-200 dark:border-teal-500/20' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Drugs
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5 mt-5">
        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono block truncate">Total Revenue</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums truncate">
            {formatCompactCurrency(summary.total_revenue)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Market Gross Sales</span>
        </div>

        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono block truncate">Realized COGS</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-slate-700 dark:text-zinc-300 mt-1 tabular-nums truncate">
            {formatCompactCurrency(summary.total_cogs)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Cost of units sold</span>
        </div>

        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-emerald-200 dark:border-emerald-500/20">
          <span className="text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-mono block truncate">Realized Profit</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums truncate">
            +{formatCompactCurrency(summary.total_realized_profit)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Rev - COGS - Fees</span>
        </div>

        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-cyan-200 dark:border-cyan-500/20">
          <span className="text-[10px] sm:text-[11px] text-cyan-600 dark:text-cyan-400 font-mono block truncate">In-Stock Valuation</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-1 tabular-nums truncate">
            {formatCompactCurrency(summary.total_in_stock_valuation)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Unsold Stock Asset</span>
        </div>

        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono block truncate">Market Fees Paid</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-slate-700 dark:text-zinc-300 mt-1 tabular-nums truncate">
            {formatCompactCurrency(summary.total_fees_paid)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Taxes & fees</span>
        </div>

        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono block truncate">Overall ROI %</span>
          <div className="text-sm sm:text-base lg:text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums truncate">
            +{summary.overall_roi}%
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate">Profit / COGS</span>
        </div>
      </div>

      {/* Table */}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.06]">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-100/90 dark:bg-zinc-950/90 text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/[0.06]">
            <tr>
              <th className="py-3 px-4 font-medium">Item Name</th>
              <th className="py-3 px-4 font-medium">Origin</th>
              <th className="py-3 px-4 font-medium">Bought (Qty / Avg)</th>
              <th className="py-3 px-4 font-medium">Sold (Qty / Avg)</th>
              <th className="py-3 px-4 font-medium">Realized COGS</th>
              <th className="py-3 px-4 font-medium">Revenue</th>
              <th className="py-3 px-4 font-medium">Realized Profit</th>
              <th className="py-3 px-4 font-medium">ROI</th>
              <th className="py-3 px-4 font-medium">In-Stock Valuation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.04] bg-white/50 dark:bg-zinc-900/20">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-8 text-slate-400 dark:text-zinc-500">
                  No inventory items matching this category yet.
                </td>
              </tr>
            ) : (
              filteredItems.map(item => (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-white">
                    {item.item_name}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-400">
                    {item.country}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    <div>{item.qty_bought.toLocaleString()} pcs</div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-500 tabular-nums">{formatCurrency(item.avg_buy_cost)} ea</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    <div>{item.qty_sold.toLocaleString()} pcs</div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-500 tabular-nums">{formatCurrency(item.avg_sell_price)} ea</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-400 tabular-nums">
                    {formatCurrency(item.cogs)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(item.total_revenue)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    +{formatCurrency(item.realized_profit)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 text-[10px] font-bold tabular-nums">
                      +{item.roi_percent}%
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="text-cyan-600 dark:text-cyan-400 font-semibold tabular-nums">{formatCurrency(item.in_stock_valuation)}</div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-500 tabular-nums">{item.in_stock_qty} in stock</div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
