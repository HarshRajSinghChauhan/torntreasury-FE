'use client';

import React, { useState } from 'react';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import { CalendarRange, CalendarDays } from 'lucide-react';

function formatShortNodeValue(amount) {
  const num = Number(amount) || 0;
  if (Math.abs(num) >= 1_000_000_000) {
    const b = num / 1_000_000_000;
    return `$${b >= 10 ? Math.round(b) : b.toFixed(1).replace(/\.0$/, '')}B`;
  }
  if (Math.abs(num) >= 1_000_000) {
    const m = num / 1_000_000;
    return `$${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (Math.abs(num) >= 1_000) {
    return `$${Math.round(num / 1_000)}k`;
  }
  return `$${Math.round(num)}`;
}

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

export function MonthlyEarningsChart({ data }) {
  const [metric, setMetric] = useState('earnings'); // 'earnings' | 'revenue'
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data) {
    return (
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 animate-pulse border-indigo-200/70 dark:border-indigo-500/20">
        <div className="h-5 w-52 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-56 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
      </div>
    );
  }

  const { summary, days = [] } = data;
  const activeDay = hoveredIdx !== null && days[hoveredIdx] ? days[hoveredIdx] : days[days.length - 1] || null;

  const getValue = (d) => (metric === 'revenue' ? d.revenue : d.earnings);
  const values = days.map((d) => Math.max(0, getValue(d)));
  const maxVal = Math.max(1, ...values);
  const peakIdx = values.reduce((best, val, idx) => (val > values[best] ? idx : best), 0);
  const avgVal = metric === 'revenue'
    ? (summary.avg_daily_revenue ?? (days.length > 0 ? summary.total_revenue / days.length : 0))
    : (summary.avg_daily_earnings ?? (days.length > 0 ? summary.total_earnings / days.length : 0));

  const svgW = 1040;
  const svgH = 248;
  const padL = 54;
  const padR = 20;
  const padT = 32;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const stepX = days.length > 1 ? plotW / (days.length - 1) : plotW;
  const avgY = padT + plotH - (Math.max(0, avgVal) / maxVal) * plotH;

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

  const strokeColor = metric === 'revenue' ? '#818cf8' : '#a78bfa';

  const shouldShowXLabel = (idx) => {
    const total = points.length;
    if (total <= 10) return true;
    if (idx === 0 || idx === total - 1) return true;
    const step = 5;
    // Avoid crowding right next to the final date label
    if (total - 1 - idx < 3) return false;
    return idx % step === 0;
  };

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xl relative overflow-hidden transition-all border-indigo-200/80 dark:border-indigo-500/20 flex flex-col justify-between">
      {/* Ambient Indigo/Violet Glow */}
      <div className="absolute -top-16 -right-16 w-64 h-64 bg-indigo-500/[0.08] dark:bg-indigo-500/[0.11] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200 dark:border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <CalendarRange className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Last 30 Days Earnings
            </h3>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
              {summary.total_qty_sold.toLocaleString()} pcs &bull; {summary.total_transactions} orders
              {' '}&bull; Avg: {formatCompactCurrency(avgVal)}/day
              {summary.best_day ? ` • Peak: ${summary.best_day.label}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg text-[10px] font-mono">
            <button
              type="button"
              onClick={() => setMetric('earnings')}
              className={`px-2 py-1 rounded-md transition-all ${
                metric === 'earnings'
                  ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 font-semibold border border-violet-500/25'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Earnings
            </button>
            <button
              type="button"
              onClick={() => setMetric('revenue')}
              className={`px-2 py-1 rounded-md transition-all ${
                metric === 'revenue'
                  ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-500/25'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Revenue
            </button>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-violet-50 dark:bg-violet-500/15 border border-violet-200 dark:border-violet-500/25 text-violet-700 dark:text-violet-300 tabular-nums">
            +{formatCompactCurrency(metric === 'revenue' ? summary.total_revenue : summary.total_earnings)}
          </span>
        </div>
      </div>

      {/* Chart Area */}
      <div className="relative mt-3 overflow-x-auto">
        {days.length === 0 ? (
          <div className="h-[220px] flex flex-col items-center justify-center text-slate-400 dark:text-zinc-500 font-mono text-xs">
            <CalendarDays className="w-7 h-7 mb-2 opacity-60" />
            <span>No 30-day earnings history available.</span>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[820px] h-auto select-none"
            role="img"
            aria-label="30-day earnings area and line chart"
          >
            <defs>
              <linearGradient id="monthlyEarningsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.30" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines & Y-Axis Labels */}
            {yTicks.map((t, i) => {
              const y = padT + plotH * (1 - t);
              const val = maxVal * t;
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-white/[0.06]"
                    strokeDasharray={t === 0 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-zinc-500 text-[10px] font-mono"
                  >
                    {formatCompactCurrency(val)}
                  </text>
                </g>
              );
            })}

            {/* Subtle 30-day daily average dashed line */}
            {avgVal > 0 && (
              <g>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={avgY}
                  y2={avgY}
                  stroke={strokeColor}
                  strokeOpacity="0.35"
                  strokeDasharray="5 5"
                  strokeWidth="1"
                />
                <text
                  x={padL + 6}
                  y={Math.max(padT + 10, avgY - 5)}
                  textAnchor="start"
                  pointerEvents="none"
                  className="fill-violet-500/85 dark:fill-violet-300/75 text-[9.5px] font-mono"
                >
                  Avg {formatCompactCurrency(avgVal)}
                </text>
              </g>
            )}

            {/* Subtle background bars for daily volume */}
            {points.map((pt, idx) => {
              const barH = Math.max(2, (pt.val / maxVal) * plotH);
              const barW = 14;
              return (
                <rect
                  key={`bg-${pt.day.date}`}
                  x={pt.x - barW / 2}
                  y={padT + plotH - barH}
                  width={barW}
                  height={barH}
                  rx="4"
                  fill={strokeColor}
                  opacity={hoveredIdx === idx ? 0.24 : 0.08}
                  className="transition-opacity duration-150"
                />
              );
            })}

            {/* Area Fill & Smooth Line */}
            {areaPath && <path d={areaPath} fill="url(#monthlyEarningsFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Hover Guide, Nodes, Peak/Active Labels & X-Axis Labels */}
            {points.map((pt, idx) => {
              const isActive = hoveredIdx === idx;
              const isPeak = idx === peakIdx && pt.val > 0;
              const isLast = idx === points.length - 1;
              const showValueLabel = pt.val > 0 || isActive;
              const showXLabel = hoveredIdx === null
                ? shouldShowXLabel(idx)
                : (isActive || (shouldShowXLabel(idx) && Math.abs(idx - hoveredIdx) >= 3));
              const hitW = days.length > 1 ? stepX : plotW;
              return (
                <g
                  key={pt.day.date}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx(idx === hoveredIdx ? null : idx)}
                >
                  <rect
                    x={pt.x - hitW / 2}
                    y={padT}
                    width={hitW}
                    height={plotH + 22}
                    fill="transparent"
                  />

                  {isActive && (
                    <line
                      x1={pt.x}
                      x2={pt.x}
                      y1={padT}
                      y2={padT + plotH}
                      stroke={strokeColor}
                      strokeOpacity="0.45"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                  )}

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 5.5 : isPeak ? 4.2 : 2.6}
                    fill={strokeColor}
                    className="stroke-white dark:stroke-[#0b101b]"
                    strokeWidth={isActive || isPeak ? 2 : 1.2}
                    opacity={isActive || isPeak || isLast || pt.val > 0 ? 1 : 0.45}
                  />

                  {showValueLabel && (
                    <text
                      x={pt.x}
                      y={Math.max(14, pt.y - 9)}
                      textAnchor={idx === 0 ? 'start' : idx === points.length - 1 ? 'end' : 'middle'}
                      pointerEvents="none"
                      className={`font-mono ${
                        isActive
                          ? 'text-[9.5px] fill-violet-600 dark:fill-violet-300 font-bold'
                          : 'text-[8.5px] fill-slate-600 dark:fill-zinc-300 font-semibold'
                      }`}
                    >
                      {isActive ? formatCompactCurrency(pt.val) : formatShortNodeValue(pt.val)}
                    </text>
                  )}

                  {showXLabel && (
                    <text
                      x={pt.x}
                      y={svgH - 12}
                      textAnchor={idx === 0 ? 'start' : idx === points.length - 1 ? 'end' : 'middle'}
                      className={`text-[10px] font-mono ${
                        isActive
                          ? 'fill-slate-900 dark:fill-white font-semibold'
                          : 'fill-slate-500 dark:fill-zinc-400'
                      }`}
                    >
                      {pt.day.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Interactive Detail Footer */}
      {activeDay && (
        <div className="relative mt-2 px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-[#090d16]/85 border border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px] font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-violet-500 dark:bg-violet-400 shrink-0"></span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {activeDay.label} ({activeDay.weekday})
            </span>
            <span className="text-slate-500 dark:text-zinc-400 shrink-0">
              {activeDay.qty_sold} pcs &bull; {activeDay.transactions} sales
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums">
            <span className="text-slate-500 dark:text-zinc-400">
              Rev: <strong className="text-slate-800 dark:text-zinc-200">{formatCurrency(activeDay.revenue)}</strong>
            </span>
            <span className="text-violet-600 dark:text-violet-400 font-semibold">
              Earned: +{formatCurrency(activeDay.earnings)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
