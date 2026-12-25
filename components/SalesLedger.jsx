'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useDebouncedValue, usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatCurrency, formatCompactCurrency, formatTornTimestamp } from '../lib/utils';
import {
  Handshake,
  Store,
  ShoppingBag,
  TrendingUp,
  DollarSign,
  Users,
  Box,
  Search,
  ExternalLink,
  X,
  Clock,
  Receipt,
  Sparkles,
} from 'lucide-react';

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x},${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx},${p0.y.toFixed(1)} ${cx},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  }
  return d;
}

function SalesTrendLineChart({
  title,
  subtitle,
  series30d = [],
  series7d = [],
  accent = 'emerald',
}) {
  const [range, setRange] = useState('30d'); // '30d' | '7d'
  const [metric, setMetric] = useState('profit'); // 'profit' | 'revenue'
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const days = range === '7d' ? series7d : series30d;
  const activeIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < days.length
      ? hoveredIdx
      : days.length - 1;
  const activeDay = days[activeIdx] || null;

  const getValue = (d) => (metric === 'revenue' ? d.revenue : d.profit);
  const maxVal = Math.max(1, ...days.map((d) => Math.max(0, getValue(d))));
  const totalPeriodVal = days.reduce((s, d) => s + getValue(d), 0);

  const svgW = 760;
  const svgH = 230;
  const padL = 54;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const stepX = days.length > 1 ? plotW / (days.length - 1) : plotW;

  const points = days.map((d, idx) => {
    const val = Math.max(0, getValue(d));
    const x = days.length > 1 ? padL + stepX * idx : padL + plotW / 2;
    const y = padT + plotH - (val / maxVal) * plotH;
    return { x, y, val, day: d };
  });

  const linePath = buildSmoothPath(points);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
      : '';

  const strokeColor =
    metric === 'revenue'
      ? '#38bdf8'
      : accent === 'cyan'
        ? '#22d3ee'
        : '#10b981';

  const gradId = `salesTrendGrad_${accent}_${metric}_${range}`;

  // Show fewer x-axis labels for 30d so they stay readable
  const shouldShowXLabel = (idx) => {
    if (days.length <= 8) return true;
    return idx === 0 || idx === days.length - 1 || idx % 5 === 0;
  };

  return (
    <div className="rounded-2xl bg-slate-50/90 dark:bg-[#0b101b]/90 border border-slate-200/80 dark:border-white/[0.08] p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              {title}
            </h3>
          </div>
          <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
            {subtitle} &bull; {range === '30d' ? 'Last 30 Days' : 'Last 7 Days'}:{' '}
            <span className="font-semibold text-slate-800 dark:text-zinc-200">
              {formatCurrency(totalPeriodVal)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* 30 Days / Weekly Toggle */}
          <div className="flex items-center gap-0.5 bg-slate-200/70 dark:bg-[#070a12] border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg text-[11px] font-mono">
            <button
              type="button"
              onClick={() => {
                setRange('30d');
                setHoveredIdx(null);
              }}
              className={`px-2.5 py-1 rounded-md transition-all ${
                range === '30d'
                  ? 'bg-white dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold shadow-sm border border-emerald-200 dark:border-emerald-500/30'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              30 Days
            </button>
            <button
              type="button"
              onClick={() => {
                setRange('7d');
                setHoveredIdx(null);
              }}
              className={`px-2.5 py-1 rounded-md transition-all ${
                range === '7d'
                  ? 'bg-white dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold shadow-sm border border-emerald-200 dark:border-emerald-500/30'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Weekly (7D)
            </button>
          </div>

          {/* Profit / Revenue Toggle */}
          <div className="flex items-center gap-0.5 bg-slate-200/70 dark:bg-[#070a12] border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setMetric('profit')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                metric === 'profit'
                  ? 'bg-white dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-semibold shadow-sm border border-cyan-200 dark:border-cyan-500/30'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Money Made
            </button>
            <button
              type="button"
              onClick={() => setMetric('revenue')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                metric === 'revenue'
                  ? 'bg-white dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold shadow-sm border border-sky-200 dark:border-sky-500/30'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Gross Sales
            </button>
          </div>
        </div>
      </div>

      {/* Active Day Readout */}
      {activeDay && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-900 dark:text-white">
              {activeDay.label} ({activeDay.weekday})
            </span>
            <span className="text-slate-400 dark:text-zinc-500">&bull;</span>
            <span className="text-slate-600 dark:text-zinc-400">
              {activeDay.transactions} {activeDay.transactions === 1 ? 'sale' : 'sales'} ({activeDay.qty_sold.toLocaleString()} pcs)
            </span>
          </div>
          <div className="flex items-center gap-4 tabular-nums">
            <span className="text-slate-500 dark:text-zinc-400">
              Rev: <strong className="text-slate-800 dark:text-zinc-200">{formatCurrency(activeDay.revenue)}</strong>
            </span>
            <span className="text-slate-500 dark:text-zinc-400">
              COGS: <strong className="text-slate-700 dark:text-zinc-300">{formatCurrency(activeDay.cogs)}</strong>
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              Profit: {activeDay.profit >= 0 ? '+' : ''}{formatCurrency(activeDay.profit)}
            </span>
          </div>
        </div>
      )}

      {/* SVG Line Chart */}
      <div className="mt-3 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-52 sm:h-60 min-w-[460px]"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid + Y Ticks */}
          {yTicks.map((t, i) => {
            const y = padT + plotH - t * plotH;
            const val = maxVal * t;
            return (
              <g key={i}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-white/[0.07]"
                  strokeDasharray={t === 0 ? undefined : '3 4'}
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-zinc-500 text-[10px] font-mono"
                >
                  {formatCompactCurrency(val)}
                </text>
              </g>
            );
          })}

          {/* Area + Line */}
          {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Hover Vertical Line */}
          {points[activeIdx] && (
            <line
              x1={points[activeIdx].x}
              y1={padT}
              x2={points[activeIdx].x}
              y2={padT + plotH}
              stroke={strokeColor}
              strokeOpacity="0.35"
              strokeDasharray="3 3"
            />
          )}

          {/* Data Points & Hit Targets */}
          {points.map((pt, idx) => {
            const isActive = idx === activeIdx;
            const hitW = days.length > 1 ? plotW / days.length : plotW;
            return (
              <g key={pt.day.date}>
                {shouldShowXLabel(idx) && (
                  <text
                    x={pt.x}
                    y={svgH - 10}
                    textAnchor="middle"
                    className={`text-[10px] font-mono ${
                      isActive
                        ? 'fill-slate-900 dark:fill-white font-semibold'
                        : 'fill-slate-400 dark:fill-zinc-500'
                    }`}
                  >
                    {pt.day.label}
                  </text>
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5 : range === '7d' ? 3.5 : 2.3}
                  fill={strokeColor}
                  stroke="#090d16"
                  strokeWidth={isActive ? 2 : 1}
                />

                <rect
                  x={pt.x - hitW / 2}
                  y={padT}
                  width={Math.max(10, hitW)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function PlayerTradesModal({ player, onClose }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [tradesData, setTradesData] = useState(null);
  const [loadingTrades, setLoadingTrades] = useState(false);

  useEffect(() => {
    setPage(1);
    setTradesData(null);
  }, [player?.player_key]);

  useEffect(() => {
    if (!player?.player_key) return;
    let active = true;
    setLoadingTrades(true);
    api.getSalesLedgerPlayerTrades(player.player_key, { page, limit })
      .then((res) => {
        if (active) setTradesData(res);
      })
      .catch(() => {
        if (active) setTradesData({ trades: [], pagination: { page: 1, limit, total: 0, total_pages: 1 } });
      })
      .finally(() => {
        if (active) setLoadingTrades(false);
      });
    return () => {
      active = false;
    };
  }, [player?.player_key, page, limit]);

  useEffect(() => {
    if (!player) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, onClose]);

  if (!player) return null;

  const pageTrades = tradesData?.trades || [];
  const pagination = tradesData?.pagination || {
    page,
    limit,
    total: player.trade_count || 0,
    total_pages: Math.max(1, Math.ceil((player.trade_count || 0) / limit)),
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Trades with ${player.player_name}`}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0d121f] border border-slate-200 dark:border-white/[0.1] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                {player.player_name}
              </h3>
              {player.player_id && (
                <a
                  href={`https://www.torn.com/profiles.php?XID=${player.player_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  [{player.player_id}]
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 mt-1">
              {player.trade_count} {player.trade_count === 1 ? 'trade' : 'trades'} &bull;{' '}
              {player.qty_sold.toLocaleString()} items sold &bull; Total Revenue:{' '}
              <span className="text-slate-800 dark:text-zinc-200 font-semibold">
                {formatCurrency(player.total_revenue)}
              </span>{' '}
              &bull; Money Made:{' '}
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                {player.total_profit >= 0 ? '+' : ''}
                {formatCurrency(player.total_profit)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] text-slate-500 dark:text-zinc-400 transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Trades List */}
        <div className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5 transition-opacity ${loadingTrades ? 'opacity-60' : ''}`}>
          {loadingTrades && !tradesData ? (
            <div className="space-y-2.5 animate-pulse">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-20 rounded-2xl bg-slate-100 dark:bg-white/[0.04]" />
              ))}
            </div>
          ) : pageTrades.length === 0 ? (
            <div className="text-center py-10 text-xs font-mono text-slate-400 dark:text-zinc-500">
              No trade records found for this player.
            </div>
          ) : (
            pageTrades.map((t) => {
              const { tct, local } = formatTornTimestamp(t.timestamp);
              return (
                <div
                  key={`${t.trade_id}_${t.log_id}`}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.06] space-y-2"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-semibold">
                        Trade #{t.trade_id}
                      </span>
                      <span className="text-xs font-mono text-slate-700 dark:text-zinc-300">
                        {tct}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                        ({local})
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-zinc-400">
                        Rev: <strong className="text-slate-900 dark:text-white">{formatCurrency(t.revenue)}</strong>
                      </span>
                      <span className="text-slate-500 dark:text-zinc-400">
                        COGS: <strong className="text-slate-700 dark:text-zinc-300">{formatCurrency(t.cogs)}</strong>
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {t.profit >= 0 ? '+' : ''}
                        {formatCurrency(t.profit)}
                      </span>
                    </div>
                  </div>

                  {/* Items inside this trade */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(t.items || []).map((it, idx) => (
                      <span
                        key={`${it.item_id}_${idx}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#090d16] border border-slate-200 dark:border-white/[0.07] text-[11px] font-mono text-slate-700 dark:text-zinc-300"
                      >
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {it.qty.toLocaleString()}&times;
                        </span>
                        <span>{it.item_name}</span>
                        <span className="text-slate-400 dark:text-zinc-500">
                          ({formatCompactCurrency(it.revenue)})
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#090d16]/80">
          <PaginationBar
            compact
            page={pagination.page}
            limit={limit}
            total={pagination.total}
            totalPages={pagination.total_pages}
            loading={loadingTrades}
            itemLabel="trades"
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}

const DEFAULT_SALES_LEDGER_PARAMS = {
  playersPage: 1,
  playersLimit: 10,
  playerSearch: '',
  itemsPage: 1,
  itemsLimit: 10,
  itemSearch: '',
};

export function SalesLedger({ data: initialData, loading: initialLoading, lastSynced = null }) {
  const [activeTab, setActiveTab] = useState('trade'); // 'trade' | 'market' | 'bazaar'
  const [playerSearch, setPlayerSearch] = useState('');
  const [marketItemSearch, setMarketItemSearch] = useState('');
  const [playersPage, setPlayersPage] = useState(1);
  const [playersLimit, setPlayersLimit] = useState(10);
  const [itemsPage, setItemsPage] = useState(1);
  const [itemsLimit, setItemsLimit] = useState(10);
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  const debouncedPlayerSearch = useDebouncedValue(playerSearch.trim(), 250);
  const debouncedItemSearch = useDebouncedValue(marketItemSearch.trim(), 250);

  const queryParams = useMemo(
    () => ({
      playersPage,
      playersLimit,
      playerSearch: debouncedPlayerSearch,
      itemsPage,
      itemsLimit,
      itemSearch: debouncedItemSearch,
    }),
    [playersPage, playersLimit, debouncedPlayerSearch, itemsPage, itemsLimit, debouncedItemSearch]
  );

  const { data, loading: queryLoading } = usePaginatedQuery({
    initialData,
    fetcher: api.getSalesLedger,
    params: queryParams,
    defaultParams: DEFAULT_SALES_LEDGER_PARAMS,
    refreshKey: lastSynced,
  });

  const loading = Boolean(initialLoading || queryLoading);
  const tradeData = data?.trade || { summary: {}, series_30d: [], series_7d: [], players: [] };
  const marketData = data?.item_market || { summary: {}, series_30d: [], series_7d: [], items: [] };

  const filteredPlayers = tradeData.players || [];
  const playersPagination = tradeData.players_pagination || {
    page: 1,
    limit: playersLimit,
    total: filteredPlayers.length,
    total_pages: 1,
  };

  const filteredMarketItems = marketData.items || [];
  const itemsPagination = marketData.items_pagination || {
    page: 1,
    limit: itemsLimit,
    total: filteredMarketItems.length,
    total_pages: 1,
  };

  if (loading && !data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse border-emerald-200/70 dark:border-emerald-500/20">
        <div className="h-6 w-56 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-44 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-emerald-200/80 dark:border-emerald-500/20">
      <div className="absolute -top-20 -right-16 w-72 h-72 bg-emerald-500/[0.08] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header + 3 Tabs */}
      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.07]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
              Trade &amp; Market Sales Ledger
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Channel-by-channel sales revenue, COGS, and money made across Trades, Item Market, and Bazaar
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('trade')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'trade'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <Handshake className="w-3.5 h-3.5" />
            Trade
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('market')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'market'
                ? 'bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold border border-cyan-200 dark:border-cyan-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Item Market
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bazaar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'bazaar'
                ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Bazaar
          </button>
        </div>
      </div>

      {/* TAB 1: TRADE */}
      {activeTab === 'trade' && (
        <div className="relative mt-5 space-y-5">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/[0.08] border border-emerald-200/80 dark:border-emerald-500/25">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Money Made (Trade)</span>
              </div>
              <div className="text-lg sm:text-xl font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-1.5 tabular-nums">
                {formatCurrency(tradeData.summary.total_profit || 0)}
              </div>
              <span className="text-[10px] font-mono text-emerald-600/80 dark:text-emerald-300/70 block mt-1">
                Net profit after COGS
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                <DollarSign className="w-3.5 h-3.5" />
                <span>Total Trade Revenue</span>
              </div>
              <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {formatCurrency(tradeData.summary.total_revenue || 0)}
              </div>
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block mt-1">
                Gross cash received
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                <Box className="w-3.5 h-3.5" />
                <span>Trade COGS</span>
              </div>
              <div className="text-lg sm:text-xl font-mono font-bold text-slate-700 dark:text-zinc-200 mt-1.5 tabular-nums">
                {formatCurrency(tradeData.summary.total_cogs || 0)}
              </div>
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block mt-1">
                {(tradeData.summary.total_qty_sold || 0).toLocaleString()} items sold
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                <Users className="w-3.5 h-3.5" />
                <span>Players Traded With</span>
              </div>
              <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {(tradeData.summary.unique_players || 0).toLocaleString()}
              </div>
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block mt-1">
                {(tradeData.summary.total_trades || 0).toLocaleString()} completed trades
              </span>
            </div>
          </div>

          {/* Trade Line Graph */}
          <SalesTrendLineChart
            title="Trade Earnings Trend"
            subtitle="Daily money made & gross cash from completed trades"
            series30d={tradeData.series_30d}
            series7d={tradeData.series_7d}
            accent="emerald"
          />

          {/* Players Traded With Table */}
          <div className="rounded-2xl bg-slate-50/90 dark:bg-[#0b101b]/90 border border-slate-200/80 dark:border-white/[0.08] overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-200/80 dark:border-white/[0.06]">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Players Traded With
                </h3>
                <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                  Click any player row to view every trade with dates
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={playerSearch}
                  onChange={(e) => { setPlayerSearch(e.target.value); setPlayersPage(1); }}
                  placeholder="Search player or ID..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-[#070a12] border border-slate-200 dark:border-white/[0.08] rounded-xl text-base sm:text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            <div className={`overflow-x-auto transition-opacity ${queryLoading ? 'opacity-60' : ''}`}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 bg-slate-100/60 dark:bg-white/[0.02]">
                    <th className="py-2.5 px-4">Player</th>
                    <th className="py-2.5 px-3 text-right">Trades</th>
                    <th className="py-2.5 px-3 text-right">Items Sold</th>
                    <th className="py-2.5 px-3 text-right">Total Revenue</th>
                    <th className="py-2.5 px-3 text-right">Money Made</th>
                    <th className="py-2.5 px-4 text-right">Last Trade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05] text-xs font-mono">
                  {filteredPlayers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-zinc-500">
                        No trade counterparties found.
                      </td>
                    </tr>
                  ) : (
                    filteredPlayers.map((p) => {
                      const { tct } = formatTornTimestamp(p.last_timestamp);
                      return (
                        <tr
                          key={p.player_key}
                          onClick={() => setSelectedPlayer(p)}
                          className="cursor-pointer hover:bg-emerald-50/60 dark:hover:bg-emerald-500/[0.07] transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {p.player_name}
                              </span>
                              {p.player_id && (
                                <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                                  [{p.player_id}]
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-slate-700 dark:text-zinc-300">
                            {p.trade_count}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-slate-600 dark:text-zinc-400">
                            {p.qty_sold.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-slate-800 dark:text-zinc-200">
                            {formatCurrency(p.total_revenue)}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                            {p.total_profit >= 0 ? '+' : ''}
                            {formatCurrency(p.total_profit)}
                          </td>
                          <td className="py-3 px-4 text-right text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                            {tct}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-slate-200/80 dark:border-white/[0.06]">
              <PaginationBar
                compact
                page={playersPagination.page}
                limit={playersLimit}
                total={playersPagination.total}
                totalPages={playersPagination.total_pages}
                loading={queryLoading}
                itemLabel="players"
                onPageChange={setPlayersPage}
                onLimitChange={(nextLimit) => {
                  setPlayersLimit(nextLimit);
                  setPlayersPage(1);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ITEM MARKET */}
      {activeTab === 'market' && (
        <div className="relative mt-5 space-y-5">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-cyan-50/70 dark:bg-cyan-500/[0.08] border border-cyan-200/80 dark:border-cyan-500/25">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-700 dark:text-cyan-300">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Money Made (Market)</span>
              </div>
              <div className="text-lg sm:text-xl font-mono font-bold text-cyan-700 dark:text-cyan-300 mt-1.5 tabular-nums">
                {formatCurrency(marketData.summary.total_profit || 0)}
              </div>
              <span className="text-[10px] font-mono text-cyan-600/80 dark:text-cyan-300/70 block mt-1">
                Net after COGS &amp; fees
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                <DollarSign className="w-3.5 h-3.5" />
                <span>Market Sales Revenue</span>
              </div>
              <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {formatCurrency(marketData.summary.total_revenue || 0)}
              </div>
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block mt-1">
                {(marketData.summary.total_orders || 0).toLocaleString()} orders
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                <Receipt className="w-3.5 h-3.5" />
                <span>Market Fees Paid</span>
              </div>
              <div className="text-lg sm:text-xl font-mono font-bold text-rose-600 dark:text-rose-400 mt-1.5 tabular-nums">
                {formatCurrency(marketData.summary.total_fees || 0)}
              </div>
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block mt-1">
                Deducted from net profit
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                <Box className="w-3.5 h-3.5" />
                <span>Market COGS</span>
              </div>
              <div className="text-lg sm:text-xl font-mono font-bold text-slate-700 dark:text-zinc-200 mt-1.5 tabular-nums">
                {formatCurrency(marketData.summary.total_cogs || 0)}
              </div>
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block mt-1">
                {(marketData.summary.total_qty_sold || 0).toLocaleString()} items sold
              </span>
            </div>
          </div>

          {/* Item Market Line Graph */}
          <SalesTrendLineChart
            title="Item Market Sales & Earnings Trend"
            subtitle="Daily money made & gross sales on Torn Item Market"
            series30d={marketData.series_30d}
            series7d={marketData.series_7d}
            accent="cyan"
          />

          {/* Item Market Breakdown Table */}
          <div className="rounded-2xl bg-slate-50/90 dark:bg-[#0b101b]/90 border border-slate-200/80 dark:border-white/[0.08] overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-200/80 dark:border-white/[0.06]">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Item Market Sales Breakdown
                </h3>
                <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                  Profitability per item sold on the Item Market
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={marketItemSearch}
                  onChange={(e) => { setMarketItemSearch(e.target.value); setItemsPage(1); }}
                  placeholder="Filter items..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-[#070a12] border border-slate-200 dark:border-white/[0.08] rounded-xl text-base sm:text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-cyan-500/50"
                />
              </div>
            </div>

            <div className={`overflow-x-auto transition-opacity ${queryLoading ? 'opacity-60' : ''}`}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-white/[0.06] text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 bg-slate-100/60 dark:bg-white/[0.02]">
                    <th className="py-2.5 px-4">Item</th>
                    <th className="py-2.5 px-3 text-right">Qty Sold</th>
                    <th className="py-2.5 px-3 text-right">Revenue</th>
                    <th className="py-2.5 px-3 text-right">Fees</th>
                    <th className="py-2.5 px-3 text-right">COGS</th>
                    <th className="py-2.5 px-4 text-right">Money Made</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05] text-xs font-mono">
                  {filteredMarketItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-zinc-500">
                        No Item Market sales recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredMarketItems.map((it) => (
                      <tr
                        key={`${it.item_id}_${it.item_name}`}
                        className="hover:bg-slate-100/60 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {it.item_name}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-700 dark:text-zinc-300">
                          {it.qty_sold.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-800 dark:text-zinc-200">
                          {formatCurrency(it.revenue)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-rose-600 dark:text-rose-400">
                          -{formatCurrency(it.fees)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-600 dark:text-zinc-400">
                          {formatCurrency(it.cogs)}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums font-bold text-cyan-600 dark:text-cyan-400">
                          {it.profit >= 0 ? '+' : ''}
                          {formatCurrency(it.profit)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-slate-200/80 dark:border-white/[0.06]">
              <PaginationBar
                compact
                page={itemsPagination.page}
                limit={itemsLimit}
                total={itemsPagination.total}
                totalPages={itemsPagination.total_pages}
                loading={queryLoading}
                itemLabel="items"
                onPageChange={setItemsPage}
                onLimitChange={(nextLimit) => {
                  setItemsLimit(nextLimit);
                  setItemsPage(1);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BAZAAR (COMING SOON) */}
      {activeTab === 'bazaar' && (
        <div className="relative mt-6 py-16 px-6 rounded-2xl bg-slate-50/90 dark:bg-[#0b101b]/90 border border-dashed border-amber-300/80 dark:border-amber-500/30 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-3">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Bazaar Sales Analytics — Coming Soon
          </h3>
          <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 max-w-md mx-auto mt-1.5">
            Dedicated Bazaar revenue, buyer breakdown, and profit trend charts will be added here in an upcoming update.
          </p>
        </div>
      )}

      {/* Player Trades Modal */}
      <PlayerTradesModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
      />
    </div>
  );
}
