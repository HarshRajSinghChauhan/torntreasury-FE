'use client';

import React, { useState } from 'react';
import { ActivityLog } from '../lib/api';
import { formatTornTimestamp } from '../lib/utils';
import { Activity, Search, Tag } from 'lucide-react';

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
    <div className="bg-[#0e1422] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800/80 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
              Historical Financial Activity Stream
            </h2>
            <p className="text-xs text-slate-400">Permanent deduplicated audit logs with dual timestamps</p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search activity..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 w-full sm:w-56"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-1.5 mt-4">
        {categories.map((cat, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedCategory(cat)}
            className={`px-2.5 py-1 rounded-md text-xs font-mono capitalize transition-all ${
              selectedCategory === cat
                ? 'bg-slate-800 text-white font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Stream List */}
      <div className="mt-4 space-y-2 max-h-[380px] overflow-y-auto pr-1">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-slate-500 font-mono text-xs">
            No financial activity matching filters.
          </div>
        ) : (
          filteredLogs.map(log => {
            const { tct, local } = formatTornTimestamp(log.timestamp);
            return (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80 hover:border-slate-700 transition-all font-mono text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-start sm:items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] uppercase font-bold border border-slate-700">
                    {log.category || 'Log'}
                  </span>
                  <span className="text-slate-200 font-medium">
                    {log.title}
                  </span>
                </div>

                <div className="text-right text-[11px] text-slate-400 whitespace-nowrap pl-2">
                  <div className="text-slate-300 font-semibold">{tct}</div>
                  <div className="text-[10px] text-slate-500">{local}</div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
