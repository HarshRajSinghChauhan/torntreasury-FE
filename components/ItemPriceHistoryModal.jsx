'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, TrendingUp, TrendingDown, Minus, RefreshCw, AlertCircle, LineChart } from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';

const RANGE_OPTIONS = [
  { key: 7, label: '7D' },
  { key: 30, label: '30D' },
  { key: 90, label: '90D' },
];

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;

  let d = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx},${p0.y.toFixed(1)} ${cx},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  }
  return d;
}

function formatShortDate(dateStr) {
  if (!dateStr || dateStr.length < 10) return dateStr || '';
  return dateStr.slice(5); // MM-DD
}

export function ItemPriceHistoryModal({ item, onClose }) {
  const [rangeDays, setRangeDays] = useState(30);
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  useEffect(() => {
    if (!item?.item_id) return;
    let active = true;
    setLoading(true);
    setError('');
    setHoveredIdx(null);

    api.getItemPriceHistory(item.item_id, rangeDays)
      .then((res) => {
        if (active) setPayload(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load price history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [item?.item_id, rangeDays]);

  const history = payload?.history || [];
  const stats = payload?.stats || null;

  const isUp = (stats?.change_abs ?? 0) > 0;
  const isDown = (stats?.change_abs ?? 0) < 0;
  const strokeColor = isDown ? '#f43f5e' : '#10b981';

  const chartData = useMemo(() => {
    const svgW = 680;
    const svgH = 240;
    const padL = 58;
    const padR = 18;
    const padT = 20;
    const padB = 34;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    if (history.length === 0) {
      return { svgW, svgH, padL, padR, padT, padB, plotW, plotH, points: [], linePath: '', areaPath: '', yTicks: [] };
    }

    const values = history.map((h) => h.market_value);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const spread = rawMax - rawMin;
    // Add generous vertical padding so flat/small-move items look readable instead of jittery
    const pad = spread > 0 ? spread * 0.14 : Math.max(1, rawMax * 0.05);
    const yMin = Math.max(0, rawMin - pad);
    const yMax = rawMax + pad;
    const ySpan = Math.max(1, yMax - yMin);

    const stepX = history.length > 1 ? plotW / (history.length - 1) : plotW;
    const points = history.map((h, idx) => {
      const x = history.length > 1 ? padL + stepX * idx : padL + plotW / 2;
      const y = padT + plotH - ((h.market_value - yMin) / ySpan) * plotH;
      return { x, y, ...h };
    });

    const linePath = buildSmoothPath(points);
    const areaPath = points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
      : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      value: Math.round(yMin + ySpan * t),
      y: padT + plotH - t * plotH,
    }));

    return { svgW, svgH, padL, padR, padT, padB, plotW, plotH, points, linePath, areaPath, yTicks };
  }, [history]);

  if (!item) return null;

  const activeIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < chartData.points.length
      ? hoveredIdx
      : chartData.points.length - 1;
  const activePoint = chartData.points[activeIdx] || null;
  const activeVsStartPct = activePoint && stats?.first > 0
    ? ((activePoint.market_value - stats.first) / stats.first) * 100
    : null;

  const shouldShowXLabel = (idx, total) => {
    if (total <= 7) return true;
    const step = Math.ceil(total / 6);
    return idx === 0 || idx === total - 1 || idx % step === 0;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name} MV Price History`}
    >
      <div
        className="bg-white dark:bg-[#0c0e17] border border-slate-200 dark:border-white/[0.1] rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto p-4 sm:p-6 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/30 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0">
              <LineChart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                  {item.name}
                </h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-zinc-400">
                  {item.category}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                Daily Market Value trend{stats?.avg ? ` · Avg ${formatCurrency(stats.avg)}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#090d16] border border-slate-200 dark:border-white/[0.08]">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setRangeDays(opt.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                    rangeDays === opt.key
                      ? 'bg-white dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-slate-200 dark:border-teal-500/35 shadow-sm'
                      : 'text-slate-500 dark:text-zinc-400 border border-transparent hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-white/[0.06]"
              aria-label="Close chart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stat Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 mt-4">
          <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-white/[0.06]">
            <div className="text-[10px] font-mono uppercase text-slate-400 dark:text-zinc-500">Current MV</div>
            <div className="mt-0.5 text-sm font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {formatCurrency(payload?.current_mv ?? item.market_value)}
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-white/[0.06]">
            <div className="text-[10px] font-mono uppercase text-slate-400 dark:text-zinc-500">
              {rangeDays}D Change
            </div>
            {stats?.change_pct !== null && stats?.change_pct !== undefined ? (
              <div
                className={`mt-0.5 text-sm font-mono font-bold tabular-nums flex items-center gap-1 ${
                  isUp
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : isDown
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-600 dark:text-zinc-300'
                }`}
              >
                {isUp ? <TrendingUp className="w-3.5 h-3.5 shrink-0" /> : isDown ? <TrendingDown className="w-3.5 h-3.5 shrink-0" /> : <Minus className="w-3.5 h-3.5 shrink-0" />}
                <span>
                  {stats.change_pct > 0 ? '+' : ''}{stats.change_pct.toFixed(1)}%
                </span>
              </div>
            ) : (
              <div className="mt-0.5 text-sm font-mono text-slate-400 dark:text-zinc-500">—</div>
            )}
            {stats && (
              <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 tabular-nums truncate">
                {stats.change_abs >= 0 ? '+' : ''}{formatCompactCurrency(stats.change_abs)}
              </div>
            )}
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-white/[0.06]">
            <div className="text-[10px] font-mono uppercase text-slate-400 dark:text-zinc-500">High</div>
            <div className="mt-0.5 text-sm font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {stats ? formatCurrency(stats.high) : '—'}
            </div>
            {stats && (
              <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">{stats.high_date}</div>
            )}
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-white/[0.06]">
            <div className="text-[10px] font-mono uppercase text-slate-400 dark:text-zinc-500">Low</div>
            <div className="mt-0.5 text-sm font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {stats ? formatCurrency(stats.low) : '—'}
            </div>
            {stats && (
              <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">{stats.low_date}</div>
            )}
          </div>
        </div>

        {/* Chart Area */}
        <div className="mt-4 p-3 sm:p-4 rounded-2xl bg-slate-50/80 dark:bg-[#090d16]/80 border border-slate-200/80 dark:border-white/[0.07]">
          {loading ? (
            <div className="h-[240px] flex flex-col items-center justify-center gap-2 text-xs font-mono text-slate-400 dark:text-zinc-500">
              <RefreshCw className="w-5 h-5 text-teal-500 animate-spin" />
              <span>Loading MV history...</span>
            </div>
          ) : error ? (
            <div className="h-[240px] flex flex-col items-center justify-center gap-2 text-xs font-mono text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          ) : history.length < 2 ? (
            <div className="h-[240px] flex flex-col items-center justify-center gap-1.5 text-center px-4">
              <p className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                {history.length === 0 ? 'No non-zero MV history recorded yet' : 'Only 1 data point recorded so far'}
              </p>
              <p className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                {item.zero_mv_since
                  ? `$0 MV since ${item.zero_mv_since}`
                  : 'TornTreasury saves daily MV snapshots automatically once a day.'}
              </p>
            </div>
          ) : (
            <>
              {/* Active Hovered Point Readout */}
              <div className="flex items-center justify-between gap-2 mb-2 text-[11px] font-mono">
                <span className="text-slate-500 dark:text-zinc-400">
                  {activePoint?.price_date}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(activePoint?.market_value)}
                  </span>
                  {activeVsStartPct !== null && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                        activeVsStartPct > 0
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : activeVsStartPct < 0
                            ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            : 'bg-slate-200/70 dark:bg-white/[0.08] text-slate-600 dark:text-zinc-300'
                      }`}
                    >
                      {activeVsStartPct > 0 ? '+' : ''}{activeVsStartPct.toFixed(1)}% vs {stats.first_date.slice(5)}
                    </span>
                  )}
                </div>
              </div>

              <svg
                viewBox={`0 0 ${chartData.svgW} ${chartData.svgH}`}
                className="w-full h-auto select-none overflow-visible"
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <defs>
                  <linearGradient id={`mvHistGrad_${item.item_id}_${rangeDays}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal gridlines + Y labels */}
                {chartData.yTicks.map((tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={chartData.padL}
                      y1={tick.y}
                      x2={chartData.svgW - chartData.padR}
                      y2={tick.y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-white/[0.06]"
                      strokeDasharray={idx === 0 ? undefined : '3 4'}
                    />
                    <text
                      x={chartData.padL - 8}
                      y={tick.y + 3.5}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-zinc-500 text-[10px] font-mono"
                    >
                      {formatCompactCurrency(tick.value)}
                    </text>
                  </g>
                ))}

                {/* Area & Line */}
                {chartData.areaPath && (
                  <path d={chartData.areaPath} fill={`url(#mvHistGrad_${item.item_id}_${rangeDays})`} />
                )}
                <path
                  d={chartData.linePath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Active crosshair + dot */}
                {activePoint && (
                  <g>
                    <line
                      x1={activePoint.x}
                      y1={chartData.padT}
                      x2={activePoint.x}
                      y2={chartData.padT + chartData.plotH}
                      stroke={strokeColor}
                      strokeOpacity="0.35"
                      strokeDasharray="3 3"
                    />
                    <circle cx={activePoint.x} cy={activePoint.y} r="5.5" fill={strokeColor} fillOpacity="0.2" />
                    <circle cx={activePoint.x} cy={activePoint.y} r="3.2" fill={strokeColor} />
                  </g>
                )}

                {/* X-axis labels */}
                {chartData.points.map((pt, idx) =>
                  shouldShowXLabel(idx, chartData.points.length) ? (
                    <text
                      key={pt.price_date}
                      x={pt.x}
                      y={chartData.svgH - 10}
                      textAnchor={idx === 0 ? 'start' : idx === chartData.points.length - 1 ? 'end' : 'middle'}
                      className="fill-slate-400 dark:fill-zinc-500 text-[10px] font-mono"
                    >
                      {formatShortDate(pt.price_date)}
                    </text>
                  ) : null
                )}

                {/* Invisible hover hit zones */}
                {chartData.points.map((pt, idx) => {
                  const colW = chartData.points.length > 1
                    ? chartData.plotW / (chartData.points.length - 1)
                    : chartData.plotW;
                  return (
                    <rect
                      key={`hit_${pt.price_date}`}
                      x={Math.max(chartData.padL, pt.x - colW / 2)}
                      y={chartData.padT}
                      width={colW}
                      height={chartData.plotH}
                      fill="transparent"
                      className="cursor-crosshair"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onTouchStart={() => setHoveredIdx(idx)}
                    />
                  );
                })}
              </svg>

              <p className="mt-1.5 text-[10px] font-mono text-slate-400 dark:text-zinc-500 text-right">
                {stats?.points || history.length} daily point{(stats?.points || history.length) === 1 ? '' : 's'}
                {rangeDays === 90 && (stats?.points || 0) < 80 ? ' (history accumulates daily going forward)' : ''}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
