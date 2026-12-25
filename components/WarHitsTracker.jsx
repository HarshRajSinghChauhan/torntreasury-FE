'use client';

import React, { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useDebouncedValue, usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatTornTimestamp } from '../lib/utils';
import {
  Swords,
  Target,
  ShieldAlert,
  Flame,
  Zap,
  ExternalLink,
  Search,
  ListOrdered,
  Users,
  Trophy,
  CalendarClock,
  ChevronRight,
} from 'lucide-react';

const CATEGORY_STYLES = {
  inside: {
    label: 'Inside War',
    badge: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
  },
  outside: {
    label: 'Outside',
    badge: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
  },
  war_attempt: {
    label: 'War Attempt',
    badge: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
  },
  incoming: {
    label: 'Incoming',
    badge: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
  },
};

const OUTCOME_STYLES = {
  live: {
    label: 'LIVE',
    badge: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
  },
  won: {
    label: 'WON',
    badge: 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-500/30',
  },
  lost: {
    label: 'LOST',
    badge: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
  },
  ended: {
    label: 'ENDED',
    badge: 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-white/[0.1]',
  },
};

const DEFAULT_WAR_PARAMS = {
  warId: '',
  page: 1,
  limit: 10,
  view: 'hits',
  filter: 'all',
  search: '',
  warsPage: 1,
  warsLimit: 10,
};

export function WarHitsTracker({ data: initialData, selectedWarId, onSelectWar, lastSynced = null }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [viewMode, setViewMode] = useState('hits'); // 'hits' | 'targets'
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [warsPage, setWarsPage] = useState(1);
  const [warsLimit, setWarsLimit] = useState(10);

  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 250);
  const queryParams = useMemo(
    () => ({
      warId: selectedWarId || '',
      page,
      limit,
      view: viewMode,
      filter: activeFilter,
      search: debouncedSearch,
      warsPage,
      warsLimit,
    }),
    [selectedWarId, page, limit, viewMode, activeFilter, debouncedSearch, warsPage, warsLimit]
  );

  const { data, loading } = usePaginatedQuery({
    initialData,
    fetcher: api.getWarOverview,
    params: queryParams,
    defaultParams: DEFAULT_WAR_PARAMS,
    refreshKey: lastSynced,
  });

  const summary = data?.summary || {};
  const wars = data?.wars || [];
  const warsPagination = data?.wars_pagination || { page: 1, limit: warsLimit, total: wars.length, total_pages: 1 };
  const selectedWar = data?.selected_war || null;
  const activeWarId = selectedWar?.war_id || selectedWarId;
  const counts = data?.counts || {};
  const filteredHits = viewMode === 'hits' ? (data?.hits || data?.items || []) : [];
  const filteredTargets = viewMode === 'targets' ? (data?.by_target || data?.items || []) : [];
  const pagination = data?.pagination || {
    page: 1,
    limit,
    total: viewMode === 'targets' ? filteredTargets.length : filteredHits.length,
    total_pages: 1,
  };
  const totalHitsCount = counts.hits ?? ((summary.inside_hits || 0) + (summary.outside_hits || 0) + (summary.war_attempts || 0) + (summary.incoming_hits || 0));
  const totalWarsCount = counts.wars ?? warsPagination.total ?? wars.length;

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse border-emerald-200/70 dark:border-emerald-500/20">
        <div className="h-6 w-52 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-28 bg-slate-200/70 dark:bg-zinc-800/30 rounded-xl"></div>
      </div>
    );
  }

  const totalRespect = summary.total_respect_gained || 0;
  const insideShare = totalRespect > 0 ? Math.round(((summary.inside_respect || 0) / totalRespect) * 1000) / 10 : 0;
  const outsideShare = totalRespect > 0 ? Math.round((100 - insideShare) * 10) / 10 : 0;

  const userPct = selectedWar?.target_score > 0
    ? Math.min(100, Math.round((selectedWar.user_score / selectedWar.target_score) * 1000) / 10)
    : 0;
  const enemyPct = selectedWar?.target_score > 0
    ? Math.min(100, Math.round((selectedWar.enemy_score / selectedWar.target_score) * 1000) / 10)
    : 0;

  const handleWarClick = (warId) => {
    setActiveFilter('all');
    setPage(1);
    if (onSelectWar) onSelectWar(warId, { syncOnly: true });
  };

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-emerald-200/80 dark:border-emerald-500/20">
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-20 -right-16 w-72 h-72 bg-emerald-500/[0.08] dark:bg-emerald-500/[0.10] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 left-1/4 w-72 h-72 bg-sky-500/[0.06] dark:bg-sky-500/[0.06] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header + View Switcher */}
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 shadow-[0_0_16px_rgba(16,185,129,0.16)]">
            <Swords className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
              Ranked War Hits Archive
              {selectedWar && (
                <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${OUTCOME_STYLES[selectedWar.outcome]?.badge || OUTCOME_STYLES.ended.badge}`}>
                  WAR #{selectedWar.war_id} &bull; {OUTCOME_STYLES[selectedWar.outcome]?.label || 'ENDED'}
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Inside war hits and outside hits tracked strictly per ranked war window and preserved across wars
            </p>
          </div>
        </div>

        {/* View Mode */}
        <div className="flex items-center gap-1 self-start lg:self-auto bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono">
          <button
            type="button"
            onClick={() => { setViewMode('hits'); setPage(1); }}
            className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
              viewMode === 'hits'
                ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 font-semibold border border-sky-200 dark:border-sky-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            Hit Log
          </button>
          <button
            type="button"
            onClick={() => { setViewMode('targets'); setPage(1); }}
            className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 ${
              viewMode === 'targets'
                ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 font-semibold border border-sky-200 dark:border-sky-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Targets
          </button>
        </div>
      </div>

      {/* Ranked Wars Selector Rows (Current + Archived Wars) */}
      {(wars.length > 0 || totalWarsCount > 0) && (
        <div className="relative mt-4">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-2">
            <span className="flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5" />
              Ranked Wars ({totalWarsCount}) — Click a war to inspect its hits
            </span>
          </div>
          <div className={`space-y-2 transition-opacity ${loading ? 'opacity-60' : ''}`}>
            {wars.map((w) => {
              const isSelected = w.war_id === activeWarId;
              const outcomeStyle = OUTCOME_STYLES[w.outcome] || OUTCOME_STYLES.ended;
              const startFmt = formatTornTimestamp(w.start_timestamp);
              const endFmt = w.end_timestamp > 0 ? formatTornTimestamp(w.end_timestamp) : null;

              return (
                <button
                  key={w.war_id}
                  type="button"
                  onClick={() => handleWarClick(w.war_id)}
                  className={`w-full text-left p-3 sm:px-4 sm:py-3 rounded-2xl border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-emerald-50/70 dark:bg-emerald-500/[0.08] border-emerald-300 dark:border-emerald-500/40 shadow-sm'
                      : 'bg-slate-50/80 dark:bg-[#090d16]/75 border-slate-200/80 dark:border-white/[0.07] hover:border-slate-300 dark:hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border shrink-0 mt-0.5 sm:mt-0 ${outcomeStyle.badge}`}>
                      {outcomeStyle.label}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-slate-400 dark:text-zinc-500">#{w.war_id}</span>
                        <span>
                          <span className="text-emerald-600 dark:text-emerald-400">{w.user_faction_name}</span>
                          {' '}vs{' '}
                          <span className="text-rose-600 dark:text-rose-400">{w.enemy_faction_name}</span>
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                          ({w.user_score?.toLocaleString()} – {w.enemy_score?.toLocaleString()} / {w.target_score?.toLocaleString()})
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 mt-0.5" title={startFmt.local}>
                        {startFmt.tct} &rarr; {endFmt ? endFmt.tct : 'In Progress'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap font-mono text-[11px] shrink-0">
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 tabular-nums">
                      Inside: {w.inside_hits} (+{w.inside_respect})
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20 tabular-nums">
                      Outside: {w.outside_hits} (+{w.outside_respect})
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-200/70 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200 tabular-nums font-semibold">
                      Total: +{w.total_respect}
                    </span>
                    <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'text-emerald-500 translate-x-0.5' : 'text-slate-400'}`} />
                  </div>
                </button>
              );
            })}
          </div>
          {totalWarsCount > 10 && (
            <div className="mt-2.5">
              <PaginationBar
                compact
                page={warsPagination.page}
                limit={warsLimit}
                total={warsPagination.total}
                totalPages={warsPagination.total_pages}
                loading={loading}
                itemLabel="wars"
                onPageChange={setWarsPage}
                onLimitChange={(nextLimit) => {
                  setWarsLimit(nextLimit);
                  setWarsPage(1);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Selected War Scoreboard */}
      {selectedWar && (
        <div className="relative mt-4 p-4 rounded-2xl bg-slate-50/90 dark:bg-[#090d16]/85 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-zinc-300">
              <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>
                <strong className="text-emerald-600 dark:text-emerald-400">{selectedWar.user_faction_name}</strong>
                {' '}vs{' '}
                <strong className="text-rose-600 dark:text-rose-400">{selectedWar.enemy_faction_name}</strong>
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-zinc-400 flex-wrap">
              <span>Target: <strong className="text-slate-900 dark:text-white tabular-nums">{selectedWar.target_score?.toLocaleString()}</strong></span>
              <span>•</span>
              <span>Chain: <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">{selectedWar.user_chain || 0}</strong></span>
              <span>•</span>
              <span>Started: <strong className="tabular-nums" title={formatTornTimestamp(selectedWar.start_timestamp).local}>{formatTornTimestamp(selectedWar.start_timestamp).tct}</strong></span>
              {selectedWar.end_timestamp > 0 && (
                <>
                  <span>•</span>
                  <span>Ended: <strong className="tabular-nums" title={formatTornTimestamp(selectedWar.end_timestamp).local}>{formatTornTimestamp(selectedWar.end_timestamp).tct}</strong></span>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[11px] font-mono mb-1">
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold">{selectedWar.user_faction_name}</span>
                <span className="tabular-nums text-slate-700 dark:text-zinc-200 font-bold">
                  {selectedWar.user_score?.toLocaleString()} ({userPct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-zinc-900 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${userPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-mono mb-1">
                <span className="text-rose-700 dark:text-rose-300 font-semibold">{selectedWar.enemy_faction_name}</span>
                <span className="tabular-nums text-slate-700 dark:text-zinc-200 font-bold">
                  {selectedWar.enemy_score?.toLocaleString()} ({enemyPct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-zinc-900 overflow-hidden">
                <div className="h-full bg-rose-500 rounded-full transition-all" style={{ width: `${enemyPct}%` }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards Grid (Strictly for Selected War Window) */}
      <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5 mt-5">
        <div className="p-3 sm:p-4 rounded-2xl bg-emerald-50/70 dark:bg-[#0d1917]/80 border border-emerald-200/80 dark:border-emerald-500/25 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-400 font-medium truncate">Inside War Hits</span>
            <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="text-base sm:text-lg lg:text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums truncate">
            {summary.inside_hits || 0} hits
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono block truncate mt-1">
            +{summary.inside_respect || 0} respect &bull; Avg FF {summary.inside_avg_ff || 0}
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-sky-50/70 dark:bg-[#0c1624]/80 border border-sky-200/80 dark:border-sky-500/25 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-400 font-medium truncate">Outside Hits (In War)</span>
            <Flame className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          </div>
          <div className="text-base sm:text-lg lg:text-xl font-mono font-bold text-sky-600 dark:text-sky-400 mt-1.5 tabular-nums truncate">
            {summary.outside_hits || 0} hits
          </div>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono block truncate mt-1">
            +{summary.outside_respect || 0} respect &bull; Avg FF {summary.outside_avg_ff || 0}
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Total Respect &amp; Energy</span>
            <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          </div>
          <div className="text-base sm:text-lg lg:text-xl font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            +{summary.total_respect_gained || 0}
          </div>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            ~{(summary.estimated_energy_used || 0).toLocaleString()}E &bull; {summary.respect_per_25e || 0} resp/hit
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Attempts &amp; Incoming</span>
            <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          </div>
          <div className="text-base sm:text-lg lg:text-xl font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {summary.war_attempts || 0} / {summary.incoming_hits || 0}
          </div>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono block truncate mt-1">
            War lost/assist &bull; Enemy hits on you
          </span>
        </div>
      </div>

      {/* Inside vs Outside Respect Ratio Bar */}
      {totalRespect > 0 && (
        <div className="relative mt-5 p-3.5 sm:p-4 rounded-2xl bg-slate-50/80 dark:bg-[#090d16]/75 border border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-2">
            <span>War Respect Split (Inside vs Outside)</span>
            <span className="tabular-nums font-semibold text-slate-700 dark:text-zinc-200">
              Peak Chain: #{summary.max_chain || 0}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-zinc-900 overflow-hidden flex gap-0.5">
            {insideShare > 0 && (
              <div className="bg-emerald-500 h-full transition-all" style={{ width: `${insideShare}%` }} title={`Inside War: ${insideShare}%`} />
            )}
            {outsideShare > 0 && (
              <div className="bg-sky-500 h-full transition-all" style={{ width: `${outsideShare}%` }} title={`Outside: ${outsideShare}%`} />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2.5 text-[11px] font-mono">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Inside War:</span>
              <span className="font-semibold tabular-nums">{insideShare}% (+{summary.inside_respect || 0})</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              <span>Outside Hits:</span>
              <span className="font-semibold tabular-nums">{outsideShare}% (+{summary.outside_respect || 0})</span>
            </div>
          </div>
        </div>
      )}

      {/* Filter Pills + Search */}
      <div className="relative mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono overflow-x-auto no-scrollbar">
          {[
            { key: 'all', label: `All (${totalHitsCount})` },
            { key: 'inside', label: `Inside War (${summary.inside_hits || 0})` },
            { key: 'outside', label: `Outside (${summary.outside_hits || 0})` },
            { key: 'war_attempt', label: `Lost / Assist (${summary.war_attempts || 0})` },
            { key: 'incoming', label: `Incoming (${summary.incoming_hits || 0})` },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => { setActiveFilter(f.key); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                activeFilter === f.key
                  ? (f.key === 'all'
                      ? 'bg-white dark:bg-white/[0.09] text-slate-900 dark:text-white font-semibold border border-slate-200 dark:border-white/[0.12] shadow-sm'
                      : `${CATEGORY_STYLES[f.key]?.badge} font-semibold border shadow-sm`)
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            placeholder="Search player, faction, result..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100/90 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] text-base sm:text-xs font-mono text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400 dark:focus:border-emerald-500/40"
          />
        </div>
      </div>

      {/* Mobile Cards List */}
      <div className={`relative mt-4 space-y-2.5 md:hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {viewMode === 'hits' ? (
          filteredHits.length === 0 ? (
            <div className="py-10 text-center font-mono text-xs text-slate-400 dark:text-zinc-500 rounded-2xl border border-slate-200 dark:border-white/[0.06] bg-white/60 dark:bg-[#090d16]/60">
              No attack hits recorded during this war window.
            </div>
          ) : (
            filteredHits.map((h) => {
              const style = CATEGORY_STYLES[h.category] || CATEGORY_STYLES.outside;
              const targetName = h.is_outgoing ? h.defender_name : h.attacker_name;
              const targetId = h.is_outgoing ? h.defender_id : h.attacker_id;
              const targetFaction = h.is_outgoing ? h.defender_faction_name : h.attacker_faction_name;
              const mods = [
                h.war_modifier > 1 ? `War ${h.war_modifier}x` : null,
                h.retaliation_modifier > 1 ? `Retal ${h.retaliation_modifier}x` : null,
                h.overseas_modifier > 1 ? `OS ${h.overseas_modifier}x` : null,
                h.chain_bonus_modifier > 1 ? `CB ${h.chain_bonus_modifier}x` : null,
              ].filter(Boolean).join(' • ') || '1.0x';

              return (
                <div
                  key={h.attack_id}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.07] bg-white/70 dark:bg-[#090d16]/75 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${style.badge}`}>
                          {style.label}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                          {h.result}
                        </span>
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                        {targetName}
                        {targetId ? (
                          <span className="ml-1 text-[10px] font-mono text-slate-400 dark:text-zinc-500">[{targetId}]</span>
                        ) : null}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 truncate">
                        {targetFaction || 'No Faction'}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-sm tabular-nums">
                        {h.is_outgoing ? (
                          <span className={h.respect_gain > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-zinc-500'}>
                            +{h.respect_gain.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">-{h.respect_loss.toFixed(2)}</span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">Respect</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px] font-mono text-slate-500 dark:text-zinc-400">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span>FF <strong className="text-slate-700 dark:text-zinc-200">{h.fair_fight.toFixed(2)}x</strong></span>
                      <span>Chain <strong className="text-slate-700 dark:text-zinc-200">{h.chain > 0 ? `#${h.chain}` : '—'}</strong></span>
                      <span>{mods}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span>{formatTornTimestamp(h.timestamp_ended).tct}</span>
                      {h.attack_code && (
                        <a
                          href={`https://www.torn.com/loader.php?sid=attackLog&ID=${h.attack_code}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-white/[0.08]"
                        >
                          Log <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )
        ) : filteredTargets.length === 0 ? (
          <div className="py-10 text-center font-mono text-xs text-slate-400 dark:text-zinc-500 rounded-2xl border border-slate-200 dark:border-white/[0.06] bg-white/60 dark:bg-[#090d16]/60">
            No targets match the current filter.
          </div>
        ) : (
          filteredTargets.map((t) => {
            const style = CATEGORY_STYLES[t.scope] || CATEGORY_STYLES.outside;
            return (
              <div
                key={t.key}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.07] bg-white/70 dark:bg-[#090d16]/75 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className={`inline-block text-[10px] font-mono px-2 py-0.5 rounded-full border mb-1 ${style.badge}`}>
                      {style.label}
                    </span>
                    <div className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                      {t.defender_name}
                      <span className="ml-1 text-[10px] font-mono text-slate-400 dark:text-zinc-500">[{t.defender_id}]</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 truncate">
                      {t.defender_faction_name || 'No Faction'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                      +{t.respect.toFixed(2)}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">Respect</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px] font-mono text-slate-500 dark:text-zinc-400">
                  <div className="flex items-center gap-3">
                    <span>Wins <strong className="text-slate-700 dark:text-zinc-200">{t.wins}</strong></span>
                    <span>Lost <strong className="text-slate-700 dark:text-zinc-200">{t.attempts || 0}</strong></span>
                    <span>Avg FF <strong className="text-slate-700 dark:text-zinc-200">{t.avg_ff.toFixed(2)}x</strong></span>
                  </div>
                  <span>{formatTornTimestamp(t.last_hit).tct}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Data Table */}
      <div className={`relative mt-4 hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.06] bg-white/60 dark:bg-[#090d16]/60 transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {viewMode === 'hits' ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.06] text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500 bg-slate-50/70 dark:bg-white/[0.02]">
                <th className="py-3 px-4 font-semibold">Time (TCT)</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Player &amp; Faction</th>
                <th className="py-3 px-4 font-semibold">Result</th>
                <th className="py-3 px-4 font-semibold text-right">Chain</th>
                <th className="py-3 px-4 font-semibold text-right">Fair Fight</th>
                <th className="py-3 px-4 font-semibold text-right">Modifiers</th>
                <th className="py-3 px-4 font-semibold text-right">Respect</th>
                <th className="py-3 px-4 font-semibold text-center">Log</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.04] text-xs">
              {filteredHits.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center font-mono text-slate-400 dark:text-zinc-500">
                    No attack hits recorded during this war window.
                  </td>
                </tr>
              ) : (
                filteredHits.map((h) => {
                  const style = CATEGORY_STYLES[h.category] || CATEGORY_STYLES.outside;
                  const targetName = h.is_outgoing ? h.defender_name : h.attacker_name;
                  const targetId = h.is_outgoing ? h.defender_id : h.attacker_id;
                  const targetFaction = h.is_outgoing ? h.defender_faction_name : h.attacker_faction_name;

                  return (
                    <tr key={h.attack_id} className="hover:bg-slate-50/90 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap" title={formatTornTimestamp(h.timestamp_ended).local}>
                        {formatTornTimestamp(h.timestamp_ended).tct}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${style.badge}`}>
                          {style.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-zinc-100">
                          {targetName}
                          {targetId ? (
                            <span className="ml-1.5 text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                              [{targetId}]
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                          {targetFaction || 'No Faction'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700 dark:text-zinc-300">
                        {h.result}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-zinc-300">
                        {h.chain > 0 ? `#${h.chain}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                        {h.fair_fight.toFixed(2)}x
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[10px] text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                        {[
                          h.war_modifier > 1 ? `War ${h.war_modifier}x` : null,
                          h.retaliation_modifier > 1 ? `Retal ${h.retaliation_modifier}x` : null,
                          h.overseas_modifier > 1 ? `OS ${h.overseas_modifier}x` : null,
                          h.chain_bonus_modifier > 1 ? `CB ${h.chain_bonus_modifier}x` : null,
                        ].filter(Boolean).join(' • ') || '1.0x'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                        {h.is_outgoing ? (
                          <span className={h.respect_gain > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-zinc-500'}>
                            +{h.respect_gain.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">
                            -{h.respect_loss.toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {h.attack_code ? (
                          <a
                            href={`https://www.torn.com/loader.php?sid=attackLog&ID=${h.attack_code}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                            title="View Torn attack log"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.06] text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500 bg-slate-50/70 dark:bg-white/[0.02]">
                <th className="py-3 px-4 font-semibold">Scope</th>
                <th className="py-3 px-4 font-semibold">Target &amp; Faction</th>
                <th className="py-3 px-4 font-semibold text-right">Wins</th>
                <th className="py-3 px-4 font-semibold text-right">Lost/Assist</th>
                <th className="py-3 px-4 font-semibold text-right">Avg Fair Fight</th>
                <th className="py-3 px-4 font-semibold text-right">Total Respect</th>
                <th className="py-3 px-4 font-semibold text-right">Last Hit (TCT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.04] text-xs">
              {filteredTargets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center font-mono text-slate-400 dark:text-zinc-500">
                    No targets match the current filter.
                  </td>
                </tr>
              ) : (
                filteredTargets.map((t) => {
                  const style = CATEGORY_STYLES[t.scope] || CATEGORY_STYLES.outside;
                  return (
                    <tr key={t.key} className="hover:bg-slate-50/90 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${style.badge}`}>
                          {style.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-zinc-100">
                          {t.defender_name}
                          <span className="ml-1.5 text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                            [{t.defender_id}]
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                          {t.defender_faction_name || 'No Faction'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800 dark:text-zinc-200 tabular-nums">
                        {t.wins}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                        {t.attempts || 0}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-zinc-300 tabular-nums">
                        {t.avg_ff.toFixed(2)}x
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        +{t.respect.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-400 dark:text-zinc-500 whitespace-nowrap" title={formatTornTimestamp(t.last_hit).local}>
                        {formatTornTimestamp(t.last_hit).tct}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div className="relative mt-4">
        <PaginationBar
          page={pagination.page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.total_pages}
          loading={loading}
          itemLabel={viewMode === 'targets' ? 'targets' : 'hits'}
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
