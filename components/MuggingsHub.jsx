'use client';

import React, { useState } from 'react';
import { formatCurrency, formatTornTimestamp } from '../lib/utils';
import { Skull, ShieldAlert, Swords, ExternalLink, EyeOff } from 'lucide-react';

export function MuggingsHub({ data }) {
  const [filter, setFilter] = useState('all');

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse">
        <div className="h-6 w-48 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-20 bg-slate-200/70 dark:bg-zinc-800/30 rounded-xl"></div>
      </div>
    );
  }

  const { summary, casualties = [] } = data;
  const netPositive = (summary.net_pl || 0) >= 0;

  const filteredCasualties = casualties.filter(item => {
    if (filter === 'incoming') return item.is_incoming;
    if (filter === 'outgoing') return !item.is_incoming;
    return true;
  });

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-7 shadow-xl relative overflow-hidden transition-all">
      {/* Background Soft Threat Glow */}
      <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-rose-500/[0.05] dark:bg-rose-500/[0.04] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.06] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <Skull className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              Mugging Defense & Casualties Hub
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Casualty feed, plunder logs, and attacker profiles</p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-zinc-950/80 border border-slate-200 dark:border-white/[0.06] p-1 rounded-xl text-xs font-mono overflow-x-auto no-scrollbar">
          <button
            onClick={() => setFilter('all')}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              filter === 'all' ? 'bg-white dark:bg-white/[0.08] text-slate-900 dark:text-white font-medium shadow-sm' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            All ({summary.total_count})
          </button>
          <button
            onClick={() => setFilter('incoming')}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              filter === 'incoming' ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-medium border border-rose-200 dark:border-rose-500/20' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Defensive ({summary.count_incoming})
          </button>
          <button
            onClick={() => setFilter('outgoing')}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
              filter === 'outgoing' ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium border border-emerald-200 dark:border-emerald-500/20' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Offensive ({summary.count_outgoing})
          </button>
        </div>
      </div>

      {/* Tally Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5 mt-5">
        {/* Total Lost */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-rose-200 dark:border-rose-500/20">
          <div className="flex items-center justify-between text-xs font-mono text-rose-600 dark:text-rose-400 mb-1">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> Total Cash Lost
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20">
              {summary.count_incoming} Incidents
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
            -{formatCurrency(summary.total_lost)}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono">Defensive casualties</span>
        </div>

        {/* Total Won */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-emerald-200 dark:border-emerald-500/20">
          <div className="flex items-center justify-between text-xs font-mono text-emerald-600 dark:text-emerald-400 mb-1">
            <span className="flex items-center gap-1.5 font-medium">
              <Swords className="w-3.5 h-3.5 shrink-0" /> Cash Plundered by You
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20">
              {summary.count_outgoing} Hits
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            +{formatCurrency(summary.total_won)}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono">Offensive plunder</span>
        </div>

        {/* Net P&L */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/30 border border-slate-200/80 dark:border-white/[0.06]">
          <div className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-zinc-400 mb-1">
            <span>Net Mugging P&L</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${netPositive ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10' : 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10'}`}>
              {netPositive ? 'Surplus' : 'Deficit'}
            </span>
          </div>
          <div className={`text-xl sm:text-2xl font-mono font-bold tabular-nums ${netPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {netPositive ? '+' : ''}{formatCurrency(summary.net_pl)}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono">Lifetime balance</span>
        </div>
      </div>

      {/* Casualty Feed Table */}
      <div className="mt-6">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.06]">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-100/90 dark:bg-zinc-950/90 text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/[0.06]">
              <tr>
                <th className="py-3 px-4 font-medium">Outcome</th>
                <th className="py-3 px-4 font-medium">Target / Attacker</th>
                <th className="py-3 px-4 font-medium">Amount Mugged</th>
                <th className="py-3 px-4 font-medium">Stealth</th>
                <th className="py-3 px-4 font-medium">Timestamp (TCT / Local)</th>
                <th className="py-3 px-4 font-medium text-right">Target Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.04] bg-white/50 dark:bg-zinc-900/20">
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
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        {item.is_incoming ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 text-[10px] font-bold">
                            MUGGED
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 text-[10px] font-bold">
                            PLUNDERED
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-white">
                        <div className="flex items-center gap-1.5">
                          <span>{item.target_name || (item.is_stealth ? 'Stealthed Mugger' : 'Anonymous')}</span>
                          {item.target_id && (
                            <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-normal">[{item.target_id}]</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap font-bold tabular-nums text-sm">
                        <span className={item.is_incoming ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          {item.is_incoming ? '-' : '+'}{formatCurrency(item.amount)}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {item.is_stealth ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400">
                            <EyeOff className="w-3 h-3" /> Anonymous
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 dark:text-zinc-400">Revealed</span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-zinc-400 text-[11px]">
                        <div>{tct}</div>
                        <div className="text-[10px] text-slate-400 dark:text-zinc-500">{local}</div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-right">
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
                          <span className="text-slate-400 dark:text-zinc-600 text-[11px] italic">Stealthed</span>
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
    </div>
  );
}
