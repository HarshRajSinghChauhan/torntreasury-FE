'use client';

import React, { useState } from 'react';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import { TrendingUp, CalendarDays } from 'lucide-react';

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

export function WeeklyEarningsChart({ data }) {
  const [metric, setMetric] = useState('earnings'); // 'earnings' | 'revenue'
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data) {
    return (
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 animate-pulse border-blue-200/70 dark:border-blue-500/20">
        <div className="h-5 w-48 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-48 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
      </div>
    );
  }

  const { summary, days = [] } = data;
  const activeDay = hoveredIdx !== null && days[hoveredIdx] ? days[hoveredIdx] : days[days.length - 1] || null;

  const getValue = (d) => (metric === 'revenue' ? d.revenue : d.earnings);
  const maxVal = Math.max(1, ...days.map((d) => Math.max(0, getValue(d))));

  const svgW = 480;
  const svgH = 216;
  const padL = 46;
  const padR = 24;
  const padT = 26;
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

  const strokeColor = metric === 'revenue' ? '#38bdf8' : '#22d3ee';

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xl relative overflow-hidden transition-all border-blue-200/80 dark:border-blue-500/20 flex flex-col justify-between">
      {/* Ambient Blue/Cyan Glow */}
      <div className="absolute -top-16 -right-16 w-60 h-60 bg-blue-500/[0.09] dark:bg-blue-500/[0.11] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200 dark:border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Last 7 Days Earnings
            </h3>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
              {summary.total_qty_sold.toLocaleString()} pcs &bull; {summary.total_transactions} orders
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
                  ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold border border-cyan-500/25'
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
                  ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/25'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Revenue
            </button>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/25 text-cyan-700 dark:text-cyan-300 tabular-nums">
            +{formatCompactCurrency(metric === 'revenue' ? summary.total_revenue : summary.total_earnings)}
          </span>
        </div>
      </div>

      {/* Chart Area */}
      <div className="relative mt-3">
        {days.length === 0 ? (
          <div className="h-[200px] flex flex-col items-center justify-center text-slate-400 dark:text-zinc-500 font-mono text-xs">
            <CalendarDays className="w-7 h-7 mb-2 opacity-60" />
            <span>No 7-day earnings history available.</span>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="7-day earnings area and line chart"
          >
            <defs>
              <linearGradient id="weeklyEarningsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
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
                    className="fill-slate-400 dark:fill-zinc-500 text-[10px] sm:text-[9px] font-mono"
                  >
                    {formatCompactCurrency(val)}
                  </text>
                </g>
              );
            })}

            {/* Subtle background bars for daily volume feel */}
            {points.map((pt, idx) => {
              const barH = Math.max(2, (pt.val / maxVal) * plotH);
              const barW = 24;
              return (
                <rect
                  key={`bg-${pt.day.date}`}
                  x={pt.x - barW / 2}
                  y={padT + plotH - barH}
                  width={barW}
                  height={barH}
                  rx="5"
                  fill={strokeColor}
                  opacity={hoveredIdx === idx ? 0.18 : 0.08}
                  className="transition-opacity duration-150"
                />
              );
            })}

            {/* Area Fill & Smooth Line */}
            {areaPath && <path d={areaPath} fill="url(#weeklyEarningsFill)" />}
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

            {/* Hover Guide, Nodes & X-Axis Labels */}
            {points.map((pt, idx) => {
              const isActive = hoveredIdx === idx;
              const hitW = days.length > 1 ? stepX : plotW;
              return (
                <g
                  key={pt.day.date}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx(idx === hoveredIdx ? null : idx)}
                >
                  {/* Invisible wider hover target */}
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

                  {/* Data Point Circle */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 5.5 : 3.8}
                    fill={strokeColor}
                    className="stroke-white dark:stroke-[#0b101b]"
                    strokeWidth="2"
                  />

                  {/* Value always shown above every node */}
                  <text
                    x={pt.x}
                    y={Math.max(13, pt.y - 10)}
                    textAnchor="middle"
                    className={`text-[10px] sm:text-[9px] font-mono ${
                      isActive
                        ? 'fill-cyan-600 dark:fill-cyan-300 font-bold'
                        : 'fill-slate-600 dark:fill-zinc-300 font-semibold'
                    }`}
                  >
                    {formatCompactCurrency(pt.val)}
                  </text>

                  {/* X-axis day label */}
                  <text
                    x={pt.x}
                    y={svgH - 12}
                    textAnchor="middle"
                    className={`text-[10px] sm:text-[9px] font-mono ${
                      isActive
                        ? 'fill-slate-900 dark:fill-white font-semibold'
                        : 'fill-slate-500 dark:fill-zinc-400'
                    }`}
                  >
                    {pt.day.label}
                  </text>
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
            <span className="w-2 h-2 rounded-full bg-cyan-500 dark:bg-cyan-400 shrink-0"></span>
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
            <span className="text-cyan-600 dark:text-cyan-400 font-semibold">
              Earned: +{formatCurrency(activeDay.earnings)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
