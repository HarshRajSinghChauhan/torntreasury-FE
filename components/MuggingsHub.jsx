'use client';

import React, { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatCurrency, formatTornTimestamp } from '../lib/utils';
import {
  Skull,
  ShieldAlert,
  Swords,
  ExternalLink,
  EyeOff,
  TrendingDown,
  TrendingUp,
  VenetianMask,
  Glasses,
  User,
} from 'lucide-react';

const DEFAULT_MUGGINGS_PARAMS = { page: 1, limit: 10, filter: 'all' };

export function MuggingsHub({ data: initialData, lastSynced = null }) {
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const queryParams = useMemo(() => ({ page, limit, filter }), [page, limit, filter]);
  const { data, loading } = usePaginatedQuery({
    initialData,
    fetcher: api.getMuggings,
    params: queryParams,
    defaultParams: DEFAULT_MUGGINGS_PARAMS,
    refreshKey: lastSynced,
  });

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse border-rose-200/70 dark:border-rose-500/20">
        <div className="h-6 w-48 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-20 bg-slate-200/70 dark:bg-zinc-800/30 rounded-xl"></div>
      </div>
    );
  }

  const { summary, casualties = [] } = data;
  const pagination = data.pagination || { page: 1, limit, total: casualties.length, total_pages: 1 };
  const netPositive = (summary.net_pl || 0) >= 0;
  const filteredCasualties = casualties;

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-rose-200/80 dark:border-rose-500/20">
      {/* Background Soft Threat Glow */}
      <div className="absolute -top-16 -left-16 w-72 h-72 bg-rose-500/[0.08] dark:bg-rose-500/[0.10] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-rose-500/[0.05] dark:bg-rose-500/[0.05] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0 shadow-[0_0_16px_rgba(244,63,94,0.16)]">
            <Skull className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              Mugging Defense & Casualties Hub
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Casualty feed, plunder logs, and attacker profiles
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono overflow-x-auto no-scrollbar">
          <button
            onClick={() => { setFilter('all'); setPage(1); }}
            className={`px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              filter === 'all'
                ? 'bg-white dark:bg-white/[0.09] text-slate-900 dark:text-white font-semibold border border-slate-200 dark:border-white/[0.12] shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            All ({summary.total_count})
          </button>
          <button
            onClick={() => { setFilter('incoming'); setPage(1); }}
            className={`px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              filter === 'incoming'
                ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold border border-rose-200 dark:border-rose-500/25'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            Defensive ({summary.count_incoming})
          </button>
          <button
            onClick={() => { setFilter('outgoing'); setPage(1); }}
            className={`px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              filter === 'outgoing'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-200 dark:border-emerald-500/25'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            Offensive ({summary.count_outgoing})
          </button>
        </div>
      </div>

      {/* Tally Metrics Grid */}
      <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-5">
        {/* Total Lost */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-rose-50/90 to-white dark:from-rose-500/[0.12] dark:via-rose-500/[0.04] dark:to-[#0d111d]/80 border border-rose-200/90 dark:border-rose-500/25">
          <div className="flex items-center justify-between text-xs font-mono text-rose-600 dark:text-rose-400 mb-2">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> Total Cash Lost
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-rose-100/80 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/25 font-semibold">
              {summary.count_incoming} Incidents
            </span>
          </div>
          <div className="text-xl sm:text-2xl lg:text-[28px] font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums leading-tight truncate">
            -{formatCurrency(summary.total_lost)}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400 shrink-0"></span>
            <span>Defensive casualties</span>
          </div>
        </div>

        {/* Total Won */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/90 to-white dark:from-emerald-500/[0.12] dark:via-emerald-500/[0.04] dark:to-[#0d111d]/80 border border-emerald-200/90 dark:border-emerald-500/25">
          <div className="flex items-center justify-between text-xs font-mono text-emerald-600 dark:text-emerald-400 mb-2">
            <span className="flex items-center gap-1.5 font-medium">
              <Swords className="w-3.5 h-3.5 shrink-0" /> Cash Plundered by You
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100/80 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/25 font-semibold">
              {summary.count_outgoing} Hits
            </span>
          </div>
          <div className="text-xl sm:text-2xl lg:text-[28px] font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums leading-tight truncate">
            +{formatCurrency(summary.total_won)}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0"></span>
            <span>Offensive plunder</span>
          </div>
        </div>

        {/* Net P&L */}
        <div
          className={`p-4 sm:p-5 rounded-2xl bg-gradient-to-br border ${
            netPositive
              ? 'from-emerald-50/90 to-white dark:from-emerald-500/[0.12] dark:via-emerald-500/[0.04] dark:to-[#0d111d]/80 border-emerald-200/90 dark:border-emerald-500/25'
              : 'from-rose-50/90 to-white dark:from-rose-500/[0.12] dark:via-rose-500/[0.04] dark:to-[#0d111d]/80 border-rose-200/90 dark:border-rose-500/25'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono mb-2">
            <span className={`flex items-center gap-1.5 font-medium ${netPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {netPositive ? <TrendingUp className="w-3.5 h-3.5 shrink-0" /> : <TrendingDown className="w-3.5 h-3.5 shrink-0" />}
              Net Mugging P&L
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wide shadow-sm ${
                netPositive
                  ? 'bg-emerald-500 text-zinc-950 shadow-emerald-500/25'
                  : 'bg-rose-500 text-white shadow-rose-500/25'
              }`}
            >
              {netPositive ? 'Surplus' : 'Deficit'}
            </span>
          </div>
          <div className={`text-xl sm:text-2xl lg:text-[28px] font-mono font-bold tabular-nums leading-tight truncate ${netPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {netPositive ? '+' : ''}{formatCurrency(summary.net_pl)}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${netPositive ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-rose-500 dark:bg-rose-400'}`}></span>
            <span>Lifetime balance</span>
            {netPositive ? (
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 ml-0.5" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 ml-0.5" />
            )}
          </div>
        </div>
      </div>

      {/* Casualty Feed - Mobile Cards */}
      <div className={`relative mt-5 space-y-2.5 md:hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {filteredCasualties.length === 0 ? (
          <div className="text-center py-8 text-slate-400 dark:text-zinc-500 font-mono text-xs rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/60 dark:bg-[#0c101b]/70">
            No mugging incidents found in this filter.
          </div>
        ) : (
          filteredCasualties.map((item) => {
            const { tct, local } = formatTornTimestamp(item.timestamp);
            const profileUrl = item.target_id
              ? `https://www.torn.com/profiles.php?XID=${item.target_id}`
              : null;

            return (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#0c101b]/80 font-mono text-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      {item.is_incoming ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/25 text-[10px] font-bold tracking-wide">
                          MUGGED
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25 text-[10px] font-bold tracking-wide">
                          PLUNDERED
                        </span>
                      )}
                      {item.is_stealth ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400">
                          <EyeOff className="w-3 h-3" /> Anonymous
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 dark:text-zinc-400">Revealed</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-white truncate">
                      {item.is_stealth ? (
                        <VenetianMask className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 shrink-0" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 shrink-0" />
                      )}
                      <span className="truncate">{item.target_name || (item.is_stealth ? 'Stealthed Mugger' : 'Anonymous')}</span>
                      {item.target_id && (
                        <span className="text-[10px] text-slate-500 dark:text-zinc-500 shrink-0">[{item.target_id}]</span>
                      )}
                    </div>
                  </div>

                  <div className="font-bold tabular-nums text-sm shrink-0">
                    <span className={item.is_incoming ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                      {item.is_incoming ? '-' : '+'}{formatCurrency(item.amount)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px]">
                  <div className="text-slate-500 dark:text-zinc-400 min-w-0">
                    <div className="truncate">{tct}</div>
                    <div className="text-[10px] text-slate-400 dark:text-zinc-500 truncate">{local}</div>
                  </div>
                  {profileUrl ? (
                    <a
                      href={profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-300 text-[11px] shrink-0"
                    >
                      <span>Profile</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-400 dark:text-zinc-500 text-[10.5px] italic shrink-0">
                      <Glasses className="w-3 h-3" />
                      <span>Stealthed</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Casualty Feed Table (Desktop) */}
      <div className={`relative mt-6 hidden md:block transition-opacity ${loading ? 'opacity-60' : ''}`}>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.08]">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-100/90 dark:bg-[#090d16]/90 text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/[0.08]">
              <tr>
                <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Outcome</th>
                <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Target / Attacker</th>
                <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Amount Mugged</th>
                <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Stealth</th>
                <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider">Timestamp (TCT / Local)</th>
                <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider text-right">Target Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.05] bg-white/60 dark:bg-[#0c101b]/70">
              {filteredCasualties.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400 dark:text-zinc-500">
                    No mugging incidents found in this filter.
                  </td>
                </tr>
              ) : (
                filteredCasualties.map((item) => {
                  const { tct, local } = formatTornTimestamp(item.timestamp);
                  const profileUrl = item.target_id
                    ? `https://www.torn.com/profiles.php?XID=${item.target_id}`
                    : null;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.is_incoming ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/25 text-[10px] font-bold tracking-wide">
                            MUGGED
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25 text-[10px] font-bold tracking-wide">
                            PLUNDERED
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          {item.is_stealth ? (
                            <VenetianMask className="w-4 h-4 text-slate-400 dark:text-zinc-400 shrink-0" />
                          ) : (
                            <User className="w-4 h-4 text-slate-400 dark:text-zinc-400 shrink-0" />
                          )}
                          <span>{item.target_name || (item.is_stealth ? 'Stealthed Mugger' : 'Anonymous')}</span>
                          {item.target_id && (
                            <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-normal">[{item.target_id}]</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-bold tabular-nums text-sm">
                        <span className={item.is_incoming ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          {item.is_incoming ? '-' : '+'}{formatCurrency(item.amount)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.is_stealth ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                            <EyeOff className="w-3.5 h-3.5" /> Anonymous
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 dark:text-zinc-400">Revealed</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-300 text-[11px]">
                        <div className="font-medium">{tct}</div>
                        <div className="text-[10px] text-slate-400 dark:text-zinc-500 mt-0.5">{local}</div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        {profileUrl ? (
                          <a
                            href={profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-300 text-[11px] transition-all"
                          >
                            <span>Profile</span>
                            <ExternalLink className="w-3 h-3 text-slate-500 dark:text-zinc-400" />
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-slate-400 dark:text-zinc-500 text-[11px] italic">
                            <Glasses className="w-3.5 h-3.5" />
                            <span>Stealthed</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="relative mt-4">
        <PaginationBar
          page={pagination.page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.total_pages}
          loading={loading}
          itemLabel="incidents"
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
