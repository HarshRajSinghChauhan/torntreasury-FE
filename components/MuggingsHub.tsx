'use client';

import React, { useState } from 'react';
import { MuggingsData } from '../lib/api';
import { formatCurrency, formatTornTimestamp } from '../lib/utils';
import { Skull, ShieldAlert, Swords, ExternalLink, EyeOff, Filter } from 'lucide-react';

interface MuggingsHubProps {
  data: MuggingsData | null;
}

export function MuggingsHub({ data }: MuggingsHubProps) {
  const [filter, setFilter] = useState<'all' | 'incoming' | 'outgoing'>('all');

  if (!data) {
    return (
      <div className="bg-[#0e1422] border border-slate-800 rounded-2xl p-6 animate-pulse">
        <div className="h-6 w-48 bg-slate-800 rounded mb-4"></div>
        <div className="h-20 bg-slate-900 rounded"></div>
      </div>
    );
  }

  const { summary, casualties } = data;
  const netPositive = summary.net_pl >= 0;

  const filteredCasualties = casualties.filter(item => {
    if (filter === 'incoming') return item.is_incoming;
    if (filter === 'outgoing') return !item.is_incoming;
    return true;
  });

  return (
    <div className="bg-[#0e1422] border border-red-950/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      {/* Background Ambient Threat Glow */}
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-red-600/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800/80 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400">
            <Skull className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
              Mugging Casualties & Defense Hub
            </h2>
            <p className="text-xs text-slate-400">Tactical attack log tracking losses, bounties, and retaliations</p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 p-1 rounded-lg text-xs font-mono">
          <button
            onClick={() => setFilter('all')}
            className={`px-2.5 py-1 rounded transition-all ${
              filter === 'all' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({summary.total_count})
          </button>
          <button
            onClick={() => setFilter('incoming')}
            className={`px-2.5 py-1 rounded transition-all ${
              filter === 'incoming' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Casualties ({summary.count_incoming})
          </button>
          <button
            onClick={() => setFilter('outgoing')}
            className={`px-2.5 py-1 rounded transition-all ${
              filter === 'outgoing' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Offensive ({summary.count_outgoing})
          </button>
        </div>
      </div>

      {/* Overview Tally Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
        {/* Total Lost */}
        <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/40">
          <div className="flex items-center justify-between text-xs font-mono text-red-400 mb-1">
            <span className="flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Total Lost to Muggers
            </span>
            <span className="px-1.5 py-0.5 rounded bg-red-500/20 border border-red-500/30 text-[10px]">
              {summary.count_incoming} Incidents
            </span>
          </div>
          <div className="text-2xl font-mono font-bold text-red-400">
            -{formatCurrency(summary.total_lost)}
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Defensive casualties</span>
        </div>

        {/* Total Won */}
        <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/40">
          <div className="flex items-center justify-between text-xs font-mono text-emerald-400 mb-1">
            <span className="flex items-center gap-1">
              <Swords className="w-3.5 h-3.5" /> Cash Mugged by You
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-[10px]">
              {summary.count_outgoing} Hits
            </span>
          </div>
          <div className="text-2xl font-mono font-bold text-emerald-400">
            +{formatCurrency(summary.total_won)}
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Offensive plunder</span>
        </div>

        {/* Net P&L */}
        <div className={`p-4 rounded-xl border ${netPositive ? 'bg-emerald-950/10 border-emerald-900/30' : 'bg-red-950/10 border-red-900/30'}`}>
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-1">
            <span>Net Mugging P&L</span>
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${netPositive ? 'text-emerald-400 bg-emerald-500/10' : 'text-red-400 bg-red-500/10'}`}>
              {netPositive ? 'PROFITABLE' : 'CASUALTY DEFICIT'}
            </span>
          </div>
          <div className={`text-2xl font-mono font-bold ${netPositive ? 'text-emerald-400' : 'text-red-400'}`}>
            {netPositive ? '+' : ''}{formatCurrency(summary.net_pl)}
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Net operational balance</span>
        </div>
      </div>

      {/* Casualty Feed Table */}
      <div className="mt-6">
        <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
          <span>Casualty Feed & Target Log</span>
          <span className="text-slate-500">Showing {filteredCasualties.length} entries</span>
        </h3>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Target / Attacker</th>
                <th className="py-2.5 px-3">Amount Mugged</th>
                <th className="py-2.5 px-3">Stealth</th>
                <th className="py-2.5 px-3">Timestamp (TCT / Local)</th>
                <th className="py-2.5 px-3 text-right">Target Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
              {filteredCasualties.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-slate-500">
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
                    <tr key={item.id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {item.is_incoming ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-bold">
                            MUG VICTIM
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                            PLUNDERED
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-200">
                            {item.target_name || (item.is_stealth ? 'Stealthed Mugger' : 'Anonymous')}
                          </span>
                          {item.target_id && (
                            <span className="text-[10px] text-slate-500">[{item.target_id}]</span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap font-bold text-sm">
                        <span className={item.is_incoming ? 'text-red-400' : 'text-emerald-400'}>
                          {item.is_incoming ? '-' : '+'}{formatCurrency(item.amount)}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {item.is_stealth ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-400 font-semibold">
                            <EyeOff className="w-3 h-3" /> Anonymous (Stealth)
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">Revealed</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-400 text-[11px]">
                        <div>{tct}</div>
                        <div className="text-[10px] text-slate-500">{local}</div>
                      </td>

                      <td className="py-2.5 px-3 whitespace-nowrap text-right">
                        {profileUrl ? (
                          <a
                            href={profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] transition-colors"
                          >
                            <span>Profile</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </a>
                        ) : (
                          <span className="text-slate-500 text-[10px] italic">Stealthed</span>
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
