'use client';

import React, { useState } from 'react';
import { LedgerData } from '../lib/api';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import { Plane, ShoppingBag, PackageCheck, DollarSign, Percent, Box } from 'lucide-react';

interface CogsLedgerProps {
  data: LedgerData | null;
}

export function CogsLedger({ data }: CogsLedgerProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'plushies' | 'flowers' | 'drugs'>('all');

  if (!data) {
    return (
      <div className="bg-[#0e1422] border border-slate-800 rounded-2xl p-6 animate-pulse">
        <div className="h-6 w-48 bg-slate-800 rounded mb-4"></div>
        <div className="h-24 bg-slate-900 rounded"></div>
      </div>
    );
  }

  const { summary, items } = data;

  const filteredItems = items.filter(item => {
    const name = item.item_name.toLowerCase();
    if (activeTab === 'plushies') return name.includes('plushie');
    if (activeTab === 'flowers') return name.includes('flower');
    if (activeTab === 'drugs') return name.includes('xanax') || name.includes('drug') || name.includes('vicodin');
    return true;
  });

  return (
    <div className="bg-[#0e1422] border border-slate-800/90 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800/80 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-teal-500/10 border border-teal-500/30 text-teal-400">
            <Plane className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
              Itemized Travel & Bazaar Ledger (COGS)
            </h2>
            <p className="text-xs text-slate-400">
              Overseas import cost of goods sold, sales revenue, and inventory asset valuation
            </p>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 p-1 rounded-lg text-xs font-mono">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-2.5 py-1 rounded transition-all ${
              activeTab === 'all' ? 'bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Items ({items.length})
          </button>
          <button
            onClick={() => setActiveTab('plushies')}
            className={`px-2.5 py-1 rounded transition-all ${
              activeTab === 'plushies' ? 'bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Plushies
          </button>
          <button
            onClick={() => setActiveTab('flowers')}
            className={`px-2.5 py-1 rounded transition-all ${
              activeTab === 'flowers' ? 'bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Flowers
          </button>
          <button
            onClick={() => setActiveTab('drugs')}
            className={`px-2.5 py-1 rounded transition-all ${
              activeTab === 'drugs' ? 'bg-teal-500/20 text-teal-300 font-semibold border border-teal-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Drugs
          </button>
        </div>
      </div>

      {/* COGS Accounting Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5">
        <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <span className="text-[11px] text-slate-400 font-mono">Total Revenue</span>
          <div className="text-base sm:text-lg font-mono font-bold text-white mt-0.5">
            {formatCompactCurrency(summary.total_revenue)}
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Gross Bazaar Sales</span>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <span className="text-[11px] text-slate-400 font-mono">Realized COGS</span>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-300 mt-0.5">
            {formatCompactCurrency(summary.total_cogs)}
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Cost of units sold</span>
        </div>

        <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-900/40">
          <span className="text-[11px] text-emerald-400 font-mono">Realized Profit</span>
          <div className="text-base sm:text-lg font-mono font-bold text-emerald-400 mt-0.5">
            +{formatCompactCurrency(summary.total_realized_profit)}
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Rev - COGS - Fees</span>
        </div>

        <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-900/40">
          <span className="text-[11px] text-cyan-400 font-mono">In-Stock Valuation</span>
          <div className="text-base sm:text-lg font-mono font-bold text-cyan-400 mt-0.5">
            {formatCompactCurrency(summary.total_in_stock_valuation)}
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Unsold Stock Asset</span>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <span className="text-[11px] text-slate-400 font-mono">Bazaar Fees Paid</span>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-300 mt-0.5">
            {formatCompactCurrency(summary.total_fees_paid)}
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Tax / transaction fees</span>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <span className="text-[11px] text-slate-400 font-mono">Overall ROI %</span>
          <div className="text-base sm:text-lg font-mono font-bold text-emerald-400 mt-0.5">
            +{summary.overall_roi}%
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Profit / COGS</span>
        </div>
      </div>

      {/* Itemized Table */}
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-3">Item Name</th>
              <th className="py-2.5 px-3">Origin</th>
              <th className="py-2.5 px-3">Bought (Qty / Avg)</th>
              <th className="py-2.5 px-3">Sold (Qty / Avg)</th>
              <th className="py-2.5 px-3">Realized COGS</th>
              <th className="py-2.5 px-3">Revenue</th>
              <th className="py-2.5 px-3">Realized Profit</th>
              <th className="py-2.5 px-3">ROI</th>
              <th className="py-2.5 px-3">In-Stock Asset</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
            {filteredItems.map(item => (
              <tr key={item.id} className="hover:bg-slate-900/50 transition-colors">
                <td className="py-2.5 px-3 whitespace-nowrap font-semibold text-slate-200">
                  {item.item_name}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-slate-400">
                  {item.country}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-slate-300">
                  <div>{item.qty_bought.toLocaleString()} pcs</div>
                  <div className="text-[10px] text-slate-500">{formatCurrency(item.avg_buy_cost)} ea</div>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-slate-300">
                  <div>{item.qty_sold.toLocaleString()} pcs</div>
                  <div className="text-[10px] text-slate-500">{formatCurrency(item.avg_sell_price)} ea</div>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-slate-400">
                  {formatCurrency(item.cogs)}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap font-medium text-white">
                  {formatCurrency(item.total_revenue)}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap font-bold text-emerald-400">
                  +{formatCurrency(item.realized_profit)}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                    +{item.roi_percent}%
                  </span>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="text-cyan-400 font-semibold">{formatCurrency(item.in_stock_valuation)}</div>
                  <div className="text-[10px] text-slate-500">{item.in_stock_qty} in stock</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
