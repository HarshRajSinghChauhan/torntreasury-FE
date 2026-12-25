'use client';

import React, { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useDebouncedValue, usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatCurrency, formatTornTimestamp } from '../lib/utils';
import {
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownLeft,
  Users,
  ListOrdered,
  Search,
  ExternalLink,
  MessageSquare,
  MessageSquarePlus,
  Check,
  X,
  EyeOff,
  Send,
  User,
  TrendingUp,
  TrendingDown,
  Filter,
} from 'lucide-react';

function CommentEditor({ logId, initialComment, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initialComment || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const startEdit = () => {
    setDraft(initialComment || '');
    setError(null);
    setEditing(true);
  };

  const cancelEdit = () => {
    setDraft(initialComment || '');
    setError(null);
    setEditing(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(logId, draft);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save comment');
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  };

  if (editing) {
    return (
      <div className="space-y-1.5 min-w-[200px]">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={500}
            autoFocus
            disabled={saving}
            placeholder="Add note (e.g. Paid for trains, Loan)..."
            className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-[#070a12] border border-cyan-400/70 dark:border-cyan-500/40 rounded-lg text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            title="Save comment"
            className="p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white disabled:opacity-50 transition-colors shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={cancelEdit}
            disabled={saving}
            title="Cancel"
            className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-slate-700 dark:text-zinc-300 disabled:opacity-50 transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        {error && (
          <div className="text-[10px] text-rose-600 dark:text-rose-400 font-mono">{error}</div>
        )}
      </div>
    );
  }

  if (initialComment) {
    return (
      <button
        type="button"
        onClick={startEdit}
        title="Click to edit comment"
        className="group inline-flex items-start gap-1.5 text-left px-2.5 py-1.5 rounded-lg bg-cyan-50/80 hover:bg-cyan-100/80 dark:bg-cyan-500/10 dark:hover:bg-cyan-500/15 border border-cyan-200/80 dark:border-cyan-500/25 text-slate-800 dark:text-zinc-200 text-[11px] font-mono transition-colors max-w-full"
      >
        <MessageSquare className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
        <span className="break-words">{initialComment}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={startEdit}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-dashed border-slate-300 dark:border-white/[0.12] text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 text-[11px] font-mono transition-colors"
    >
      <MessageSquarePlus className="w-3 h-3 shrink-0" />
      <span>Add comment</span>
    </button>
  );
}

const DEFAULT_TRANSFERS_PARAMS = {
  page: 1,
  limit: 10,
  view: 'transfers',
  filter: 'all',
  playerKey: '',
  search: '',
};

export function PlayerTransfersTracker({ data: initialData, onUpdateComment, lastSynced = null }) {
  const [viewMode, setViewMode] = useState('transfers'); // 'transfers' | 'players'
  const [directionFilter, setDirectionFilter] = useState('all'); // 'all' | 'sent' | 'received' | 'anonymous' | 'commented'
  const [selectedPlayerKey, setSelectedPlayerKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 250);
  const queryParams = useMemo(
    () => ({
      page,
      limit,
      view: viewMode,
      filter: directionFilter,
      playerKey: selectedPlayerKey || '',
      search: debouncedSearch,
    }),
    [page, limit, viewMode, directionFilter, selectedPlayerKey, debouncedSearch]
  );

  const { data, setData, loading } = usePaginatedQuery({
    initialData,
    fetcher: api.getTransfers,
    params: queryParams,
    defaultParams: DEFAULT_TRANSFERS_PARAMS,
    refreshKey: lastSynced,
  });

  const summary = data?.summary || {};
  const counts = data?.counts || {};
  const activeItems = data?.items || (viewMode === 'players' ? data?.by_player : data?.transfers) || [];
  const filteredTransfers = viewMode === 'transfers' ? activeItems : [];
  const filteredPlayers = viewMode === 'players' ? activeItems : [];
  const pagination = data?.pagination || { page: 1, limit, total: activeItems.length, total_pages: 1 };
  const selectedPlayerObj = data?.selected_player || null;
  const filteredTotals = data?.filtered_totals || { sent: 0, received: 0 };
  const q = debouncedSearch;
  const totalTransfersCount = counts.transfers ?? summary.total_count ?? 0;
  const totalPlayersCount = counts.players ?? summary.unique_players ?? 0;

  const handleSaveComment = async (logId, comment) => {
    const saved = await onUpdateComment(logId, comment);
    if (saved) {
      setData((prev) => {
        if (!prev) return prev;
        const patchRow = (t) =>
          t.log_id === logId
            ? { ...t, comment: saved.comment || '', comment_updated_at: saved.updated_at || null }
            : t;
        const list = prev.items || prev.transfers || [];
        const prevRow = list.find((t) => t.log_id === logId);
        const delta = (saved.comment ? 1 : 0) - (prevRow?.comment ? 1 : 0);
        return {
          ...prev,
          summary: {
            ...(prev.summary || {}),
            commented_count: Math.max(0, (prev.summary?.commented_count || 0) + delta),
          },
          ...(prev.items ? { items: prev.items.map(patchRow) } : {}),
          ...(prev.transfers ? { transfers: prev.transfers.map(patchRow) } : {}),
        };
      });
    }
    return saved;
  };

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse border-cyan-200/70 dark:border-cyan-500/20">
        <div className="h-6 w-56 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
          ))}
        </div>
        <div className="h-44 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
      </div>
    );
  }

  const netPositive = (summary.net_flow || 0) >= 0;

  const inspectPlayer = (playerKey) => {
    setSelectedPlayerKey(playerKey);
    setViewMode('transfers');
    setPage(1);
  };

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-cyan-200/80 dark:border-cyan-500/20">
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-16 -left-16 w-72 h-72 bg-cyan-500/[0.08] dark:bg-cyan-500/[0.10] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 right-1/4 w-72 h-72 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.05] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shrink-0 shadow-[0_0_16px_rgba(6,182,212,0.16)]">
            <ArrowLeftRight className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Player-to-Player Cash Transfers
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Direct non-trade money sent & received between players (Logs 4800 / 4810) with custom comments
            </p>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono self-start sm:self-auto">
          <button
            type="button"
            onClick={() => { setViewMode('transfers'); setPage(1); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              viewMode === 'transfers'
                ? 'bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold border border-cyan-200 dark:border-cyan-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            All Transfers ({totalTransfersCount})
          </button>
          <button
            type="button"
            onClick={() => { setViewMode('players'); setPage(1); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              viewMode === 'players'
                ? 'bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold border border-cyan-200 dark:border-cyan-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            By Player ({totalPlayersCount})
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-5">
        {/* Total Sent */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50/90 to-white dark:from-amber-500/[0.12] dark:via-amber-500/[0.04] dark:to-[#0d111d]/80 border border-amber-200/90 dark:border-amber-500/25">
          <div className="flex items-center justify-between text-xs font-mono text-amber-700 dark:text-amber-400 mb-2">
            <span className="flex items-center gap-1.5 font-medium">
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" /> Sent to Players
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/25 font-semibold">
              {summary.sent_count || 0} Sent
            </span>
          </div>
          <div className="text-xl sm:text-2xl lg:text-[28px] font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums leading-tight truncate">
            -{formatCurrency(summary.total_sent || 0)}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 shrink-0"></span>
            <span>Direct outgoing cash</span>
          </div>
        </div>

        {/* Total Received */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/90 to-white dark:from-emerald-500/[0.12] dark:via-emerald-500/[0.04] dark:to-[#0d111d]/80 border border-emerald-200/90 dark:border-emerald-500/25">
          <div className="flex items-center justify-between text-xs font-mono text-emerald-700 dark:text-emerald-400 mb-2">
            <span className="flex items-center gap-1.5 font-medium">
              <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" /> Received from Players
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100/80 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/25 font-semibold">
              {summary.received_count || 0} Received
            </span>
          </div>
          <div className="text-xl sm:text-2xl lg:text-[28px] font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums leading-tight truncate">
            +{formatCurrency(summary.total_received || 0)}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0"></span>
            <span>Direct incoming cash</span>
          </div>
        </div>

        {/* Net Balance */}
        <div
          className={`p-4 sm:p-5 rounded-2xl bg-gradient-to-br border ${
            netPositive
              ? 'from-cyan-50/90 to-white dark:from-cyan-500/[0.12] dark:via-cyan-500/[0.04] dark:to-[#0d111d]/80 border-cyan-200/90 dark:border-cyan-500/25'
              : 'from-rose-50/90 to-white dark:from-rose-500/[0.12] dark:via-rose-500/[0.04] dark:to-[#0d111d]/80 border-rose-200/90 dark:border-rose-500/25'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono mb-2">
            <span className={`flex items-center gap-1.5 font-medium ${netPositive ? 'text-cyan-700 dark:text-cyan-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {netPositive ? <TrendingUp className="w-3.5 h-3.5 shrink-0" /> : <TrendingDown className="w-3.5 h-3.5 shrink-0" />}
              Net Transfer Flow
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/80 dark:bg-white/[0.07] border border-slate-200 dark:border-white/[0.12] text-slate-700 dark:text-zinc-300 font-semibold">
              {summary.unique_players || 0} Players
            </span>
          </div>
          <div className={`text-xl sm:text-2xl lg:text-[28px] font-mono font-bold tabular-nums leading-tight truncate ${netPositive ? 'text-cyan-700 dark:text-cyan-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {netPositive ? '+' : ''}{formatCurrency(summary.net_flow || 0)}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${netPositive ? 'bg-cyan-500 dark:bg-cyan-400' : 'bg-rose-500 dark:bg-rose-400'}`}></span>
            <span>{summary.commented_count || 0} commented · {summary.anonymous_count || 0} anon</span>
          </div>
        </div>
      </div>

      {/* Filter Bar & Search */}
      <div className="relative mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: `All (${summary.total_count || 0})` },
            { id: 'sent', label: `Sent (${summary.sent_count || 0})` },
            { id: 'received', label: `Received (${summary.received_count || 0})` },
            { id: 'anonymous', label: `Anonymous (${summary.anonymous_count || 0})` },
            { id: 'commented', label: `Commented (${summary.commented_count || 0})` },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => { setDirectionFilter(pill.id); setPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all whitespace-nowrap border ${
                directionFilter === pill.id
                  ? 'bg-slate-900 text-white dark:bg-white/[0.12] dark:text-white border-slate-900 dark:border-white/[0.15] font-semibold shadow-sm'
                  : 'bg-slate-100/80 dark:bg-white/[0.03] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/[0.07] hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              {pill.label}
            </button>
          ))}

          {selectedPlayerKey && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30 text-xs font-mono font-semibold">
              <Filter className="w-3 h-3" />
              <span>{selectedPlayerObj?.player_name || `Player [${selectedPlayerKey}]`}</span>
              <button
                type="button"
                onClick={() => { setSelectedPlayerKey(null); setPage(1); }}
                className="ml-0.5 hover:text-slate-900 dark:hover:text-white"
                title="Clear player filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search player, ID, Torn note, comment..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="pl-8 pr-3 py-2 sm:py-1.5 bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-white/[0.08] rounded-xl text-base sm:text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-cyan-500/50 w-full"
          />
        </div>
      </div>

      {/* Active Filter Summary Strip for All Transfers */}
      {viewMode === 'transfers' && (selectedPlayerKey || directionFilter !== 'all' || q) && (
        <div className="relative mt-3 px-3.5 py-2 rounded-xl bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <span className="text-slate-600 dark:text-zinc-400">
            Matching <strong className="text-slate-900 dark:text-white">{pagination.total}</strong> transfer{pagination.total === 1 ? '' : 's'}
          </span>
          <div className="flex items-center gap-3">
            <span className="text-amber-700 dark:text-amber-400">Sent: -{formatCurrency(filteredTotals.sent)}</span>
            <span className="text-emerald-600 dark:text-emerald-400">Received: +{formatCurrency(filteredTotals.received)}</span>
          </div>
        </div>
      )}

      {/* VIEW 1: ALL TRANSFERS */}
      {viewMode === 'transfers' && (
        <>
          {/* Mobile Cards */}
          <div className={`relative mt-4 space-y-2.5 md:hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
            {filteredTransfers.length === 0 ? (
              <div className="text-center py-8 text-slate-400 dark:text-zinc-500 font-mono text-xs rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/60 dark:bg-[#0c101b]/70">
                No direct player-to-player transfers found matching your filters.
              </div>
            ) : (
              filteredTransfers.map((tx) => {
                const { tct, local } = formatTornTimestamp(tx.timestamp);
                const isSent = tx.direction === 'sent';
                const profileUrl = tx.player_id
                  ? `https://www.torn.com/profiles.php?XID=${tx.player_id}`
                  : null;
                const pKey = tx.player_id ? String(tx.player_id) : 'anonymous';

                return (
                  <div
                    key={tx.log_id}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#0c101b]/80 font-mono text-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          {isSent ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/25 text-[10px] font-bold">
                              <ArrowUpRight className="w-3 h-3" /> SENT
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25 text-[10px] font-bold">
                              <ArrowDownLeft className="w-3 h-3" /> RECEIVED
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] border ${
                              tx.is_anonymous
                                ? 'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-500/25'
                                : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-white/[0.08]'
                            }`}
                          >
                            {tx.is_anonymous ? <EyeOff className="w-2.5 h-2.5" /> : <Send className="w-2.5 h-2.5" />}
                            {tx.send_method_label}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
                          <User className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 shrink-0" />
                          <button
                            type="button"
                            onClick={() => { setSelectedPlayerKey(pKey); setPage(1); }}
                            className="truncate hover:text-cyan-600 dark:hover:text-cyan-400 text-left"
                          >
                            {tx.player_name}
                          </button>
                          {tx.player_id && !tx.player_name.includes(`[${tx.player_id}]`) && (
                            <span className="text-[10px] text-slate-500 dark:text-zinc-500 shrink-0">[{tx.player_id}]</span>
                          )}
                        </div>
                      </div>

                      <div className="font-bold tabular-nums text-sm shrink-0">
                        <span className={isSent ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          {isSent ? '-' : '+'}{formatCurrency(tx.amount)}
                        </span>
                      </div>
                    </div>

                    {tx.torn_message && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.06] text-[11px] text-slate-700 dark:text-zinc-300">
                        <span className="text-slate-400 dark:text-zinc-500">Torn note: </span>
                        &ldquo;{tx.torn_message}&rdquo;
                      </div>
                    )}

                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
                        Your Comment
                      </div>
                      <CommentEditor
                        logId={tx.log_id}
                        initialComment={tx.comment}
                        onSave={handleSaveComment}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px]">
                      <div className="text-slate-500 dark:text-zinc-400 min-w-0">
                        <div className="truncate">{tct}</div>
                        <div className="text-[10px] text-slate-400 dark:text-zinc-500 truncate">{local}</div>
                      </div>
                      {profileUrl && (
                        <a
                          href={profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-300 text-[11px] shrink-0"
                        >
                          <span>Profile</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <div className={`relative mt-4 hidden md:block overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/70 dark:bg-[#090d16]/70 transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.07] bg-slate-50/90 dark:bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  <th className="py-3 px-4">Direction</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">How Sent & Torn Note</th>
                  <th className="py-3 px-4">Your Comment</th>
                  <th className="py-3 px-4 text-right">Time (TCT / Local)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
                {filteredTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400 dark:text-zinc-500">
                      No direct player-to-player transfers found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredTransfers.map((tx) => {
                    const { tct, local } = formatTornTimestamp(tx.timestamp);
                    const isSent = tx.direction === 'sent';
                    const profileUrl = tx.player_id
                      ? `https://www.torn.com/profiles.php?XID=${tx.player_id}`
                      : null;
                    const pKey = tx.player_id ? String(tx.player_id) : 'anonymous';

                    return (
                      <tr
                        key={tx.log_id}
                        className="hover:bg-slate-50/90 dark:hover:bg-white/[0.02] transition-colors align-top"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          {isSent ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/25 text-[10px] font-bold">
                              <ArrowUpRight className="w-3 h-3" /> SENT
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25 text-[10px] font-bold">
                              <ArrowDownLeft className="w-3 h-3" /> RECEIVED
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => { setSelectedPlayerKey(pKey); setPage(1); }}
                              title="Filter transfers for this player"
                              className="font-semibold text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors text-left"
                            >
                              {tx.player_name}
                            </button>
                            {tx.player_id && !tx.player_name.includes(`[${tx.player_id}]`) && (
                              <span className="text-[10px] text-slate-500 dark:text-zinc-500">[{tx.player_id}]</span>
                            )}
                            {profileUrl && (
                              <a
                                href={profileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open Torn profile"
                                className="text-slate-400 hover:text-cyan-600 dark:text-zinc-500 dark:hover:text-cyan-400 transition-colors"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap">
                          <span className={isSent ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                            {isSent ? '-' : '+'}{formatCurrency(tx.amount)}
                          </span>
                        </td>

                        <td className="py-3 px-4 max-w-[240px]">
                          <div className="flex flex-col gap-1">
                            <span
                              className={`inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-md text-[10px] border ${
                                tx.is_anonymous
                                  ? 'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-500/25'
                                  : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-white/[0.08]'
                              }`}
                            >
                              {tx.is_anonymous ? <EyeOff className="w-2.5 h-2.5" /> : <Send className="w-2.5 h-2.5" />}
                              {tx.send_method_label}
                            </span>
                            {tx.torn_message ? (
                              <span className="text-[11px] text-slate-600 dark:text-zinc-300 break-words">
                                &ldquo;{tx.torn_message}&rdquo;
                              </span>
                            ) : (
                              <span className="text-[10.5px] text-slate-400 dark:text-zinc-500 italic">
                                No in-game message
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 min-w-[220px] max-w-[280px]">
                          <CommentEditor
                            logId={tx.log_id}
                            initialComment={tx.comment}
                            onSave={handleSaveComment}
                          />
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap text-[11px]">
                          <div className="text-slate-700 dark:text-zinc-300 font-medium">{tct}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500">{local}</div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* VIEW 2: BY PLAYER */}
      {viewMode === 'players' && (
        <>
          {/* Mobile Player Cards */}
          <div className={`relative mt-4 space-y-2.5 md:hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
            {filteredPlayers.length === 0 ? (
              <div className="text-center py-8 text-slate-400 dark:text-zinc-500 font-mono text-xs rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/60 dark:bg-[#0c101b]/70">
                No players match your current filters.
              </div>
            ) : (
              filteredPlayers.map((p) => {
                const { tct } = formatTornTimestamp(p.last_timestamp);
                const netPos = p.net_amount >= 0;
                const profileUrl = p.player_id
                  ? `https://www.torn.com/profiles.php?XID=${p.player_id}`
                  : null;

                return (
                  <div
                    key={p.player_key}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#0c101b]/80 font-mono text-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                          <User className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                          <span className="truncate">{p.player_name}</span>
                          {p.player_id && !p.player_name.includes(`[${p.player_id}]`) && (
                            <span className="text-[10px] text-slate-500 dark:text-zinc-500">[{p.player_id}]</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          {(p.methods_used || []).map((m) => (
                            <span
                              key={m}
                              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-[10px] text-slate-600 dark:text-zinc-300"
                            >
                              {m === 'anonymous' ? 'Anonymous' : 'Direct Cash'}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className={`font-bold tabular-nums text-sm shrink-0 ${netPos ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                        {netPos ? '+' : ''}{formatCurrency(p.net_amount)}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[11px]">
                      <div>
                        <span className="text-slate-400 dark:text-zinc-500 block">You Sent ({p.sent_count})</span>
                        <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                          {formatCurrency(p.sent_amount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 dark:text-zinc-500 block">They Sent ({p.received_count})</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatCurrency(p.received_amount)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px]">
                      <span className="text-slate-500 dark:text-zinc-400 truncate">Last: {tct}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        {profileUrl && (
                          <a
                            href={profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-300"
                          >
                            <span>Profile</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => inspectPlayer(p.player_key)}
                          className="px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30 font-semibold"
                        >
                          View Logs
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Player Summary Table */}
          <div className={`relative mt-4 hidden md:block overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/70 dark:bg-[#090d16]/70 transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.07] bg-slate-50/90 dark:bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4 text-right">You Sent</th>
                  <th className="py-3 px-4 text-right">They Sent</th>
                  <th className="py-3 px-4 text-right">Net Flow</th>
                  <th className="py-3 px-4">How Sent</th>
                  <th className="py-3 px-4 text-right">Last Transfer</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
                {filteredPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 dark:text-zinc-500">
                      No players match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredPlayers.map((p) => {
                    const { tct } = formatTornTimestamp(p.last_timestamp);
                    const netPos = p.net_amount >= 0;
                    const profileUrl = p.player_id
                      ? `https://www.torn.com/profiles.php?XID=${p.player_id}`
                      : null;

                    return (
                      <tr
                        key={p.player_key}
                        className="hover:bg-slate-50/90 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white">{p.player_name}</span>
                            {p.player_id && !p.player_name.includes(`[${p.player_id}]`) && (
                              <span className="text-[10px] text-slate-500 dark:text-zinc-500">[{p.player_id}]</span>
                            )}
                            {profileUrl && (
                              <a
                                href={profileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open Torn profile"
                                className="text-slate-400 hover:text-cyan-600 dark:text-zinc-500 dark:hover:text-cyan-400"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right tabular-nums">
                          <span className="font-bold text-amber-700 dark:text-amber-400">
                            {formatCurrency(p.sent_amount)}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-zinc-500 ml-1.5">
                            ({p.sent_count})
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right tabular-nums">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(p.received_amount)}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-zinc-500 ml-1.5">
                            ({p.received_count})
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right font-bold tabular-nums">
                          <span className={netPos ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                            {netPos ? '+' : ''}{formatCurrency(p.net_amount)}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1 flex-wrap">
                            {(p.methods_used || []).map((m) => (
                              <span
                                key={m}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] border ${
                                  m === 'anonymous'
                                    ? 'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-500/25'
                                    : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-white/[0.08]'
                                }`}
                              >
                                {m === 'anonymous' ? 'Anonymous' : 'Direct Cash'}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap text-[11px] text-slate-500 dark:text-zinc-400">
                          {tct}
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => inspectPlayer(p.player_key)}
                            className="px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30 text-[11px] font-semibold transition-colors"
                          >
                            View Logs ({p.sent_count + p.received_count})
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Pagination */}
      <div className="relative mt-4">
        <PaginationBar
          page={pagination.page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.total_pages}
          loading={loading}
          itemLabel={viewMode === 'players' ? 'players' : 'transfers'}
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
