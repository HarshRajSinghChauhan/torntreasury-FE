'use client';

import React, { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useDebouncedValue, usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import {
  Plane,
  DollarSign,
  Box,
  TrendingUp,
  PackageCheck,
  Receipt,
  Percent,
  Building2,
  Search,
} from 'lucide-react';

function CountryFlag({ country }) {
  const cls = 'w-4 h-3 rounded-[2px] shrink-0 shadow-sm ring-1 ring-black/10 dark:ring-white/10';

  switch (country) {
    case 'United Kingdom':
      return (
        <svg viewBox="0 0 60 36" className={cls} aria-hidden="true">
          <rect width="60" height="36" fill="#012169" />
          <path d="M0,0 L60,36 M60,0 L0,36" stroke="#fff" strokeWidth="6" />
          <path d="M0,0 L60,36 M60,0 L0,36" stroke="#C8102E" strokeWidth="3" />
          <path d="M30,0 V36 M0,18 H60" stroke="#fff" strokeWidth="10" />
          <path d="M30,0 V36 M0,18 H60" stroke="#C8102E" strokeWidth="6" />
        </svg>
      );
    case 'China':
      return (
        <svg viewBox="0 0 30 20" className={cls} aria-hidden="true">
          <rect width="30" height="20" fill="#DE2910" />
          <polygon points="5,2.5 5.9,5.3 3.5,3.6 6.5,3.6 4.1,5.3" fill="#FFDE00" />
          <circle cx="9.5" cy="2.5" r="0.8" fill="#FFDE00" />
          <circle cx="11" cy="4.2" r="0.8" fill="#FFDE00" />
          <circle cx="11" cy="6.5" r="0.8" fill="#FFDE00" />
          <circle cx="9.5" cy="8.2" r="0.8" fill="#FFDE00" />
        </svg>
      );
    case 'Cayman Islands':
      return (
        <svg viewBox="0 0 60 36" className={cls} aria-hidden="true">
          <rect width="60" height="36" fill="#00247D" />
          <rect width="30" height="18" fill="#012169" />
          <path d="M0,0 L30,18 M30,0 L0,18" stroke="#fff" strokeWidth="3.5" />
          <path d="M0,0 L30,18 M30,0 L0,18" stroke="#CF142B" strokeWidth="1.8" />
          <path d="M15,0 V18 M0,9 H30" stroke="#fff" strokeWidth="5.5" />
          <path d="M15,0 V18 M0,9 H30" stroke="#CF142B" strokeWidth="3.2" />
          <circle cx="45" cy="18" r="5" fill="#1B6EC2" stroke="#FCD116" strokeWidth="1.5" />
        </svg>
      );
    case 'Mexico':
      return (
        <svg viewBox="0 0 30 20" className={cls} aria-hidden="true">
          <rect width="10" height="20" fill="#006847" />
          <rect x="10" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" width="10" height="20" fill="#CE1126" />
          <circle cx="15" cy="10" r="2.2" fill="#8B5A2B" />
        </svg>
      );
    case 'Canada':
      return (
        <svg viewBox="0 0 32 20" className={cls} aria-hidden="true">
          <rect width="8" height="20" fill="#FF0000" />
          <rect x="8" width="16" height="20" fill="#FFFFFF" />
          <rect x="24" width="8" height="20" fill="#FF0000" />
          <path d="M16,5 L17.3,8.5 L20,8 L18,10.5 L19,12.5 L16.5,12 L16.5,15 H15.5 V12 L13,12.5 L14,10.5 L12,8 L14.7,8.5 Z" fill="#FF0000" />
        </svg>
      );
    case 'Japan':
      return (
        <svg viewBox="0 0 30 20" className={cls} aria-hidden="true">
          <rect width="30" height="20" fill="#FFFFFF" />
          <circle cx="15" cy="10" r="5.5" fill="#BC002D" />
        </svg>
      );
    case 'Switzerland':
      return (
        <svg viewBox="0 0 30 20" className={cls} aria-hidden="true">
          <rect width="30" height="20" fill="#D52B1E" />
          <rect x="13" y="4" width="4" height="12" fill="#FFFFFF" />
          <rect x="9" y="8" width="12" height="4" fill="#FFFFFF" />
        </svg>
      );
    case 'Argentina':
      return (
        <svg viewBox="0 0 30 20" className={cls} aria-hidden="true">
          <rect width="30" height="6.7" fill="#74ACDF" />
          <rect y="6.7" width="30" height="6.6" fill="#FFFFFF" />
          <rect y="13.3" width="30" height="6.7" fill="#74ACDF" />
          <circle cx="15" cy="10" r="2.2" fill="#F6B40E" />
        </svg>
      );
    case 'South Africa':
      return (
        <svg viewBox="0 0 30 20" className={cls} aria-hidden="true">
          <rect width="30" height="10" fill="#E03C31" />
          <rect y="10" width="30" height="10" fill="#001489" />
          <path d="M0,0 L12,10 L0,20" fill="#000000" />
          <path d="M0,0 L13,10 L30,10 M0,20 L13,10" fill="none" stroke="#007749" strokeWidth="4" />
        </svg>
      );
    case 'United Arab Emirates':
      return (
        <svg viewBox="0 0 30 20" className={cls} aria-hidden="true">
          <rect x="8" width="22" height="6.7" fill="#00732F" />
          <rect x="8" y="6.7" width="22" height="6.6" fill="#FFFFFF" />
          <rect x="8" y="13.3" width="22" height="6.7" fill="#000000" />
          <rect width="8" height="20" fill="#FF0000" />
        </svg>
      );
    case 'Hawaii':
      return (
        <svg viewBox="0 0 32 20" className={cls} aria-hidden="true">
          <rect width="32" height="20" fill="#FFFFFF" />
          <rect y="2.5" width="32" height="2.5" fill="#C8102E" />
          <rect y="7.5" width="32" height="2.5" fill="#012169" />
          <rect y="12.5" width="32" height="2.5" fill="#C8102E" />
          <rect y="17.5" width="32" height="2.5" fill="#012169" />
          <rect width="14" height="10" fill="#012169" />
          <path d="M7,0 V10 M0,5 H14" stroke="#C8102E" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <span className="w-4 h-4 rounded bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
          <Building2 className="w-2.5 h-2.5" />
        </span>
      );
  }
}

const DEFAULT_LEDGER_PARAMS = { page: 1, limit: 10, category: 'all', search: '' };

export function CogsLedger({ data: initialData, lastSynced = null }) {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 250);
  const queryParams = useMemo(
    () => ({ page, limit, category: activeTab, search: debouncedSearch }),
    [page, limit, activeTab, debouncedSearch]
  );

  const { data, loading } = usePaginatedQuery({
    initialData,
    fetcher: api.getLedger,
    params: queryParams,
    defaultParams: DEFAULT_LEDGER_PARAMS,
    refreshKey: lastSynced,
  });

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse border-teal-200/70 dark:border-teal-500/20">
        <div className="h-6 w-48 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-24 bg-slate-200/70 dark:bg-zinc-800/30 rounded-xl"></div>
      </div>
    );
  }

  const { summary, items = [], category_counts: catCounts = {} } = data;
  const pagination = data.pagination || { page: 1, limit, total: items.length, total_pages: 1 };
  const filteredItems = items;

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-teal-200/80 dark:border-teal-500/20">
      {/* Subtle Teal Ambient Glow */}
      <div className="absolute -top-16 -left-16 w-72 h-72 bg-teal-500/[0.08] dark:bg-teal-500/[0.10] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 right-1/4 w-72 h-72 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.05] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/30 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0 shadow-[0_0_16px_rgba(20,184,166,0.16)]">
            <Plane className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              Itemized Travel & Bazaar Ledger (COGS)
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Overseas import cost of goods sold, sales revenue, and inventory asset valuation
            </p>
          </div>
        </div>

        {/* Tab Filters & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono overflow-x-auto no-scrollbar">
            <button
              onClick={() => { setActiveTab('all'); setPage(1); }}
              className={`px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'all'
                  ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold border border-teal-200 dark:border-teal-500/30 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              All Items ({catCounts.all ?? summary.item_count ?? items.length})
            </button>
            <button
              onClick={() => { setActiveTab('plushies'); setPage(1); }}
              className={`px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'plushies'
                  ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold border border-teal-200 dark:border-teal-500/30 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              Plushies{catCounts.plushies !== undefined ? ` (${catCounts.plushies})` : ''}
            </button>
            <button
              onClick={() => { setActiveTab('flowers'); setPage(1); }}
              className={`px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'flowers'
                  ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold border border-teal-200 dark:border-teal-500/30 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              Flowers{catCounts.flowers !== undefined ? ` (${catCounts.flowers})` : ''}
            </button>
            <button
              onClick={() => { setActiveTab('drugs'); setPage(1); }}
              className={`px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'drugs'
                  ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold border border-teal-200 dark:border-teal-500/30 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              Drugs{catCounts.drugs !== undefined ? ` (${catCounts.drugs})` : ''}
            </button>
          </div>

          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search item or country..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] text-base sm:text-xs font-mono text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-teal-500/50"
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3.5 mt-5">
        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08] min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono truncate">
            <DollarSign className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 shrink-0" />
            <span className="truncate">Total Revenue</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.total_revenue)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            Market Gross Sales
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono truncate">
            <Box className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 shrink-0" />
            <span className="truncate">Realized COGS</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-700 dark:text-zinc-200 mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.total_cogs)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            Cost of units sold
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-emerald-50/90 to-white dark:from-emerald-500/[0.12] dark:via-emerald-500/[0.04] dark:to-[#0d141d]/85 border border-emerald-200/90 dark:border-emerald-500/30">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-mono truncate font-medium">
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Realized Profit</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums truncate">
            +{formatCompactCurrency(summary.total_realized_profit)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-zinc-400 font-mono block truncate mt-1">
            Rev - COGS - Fees
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-cyan-50/90 to-white dark:from-cyan-500/[0.12] dark:via-cyan-500/[0.04] dark:to-[#0d1521]/85 border border-cyan-200/90 dark:border-cyan-500/30">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-cyan-600 dark:text-cyan-400 font-mono truncate font-medium">
            <PackageCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">In-Stock Valuation</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.total_in_stock_valuation)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-zinc-400 font-mono block truncate mt-1">
            Unsold Stock Asset
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono truncate">
            <Receipt className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 shrink-0" />
            <span className="truncate">Market Fees Paid</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-slate-700 dark:text-zinc-200 mt-1.5 tabular-nums truncate">
            {formatCompactCurrency(summary.total_fees_paid)}
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            Taxes & fees
          </span>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-mono truncate">
            <Percent className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate">Overall ROI %</span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums truncate">
            +{summary.overall_roi}%
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            Profit / COGS
          </span>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className={`relative mt-5 space-y-2.5 md:hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {filteredItems.length === 0 ? (
          <div className="text-center py-8 text-slate-400 dark:text-zinc-500 font-mono text-xs rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/60 dark:bg-[#0c101b]/70">
            No inventory items matching this category yet.
          </div>
        ) : (
          filteredItems.map((item) => {
            const roiVal = parseFloat(item.roi_percent) || 0;
            const roiBadgeClass =
              roiVal > 0
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25'
                : roiVal < 0
                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/25'
                : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-white/[0.10]';

            return (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#0c101b]/80 font-mono text-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">{item.item_name}</div>
                    <div className="inline-flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-zinc-400 mt-0.5">
                      <CountryFlag country={item.country} />
                      <span>{item.country}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0 gap-1">
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold tabular-nums ${roiBadgeClass}`}>
                      {roiVal >= 0 ? '+' : ''}{item.roi_percent}% ROI
                    </span>
                    <span className={`font-bold tabular-nums text-xs ${item.realized_profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {item.realized_profit >= 0 ? '+' : ''}{formatCompactCurrency(item.realized_profit)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px]">
                  <div>
                    <div className="text-slate-400 dark:text-zinc-500">Bought ({item.qty_bought.toLocaleString()})</div>
                    <div className="text-slate-700 dark:text-zinc-200 tabular-nums">{formatCurrency(item.avg_buy_cost)} ea</div>
                  </div>
                  <div>
                    <div className="text-slate-400 dark:text-zinc-500">Sold ({item.qty_sold.toLocaleString()})</div>
                    <div className="text-slate-700 dark:text-zinc-200 tabular-nums">{formatCurrency(item.avg_sell_price)} ea</div>
                  </div>
                  <div>
                    <div className="text-slate-400 dark:text-zinc-500">Rev / COGS</div>
                    <div className="text-slate-800 dark:text-zinc-200 tabular-nums truncate">
                      {formatCompactCurrency(item.total_revenue)} / {formatCompactCurrency(item.cogs)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 dark:text-zinc-500">Stock ({item.in_stock_qty})</div>
                    <div className={`font-semibold tabular-nums ${item.in_stock_qty > 0 ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-500 dark:text-zinc-400'}`}>
                      {formatCompactCurrency(item.in_stock_valuation)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className={`relative mt-6 hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.08] transition-opacity ${loading ? 'opacity-60' : ''}`}>
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-100/90 dark:bg-[#090d16]/95 text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/[0.08]">
            <tr>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Item Name</th>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Origin</th>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Bought (Qty / Avg)</th>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Sold (Qty / Avg)</th>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Realized COGS</th>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Revenue</th>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Realized Profit</th>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">ROI</th>
              <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">In-Stock Valuation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.05] bg-white/60 dark:bg-[#0c101b]/70">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-8 text-slate-400 dark:text-zinc-500">
                  No inventory items matching this category yet.
                </td>
              </tr>
            ) : (
              filteredItems.map(item => {
                const roiVal = parseFloat(item.roi_percent) || 0;
                const roiBadgeClass =
                  roiVal > 0
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25'
                    : roiVal < 0
                    ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/25'
                    : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-white/[0.10]';

                return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-white">
                      {item.item_name}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                      <div className="inline-flex items-center gap-2">
                        <CountryFlag country={item.country} />
                        <span>{item.country}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-zinc-200">
                      <div>{item.qty_bought.toLocaleString()} pcs</div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500 tabular-nums mt-0.5">
                        {formatCurrency(item.avg_buy_cost)} ea
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-zinc-200">
                      <div>{item.qty_sold.toLocaleString()} pcs</div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500 tabular-nums mt-0.5">
                        {formatCurrency(item.avg_sell_price)} ea
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-300 tabular-nums">
                      {formatCurrency(item.cogs)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(item.total_revenue)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {item.realized_profit >= 0 ? '+' : ''}
                      {formatCurrency(item.realized_profit)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold tabular-nums ${roiBadgeClass}`}>
                        {roiVal >= 0 ? '+' : ''}{item.roi_percent}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div
                        className={`font-semibold tabular-nums ${
                          item.in_stock_qty > 0
                            ? 'text-cyan-600 dark:text-cyan-400'
                            : 'text-slate-600 dark:text-zinc-300'
                        }`}
                      >
                        {formatCurrency(item.in_stock_valuation)}
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500 tabular-nums mt-0.5">
                        {item.in_stock_qty} in stock
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="relative mt-4">
        <PaginationBar
          page={pagination.page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.total_pages}
          loading={loading}
          itemLabel="items"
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
