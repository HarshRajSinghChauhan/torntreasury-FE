'use client';

import React, { useState } from 'react';
import { ActivityLog } from '../lib/api';
import { formatTornTimestamp } from '../lib/utils';
import { Activity, Search, Tag, Filter } from 'lucide-react';

interface CashFlowStreamProps {
  logs: ActivityLog[];
}

export function CashFlowStream({ logs }: CashFlowStreamProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = ['all', ...Array.from(new Set(logs.map(l => l.category || 'General')))];

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'all' || (log.category || 'General') === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-7 shadow-xl relative overflow-hidden transition-all">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-white/[0.06] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight flex items-center gap-2">
              Financial Audit Stream
            </h2>
            <p className="text-xs text-zinc-400">Permanent deduplicated transaction and operational logs</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-auto">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 pr-3 py-1.5 bg-zinc-950/80 border border-white/[0.08] rounded-xl text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50 w-full sm:w-60"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1 sm:gap-1.5 mt-4 overflow-x-auto no-scrollbar py-0.5">
        {categories.map((cat, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedCategory(cat)}
            className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-mono capitalize transition-all whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-white/[0.08] text-white font-medium shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Stream List */}
      <div className="mt-4 space-y-2 max-h-[420px] overflow-y-auto pr-1">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-10 text-zinc-500 font-mono text-xs">
            No audit logs found matching your filters.
          </div>
        ) : (
          filteredLogs.map(log => {
            const { tct, local } = formatTornTimestamp(log.timestamp);
            return (
              <div
                key={log.id}
                className="p-3 sm:p-3.5 rounded-2xl bg-zinc-900/30 border border-white/[0.04] hover:border-white/[0.08] transition-all font-mono text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-2.5"
              >
                <div className="flex items-start sm:items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded-md bg-white/[0.04] text-zinc-300 text-[10px] uppercase font-bold border border-white/[0.06] shrink-0 mt-0.5 sm:mt-0">
                    {log.category || 'Log'}
                  </span>
                  <span className="text-zinc-200 font-medium leading-relaxed">
                    {log.title}
                  </span>
                </div>

                <div className="text-left sm:text-right text-[11px] text-zinc-400 whitespace-nowrap pl-0 sm:pl-2 shrink-0">
                  <div className="text-zinc-300 font-medium">{tct}</div>
                  <div className="text-[10px] text-zinc-500">{local}</div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
