'use client';

import React, { useState } from 'react';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import { ShoppingBag, Package } from 'lucide-react';

function shortLabel(name, maxLen = 10) {
  if (!name) return '';
  if (name.length <= maxLen) return name;
  return `${name.slice(0, maxLen - 1)}…`;
}

export function TodaySalesChart({ data }) {
  const [metric, setMetric] = useState('profit'); // 'profit' | 'revenue'
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data) {
    return (
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 animate-pulse border-emerald-200/70 dark:border-emerald-500/20">
        <div className="h-5 w-48 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-48 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
      </div>
    );
  }

  const { date_tct, summary, items = [] } = data;
  const chartItems = items.slice(0, 8);
  const activeItem = hoveredIdx !== null && chartItems[hoveredIdx] ? chartItems[hoveredIdx] : chartItems[0] || null;

  const getValue = (item) => (metric === 'revenue' ? item.revenue : item.profit);
  const maxVal = Math.max(1, ...chartItems.map((it) => Math.max(0, getValue(it))));

  // SVG layout dimensions
  const svgW = 480;
  const svgH = 224;
  const padL = 46;
  const padR = 12;
  const padT = 26;
  const padB = 44;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const barSlotW = chartItems.length > 0 ? plotW / chartItems.length : plotW;
  const barW = Math.min(42, Math.max(18, barSlotW * 0.56));

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xl relative overflow-hidden transition-all border-emerald-200/80 dark:border-emerald-500/20 flex flex-col justify-between">
      {/* Ambient Emerald Glow */}
      <div className="absolute -top-16 -left-16 w-60 h-60 bg-emerald-500/[0.09] dark:bg-emerald-500/[0.10] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200 dark:border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Today&apos;s Items Sold &amp; Money Made
            </h3>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
              {date_tct} TCT &bull; {summary.total_qty_sold.toLocaleString()} pcs across {summary.unique_items} items
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg text-[10px] font-mono">
            <button
              type="button"
              onClick={() => setMetric('profit')}
              className={`px-2 py-1 rounded-md transition-all ${
                metric === 'profit'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Net Profit
            </button>
            <button
              type="button"
              onClick={() => setMetric('revenue')}
              className={`px-2 py-1 rounded-md transition-all ${
                metric === 'revenue'
                  ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 font-semibold border border-teal-500/25'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Revenue
            </button>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-400 tabular-nums">
            +{formatCompactCurrency(metric === 'revenue' ? summary.total_revenue : summary.total_profit)}
          </span>
        </div>
      </div>

      {/* Chart Area */}
      <div className="relative mt-3">
        {chartItems.length === 0 ? (
          <div className="h-[200px] flex flex-col items-center justify-center text-slate-400 dark:text-zinc-500 font-mono text-xs">
            <Package className="w-7 h-7 mb-2 opacity-60" />
            <span>No items sold today ({date_tct} TCT) yet.</span>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Bar chart of today's items sold and money earned"
          >
            <defs>
              <linearGradient id="todayBarProfit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#059669" stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id="todayBarRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#0d9488" stopOpacity="0.45" />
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

            {/* Bars */}
            {chartItems.map((item, idx) => {
              const val = Math.max(0, getValue(item));
              const barH = Math.max(4, (val / maxVal) * plotH);
              const xCenter = padL + barSlotW * idx + barSlotW / 2;
              const x = xCenter - barW / 2;
              const y = padT + plotH - barH;
              const isActive = hoveredIdx === idx;

              return (
                <g
                  key={item.item_name}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx(idx === hoveredIdx ? null : idx)}
                >
                  {/* Hover column highlight */}
                  <rect
                    x={padL + barSlotW * idx + 2}
                    y={padT}
                    width={Math.max(10, barSlotW - 4)}
                    height={plotH}
                    rx="8"
                    className={
                      isActive
                        ? 'fill-slate-900/[0.04] dark:fill-white/[0.04]'
                        : 'fill-transparent'
                    }
                  />

                  {/* Bar */}
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="6"
                    fill={metric === 'revenue' ? 'url(#todayBarRevenue)' : 'url(#todayBarProfit)'}
                    opacity={hoveredIdx !== null && !isActive ? 0.5 : 1}
                    className="transition-opacity duration-150"
                  />

                  {/* Dollar amount always shown above bar */}
                  <text
                    x={xCenter}
                    y={Math.max(13, y - 7)}
                    textAnchor="middle"
                    className={`text-[10px] sm:text-[9px] font-mono font-semibold ${
                      isActive
                        ? 'fill-emerald-600 dark:fill-emerald-300 font-bold'
                        : 'fill-slate-600 dark:fill-zinc-300'
                    }`}
                  >
                    {formatCompactCurrency(val)}
                  </text>

                  {/* X-axis item label */}
                  <text
                    x={xCenter}
                    y={svgH - 23}
                    textAnchor="middle"
                    className={`text-[10px] sm:text-[9px] font-mono ${
                      isActive
                        ? 'fill-slate-900 dark:fill-white font-semibold'
                        : 'fill-slate-600 dark:fill-zinc-300'
                    }`}
                  >
                    {shortLabel(item.item_name, chartItems.length > 6 ? 8 : 11)}
                  </text>

                  {/* Qty sold below item label */}
                  <text
                    x={xCenter}
                    y={svgH - 9}
                    textAnchor="middle"
                    className={`text-[9.5px] sm:text-[8.5px] font-mono ${
                      isActive
                        ? 'fill-emerald-600 dark:fill-emerald-400 font-semibold'
                        : 'fill-slate-400 dark:fill-zinc-500'
                    }`}
                  >
                    {item.qty_sold} pcs
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Interactive Detail Footer */}
      {activeItem && (
        <div className="relative mt-2 px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-[#090d16]/85 border border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px] font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0"></span>
            <span className="font-semibold text-slate-900 dark:text-white truncate">{activeItem.item_name}</span>
            <span className="text-slate-500 dark:text-zinc-400 shrink-0">({activeItem.qty_sold} pcs)</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums">
            <span className="text-slate-500 dark:text-zinc-400">
              Rev: <strong className="text-slate-800 dark:text-zinc-200">{formatCurrency(activeItem.revenue)}</strong>
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              Made: +{formatCurrency(activeItem.profit)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
