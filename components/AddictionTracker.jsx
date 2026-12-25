'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../lib/api';
import { usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatTornTimestamp, formatCompactCurrency } from '../lib/utils';
import {
  Pill,
  HeartPulse,
  Timer,
  SlidersHorizontal,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  TrendingDown,
  Flame,
  Plane,
  Calendar,
} from 'lucide-react';

function getApSeverity(ap) {
  if (ap >= 150) {
    return {
      label: 'Heavy Addiction',
      badgeClass: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30',
      textClass: 'text-rose-600 dark:text-rose-400',
    };
  }
  if (ap >= 100) {
    return {
      label: 'Brain Debuff Zone',
      badgeClass: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30',
      textClass: 'text-amber-600 dark:text-amber-400',
    };
  }
  if (ap >= 50) {
    return {
      label: 'Moderate',
      badgeClass: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-500/30',
      textClass: 'text-sky-600 dark:text-sky-400',
    };
  }
  return {
    label: 'Clean / Low',
    badgeClass: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  };
}

function formatCountdown(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(rem).padStart(2, '0')}s`;
}

const DEFAULT_ADDICTION_PARAMS = { page: 1, limit: 10, filter: 'all' };

export function AddictionTracker({ data: initialData, onUpdateMitigation, onUpdateSettings, lastSynced = null }) {
  const [simJp, setSimJp] = useState(0);
  const [simInitialized, setSimInitialized] = useState(false);
  const [eventFilter, setEventFilter] = useState('all'); // 'all' | 'drugs' | 'reduction' | 'decay'
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [hoveredDayIdx, setHoveredDayIdx] = useState(null);
  const [secondsToDecay, setSecondsToDecay] = useState(0);
  const [savingMitigation, setSavingMitigation] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);

  const queryParams = useMemo(() => ({ page, limit, filter: eventFilter }), [page, limit, eventFilter]);
  const { data, loading, refetch } = usePaginatedQuery({
    initialData,
    fetcher: api.getAddiction,
    params: queryParams,
    defaultParams: DEFAULT_ADDICTION_PARAMS,
    refreshKey: lastSynced,
  });

  useEffect(() => {
    if (!data) return;
    if (!simInitialized) {
      const jpAvail = data.jp_planner?.jp_available || 0;
      const curAp = data.current_ap || 0;
      setSimJp(jpAvail > 0 ? Math.min(jpAvail, curAp) : Math.min(25, curAp));
      setSimInitialized(true);
    }
  }, [data, simInitialized]);

  useEffect(() => {
    if (!data?.next_decay?.timestamp) return;
    const updateTick = () => {
      const now = Math.floor(Date.now() / 1000);
      setSecondsToDecay(Math.max(0, data.next_decay.timestamp - now));
    };
    updateTick();
    const id = setInterval(updateTick, 1000);
    return () => clearInterval(id);
  }, [data?.next_decay?.timestamp]);

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse border-amber-200/70 dark:border-amber-500/20">
        <div className="h-6 w-56 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
          ))}
        </div>
        <div className="h-56 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
      </div>
    );
  }

  const {
    current_ap = 0,
    effective_mitigation_pct = 0,
    calibration_source = 'base',
    custom_mitigation_pct = null,
    anchor_accuracy = { anchors_checked: 0, exact_matches: 0 },
    last_anchor = null,
    drug_rates = { xanax: 35, ecstasy: 20, cannabis: 1, daily_decay: 20, ap_per_jp: 1 },
    company = { name: '', job_points: 0, supports_jp_reduction: false },
    jp_planner = {},
    rehab_planner = null,
    stats = {},
    daily_series = [],
    events = [],
    event_counts: eventCounts = null,
    pagination: rawPagination = null,
  } = data;

  const pagination = rawPagination || { page: 1, limit, total: events.length, total_pages: 1 };

  const severity = getApSeverity(current_ap);
  const maxSliderJp = Math.max(jp_planner.jp_available || 0, current_ap, 50);
  const apAfterSimJp = Math.max(0, current_ap - simJp);
  const apAfterSimAndDecay = Math.max(0, apAfterSimJp - (drug_rates.daily_decay || 20));
  const xanaxCapacityUntil100 = drug_rates.xanax > 0 ? Math.max(0, Math.floor((99 - apAfterSimAndDecay) / drug_rates.xanax)) : 0;

  const handleMitigationSelect = async (val) => {
    if (!onUpdateMitigation) return;
    setSavingMitigation(true);
    try {
      await onUpdateMitigation(val === 'auto' ? null : Number(val));
      if (page !== 1 || limit !== 10 || eventFilter !== 'all') {
        await refetch();
      }
    } finally {
      setSavingMitigation(false);
    }
  };

  const handlePlanSettingChange = async (patch) => {
    if (!onUpdateSettings) return;
    setSavingPlan(true);
    try {
      await onUpdateSettings(patch);
      if (page !== 1 || limit !== 10 || eventFilter !== 'all') {
        await refetch();
      }
    } finally {
      setSavingPlan(false);
    }
  };

  // SVG 14-day AP Chart geometry
  const svgW = 500;
  const svgH = 200;
  const padL = 38;
  const padR = 16;
  const padT = 22;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const maxChartAp = Math.max(120, ...daily_series.map((d) => d.end_ap || 0));
  const stepX = daily_series.length > 1 ? plotW / (daily_series.length - 1) : plotW;

  const chartPoints = daily_series.map((d, idx) => {
    const x = daily_series.length > 1 ? padL + stepX * idx : padL + plotW / 2;
    const y = padT + plotH - ((d.end_ap || 0) / maxChartAp) * plotH;
    return { x, y, day: d };
  });

  const linePath = chartPoints.length > 0
    ? `M ${chartPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')}`
    : '';
  const areaPath = chartPoints.length > 0
    ? `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L ${chartPoints[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
    : '';
  const threshold100Y = padT + plotH - (100 / maxChartAp) * plotH;

  const activeDay = hoveredDayIdx !== null && daily_series[hoveredDayIdx]
    ? daily_series[hoveredDayIdx]
    : daily_series[daily_series.length - 1] || null;

  const filteredEvents = events;

  const sourceLabelMap = {
    manual: 'Manual Override',
    live_perks: 'Live Perks',
    anchor_calibrated: 'Anchor Calibrated',
    base: 'Base Rates',
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Main Overview Card */}
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-amber-200/80 dark:border-amber-500/20">
        <div className="absolute -top-16 -left-16 w-72 h-72 bg-amber-500/[0.08] dark:bg-amber-500/[0.10] rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 right-1/4 w-72 h-72 bg-rose-500/[0.05] dark:bg-rose-500/[0.05] rounded-full blur-3xl pointer-events-none"></div>

        {/* Header */}
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.16)]">
              <Pill className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
                Addiction Points (AP) &amp; Rehab Tracker
                {anchor_accuracy.anchors_checked > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25">
                    <ShieldCheck className="w-3 h-3" />
                    {anchor_accuracy.exact_matches}/{anchor_accuracy.anchors_checked} Exact Log Match
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 font-mono">
                Xanax +{drug_rates.xanax} AP &bull; Ecstasy +{drug_rates.ecstasy} AP &bull; Natural Decay -20 AP/day &bull; 1 JP = -1 AP
              </p>
            </div>
          </div>

          {/* Mitigation Selector */}
          <div className="flex flex-col xs:flex-row xs:items-center gap-1.5 xs:gap-2 w-full lg:w-auto">
            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 shrink-0">
              Mitigation ({sourceLabelMap[calibration_source] || 'Auto'}):
            </span>
            <select
              value={custom_mitigation_pct !== null && custom_mitigation_pct !== undefined ? String(custom_mitigation_pct) : 'auto'}
              onChange={(e) => handleMitigationSelect(e.target.value)}
              disabled={savingMitigation}
              className="w-full xs:w-auto px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#090d16] border border-slate-200 dark:border-white/[0.1] text-base sm:text-xs font-mono text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500/50"
            >
              <option value="auto">Auto ({effective_mitigation_pct}%)</option>
              <option value="0">0% (Base: 35 Xan / 20 XTC)</option>
              <option value="10">10% Reduction</option>
              <option value="20">20% Reduction</option>
              <option value="30">30% Reduction (25 Xan / 14 XTC)</option>
              <option value="40">40% Reduction</option>
              <option value="50">50% Max Reduction</option>
            </select>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-5">
          {/* Card 1: Current AP */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/90 to-white dark:from-amber-500/[0.12] dark:via-amber-500/[0.04] dark:to-[#0d111d]/80 border border-amber-200/90 dark:border-amber-500/25 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
              <span className="text-xs font-mono text-amber-700 dark:text-amber-300 flex items-center gap-1.5 font-medium">
                <HeartPulse className="w-3.5 h-3.5 shrink-0" /> Current Addiction
              </span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold ${severity.badgeClass}`}>
                {severity.label}
              </span>
            </div>
            <div className={`text-2xl sm:text-3xl font-mono font-bold tabular-nums ${severity.textClass}`}>
              {current_ap} <span className="text-sm font-normal opacity-75">AP</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-2 truncate">
              {last_anchor
                ? `Last log anchor: ${last_anchor.new_addiction} AP (${formatTornTimestamp(last_anchor.timestamp).tct.slice(5, 16)})`
                : 'Estimated from drug & decay logs'}
            </div>
          </div>

          {/* Card 2: Job Points Planner */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/90 to-white dark:from-emerald-500/[0.12] dark:via-emerald-500/[0.04] dark:to-[#0d111d]/80 border border-emerald-200/90 dark:border-emerald-500/25 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
              <span className="text-xs font-mono text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3.5 h-3.5 shrink-0" /> Company JP Available
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100/80 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-semibold">
                1 JP = -1 AP
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {jp_planner.jp_available || 0} <span className="text-sm font-normal opacity-75">JP</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-2 truncate">
              {company.name ? `${company.name} • ` : ''}Using all JP → <strong className="text-slate-900 dark:text-white">{jp_planner.ap_after_all_jp} AP</strong>
            </div>
          </div>

          {/* Card 3: Daily Decay & Burn Rate */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50/90 to-white dark:from-sky-500/[0.12] dark:via-sky-500/[0.04] dark:to-[#0d111d]/80 border border-sky-200/90 dark:border-sky-500/25 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
              <span className="text-xs font-mono text-sky-700 dark:text-sky-300 flex items-center gap-1.5 font-medium">
                <Timer className="w-3.5 h-3.5 shrink-0" /> Next Decay (-20 AP)
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-100/80 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/25 text-sky-700 dark:text-sky-300 font-semibold tabular-nums">
                {formatCountdown(secondsToDecay)}
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-sky-600 dark:text-sky-400 tabular-nums">
              {Math.max(0, current_ap - 20)} <span className="text-sm font-normal opacity-75">AP after</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-2 truncate">
              7d avg: +{jp_planner.avg_daily_ap_gain_7d}/d → need <strong className="text-slate-900 dark:text-white">{jp_planner.recommended_daily_jp} JP/day</strong> flat
            </div>
          </div>

          {/* Card 4: Drug Intake Summary */}
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-mono text-slate-600 dark:text-zinc-300 flex items-center gap-1.5 font-medium">
                <Flame className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" /> Tracked Intake
              </span>
              <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400">
                {stats.total_jp_used || 0} JP spent
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {stats.xanax || 0} <span className="text-xs font-normal text-slate-500 dark:text-zinc-400">Xan</span>{' '}
              <span className="text-slate-300 dark:text-zinc-600">/</span>{' '}
              {stats.ecstasy || 0} <span className="text-xs font-normal text-slate-500 dark:text-zinc-400">XTC</span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-2 truncate">
              {stats.overdoses || 0} OD &bull; {stats.cannabis || 0} Cannabis &bull; +{stats.total_ap_gained || 0} total AP
            </div>
          </div>
        </div>

        {/* Interactive Job Points Planner Simulator */}
        <div className="relative mt-5 p-4 sm:p-5 rounded-2xl bg-slate-100/85 dark:bg-[#090d16]/85 border border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-700 dark:text-zinc-200">
                Job Points Reduction Planner
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
              <button
                type="button"
                onClick={() => setSimJp(jp_planner.jp_available || 0)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/[0.06] hover:bg-emerald-50 dark:hover:bg-emerald-500/15 border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-zinc-200 transition-colors"
              >
                Use Available ({jp_planner.jp_available || 0} JP)
              </button>
              <button
                type="button"
                onClick={() => setSimJp(jp_planner.recommended_daily_jp || 0)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/[0.06] hover:bg-sky-50 dark:hover:bg-sky-500/15 border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-zinc-200 transition-colors"
              >
                Break-Even ({jp_planner.recommended_daily_jp || 0} JP/d)
              </button>
              <button
                type="button"
                onClick={() => setSimJp(jp_planner.jp_to_below_100 || 0)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/[0.06] hover:bg-amber-50 dark:hover:bg-amber-500/15 border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-zinc-200 transition-colors"
              >
                Under 100 AP ({jp_planner.jp_to_below_100 || 0} JP)
              </button>
              <button
                type="button"
                onClick={() => setSimJp(jp_planner.jp_to_clear_all || 0)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/[0.06] hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-zinc-200 transition-colors"
              >
                Clear to 0 ({jp_planner.jp_to_clear_all || 0} JP)
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                <span className="text-slate-500 dark:text-zinc-400">Spend Job Points Now:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {simJp} JP (-{simJp} AP)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={maxSliderJp}
                value={simJp}
                onChange={(e) => setSimJp(parseInt(e.target.value, 10) || 0)}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 shrink-0 font-mono text-center">
              <div className="px-2 sm:px-3 py-2 rounded-xl bg-white/80 dark:bg-zinc-900/70 border border-slate-200 dark:border-white/[0.07]">
                <div className="text-[9.5px] sm:text-[10px] text-slate-500 dark:text-zinc-400 truncate">After JP</div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tabular-nums">{apAfterSimJp} AP</div>
              </div>
              <div className="px-2 sm:px-3 py-2 rounded-xl bg-white/80 dark:bg-zinc-900/70 border border-slate-200 dark:border-white/[0.07]">
                <div className="text-[9.5px] sm:text-[10px] text-slate-500 dark:text-zinc-400 truncate">After Decay</div>
                <div className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{apAfterSimAndDecay} AP</div>
              </div>
              <div className="px-2 sm:px-3 py-2 rounded-xl bg-white/80 dark:bg-zinc-900/70 border border-slate-200 dark:border-white/[0.07]">
                <div className="text-[9.5px] sm:text-[10px] text-slate-500 dark:text-zinc-400 truncate">Xan &lt; 100</div>
                <div className="text-xs sm:text-sm font-bold text-sky-600 dark:text-sky-400 tabular-nums">{xanaxCapacityUntil100} doses</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Switzerland Rehab & Xanax Planner */}
      {rehab_planner && (
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl relative overflow-hidden border-slate-200 dark:border-white/[0.08]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.07]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <Plane className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                  Switzerland Rehab &amp; Xanax Planner
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/25">
                    ~{rehab_planner.ap_per_session} AP / session ({rehab_planner.lifetime_rehabs} lifetime)
                  </span>
                </h3>
                <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                  Recalculates automatically from today&apos;s synced TCT logs &amp; diminishing rehab returns
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={savingPlan}
                    onClick={() => handlePlanSettingChange({ planned_xan_per_day: n })}
                    className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap ${
                      rehab_planner.planned_xan_per_day === n
                        ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    {n} Xan/day
                  </button>
                ))}
              </div>

              <select
                value={String(rehab_planner.rehab_threshold_ap || 100)}
                disabled={savingPlan}
                onChange={(e) => handlePlanSettingChange({ rehab_threshold_ap: Number(e.target.value) })}
                className="w-full xs:w-auto px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#090d16] border border-slate-200 dark:border-white/[0.1] text-base sm:text-xs font-mono text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-indigo-500/50"
              >
                <option value="50">Target &lt; 50 AP</option>
                <option value="100">Target &lt; 100 AP (Brain)</option>
                <option value="150">Target &lt; 150 AP (Heavy)</option>
              </select>
            </div>
          </div>

          {/* Live Today Intake Banner */}
          <div className="mt-4 px-3.5 py-2.5 rounded-2xl bg-slate-100/90 dark:bg-[#090d16]/85 border border-slate-200/80 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
            <div className="text-slate-700 dark:text-zinc-300">
              <span className="text-slate-500 dark:text-zinc-400">Today ({rehab_planner.today_tct_date}):</span>{' '}
              <strong className="text-slate-900 dark:text-white">
                {rehab_planner.xanax_taken_today} / {rehab_planner.planned_xan_per_day} Xan taken
              </strong>{' '}
              &bull;{' '}
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                {rehab_planner.xanax_remaining_today} remaining today (+{rehab_planner.xanax_remaining_today * drug_rates.xanax} AP)
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">
              7d actual pace: <strong className="text-slate-800 dark:text-zinc-200">{rehab_planner.avg_daily_xanax_7d} Xan/day</strong>
              {' '}&bull; {formatCompactCurrency(rehab_planner.session_cost)}/session
            </div>
          </div>

          {/* 3 Forecast Summary Cards */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            {/* Rehab If Flying Right Now */}
            <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d121f]/80 border border-slate-200/80 dark:border-white/[0.08] font-mono">
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                If Rehabbing Now ({current_ap} AP)
              </div>
              {current_ap <= 20 ? (
                <>
                  <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    0 Sessions Needed
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1.5">
                    Remaining {current_ap} AP clears free at 03:30 TCT (-20 AP)
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {rehab_planner.now.smart_clear.sessions} sessions{' '}
                    <span className="text-xs font-normal text-emerald-600 dark:text-emerald-400">
                      (Smart Clear)
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1.5">
                    Leaves {rehab_planner.now.smart_clear.ap_after} AP for decay ({formatCompactCurrency(rehab_planner.now.smart_clear.total_cost)})
                    {' '}• Full 0 AP: {rehab_planner.now.full_clear.sessions} ({formatCompactCurrency(rehab_planner.now.full_clear.total_cost)})
                  </div>
                </>
              )}
            </div>

            {/* Next Scheduled Rehab for Active Plan */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/90 to-white dark:from-indigo-500/[0.12] dark:via-indigo-500/[0.04] dark:to-[#0d111d]/80 border border-indigo-200/90 dark:border-indigo-500/25 font-mono md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <span className="text-[11px] text-indigo-700 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-1.5 font-semibold">
                  <Calendar className="w-3.5 h-3.5" />
                  Next Rehab Plan ({rehab_planner.planned_xan_per_day} Xan/day • {rehab_planner.active_plan?.net_daily_ap >= 0 ? '+' : ''}{rehab_planner.active_plan?.net_daily_ap} net AP/day)
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/[0.06] border border-indigo-200 dark:border-indigo-500/25 text-indigo-700 dark:text-indigo-300">
                  {rehab_planner.rehab_count_source === 'personalstats' ? 'Synced Stats' : 'Log Calibrated'}
                </span>
              </div>

              {rehab_planner.active_plan?.sustainable ? (
                <div className="mt-1">
                  <div className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    Sustainable — No Rehab Needed
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                    At {rehab_planner.planned_xan_per_day} Xan/day (+{rehab_planner.active_plan.daily_drug_ap} AP) vs -20 AP daily decay, your AP drops by {Math.abs(rehab_planner.active_plan.net_daily_ap)} AP/day.
                  </div>
                </div>
              ) : rehab_planner.active_plan?.next_rehab ? (
                <div className="mt-1 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {rehab_planner.active_plan.next_rehab.days_until === 0
                        ? 'Today'
                        : `In ${rehab_planner.active_plan.next_rehab.days_until} day${rehab_planner.active_plan.next_rehab.days_until === 1 ? '' : 's'} (${rehab_planner.active_plan.next_rehab.date})`}
                      {' '}→{' '}
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {rehab_planner.active_plan.next_rehab.rehab.smart_clear.sessions} sessions
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                      After {rehab_planner.active_plan.next_rehab.doses_remaining_from_now} more Xanax (~{rehab_planner.active_plan.next_rehab.projected_ap} AP) • Leaves {rehab_planner.active_plan.next_rehab.rehab.smart_clear.ap_after} AP for decay
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-sm font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                      Est. {formatCompactCurrency(rehab_planner.active_plan.next_rehab.rehab.smart_clear.total_cost)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400 tabular-nums">
                      Full 0 AP: {rehab_planner.active_plan.next_rehab.rehab.full_clear.sessions} ({formatCompactCurrency(rehab_planner.active_plan.next_rehab.rehab.full_clear.total_cost)})
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
                  Does not cross {rehab_planner.rehab_threshold_ap} AP within 60 days (7d projected: {rehab_planner.active_plan?.day_7?.projected_ap ?? current_ap} AP).
                </div>
              )}
            </div>
          </div>

          {/* 1 / 2 / 3 Xan/day Comparison Strip (Mobile Cards) */}
          <div className="mt-4 space-y-2 md:hidden">
            {(rehab_planner.scenarios || []).map((sc) => {
              const isActive = sc.xan_per_day === rehab_planner.planned_xan_per_day;
              const nr = sc.next_rehab;
              return (
                <button
                  key={sc.xan_per_day}
                  type="button"
                  onClick={() => handlePlanSettingChange({ planned_xan_per_day: sc.xan_per_day })}
                  className={`w-full text-left p-3 rounded-2xl border font-mono text-xs transition-all ${
                    isActive
                      ? 'bg-indigo-50/80 dark:bg-indigo-500/[0.10] border-indigo-300 dark:border-indigo-500/35'
                      : 'bg-white/60 dark:bg-[#0c101b]/70 border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{sc.xan_per_day} Xan/day</span>
                      {isActive && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                      {sc.sustainable
                        ? '$0'
                        : nr
                          ? formatCompactCurrency(nr.rehab.smart_clear.total_cost)
                          : formatCompactCurrency(sc.day_7.rehab.smart_clear.total_cost)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-500 dark:text-zinc-400">
                    <span>{sc.xan_remaining_today} left today</span>
                    <span className={sc.net_daily_ap <= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
                      {sc.net_daily_ap >= 0 ? `+${sc.net_daily_ap}` : sc.net_daily_ap} AP/d
                    </span>
                    <span>
                      Hits {rehab_planner.rehab_threshold_ap}:{' '}
                      <strong className="text-slate-700 dark:text-zinc-200">
                        {sc.sustainable
                          ? 'Never'
                          : nr
                            ? (nr.days_until === 0 ? 'Today' : `${nr.days_until}d`)
                            : '> 60d'}
                      </strong>
                    </span>
                    <span>
                      Sessions:{' '}
                      <strong className="text-slate-700 dark:text-zinc-200">
                        {sc.sustainable
                          ? '0'
                          : nr
                            ? `${nr.rehab.smart_clear.sessions} smart`
                            : `${sc.day_7.rehab.smart_clear.sessions} @7d`}
                      </strong>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 1 / 2 / 3 Xan/day Comparison Strip (Desktop Table) */}
          <div className="mt-4 hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.08]">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-slate-100/95 dark:bg-[#090d16]/95 text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/[0.08]">
                <tr>
                  <th className="py-2.5 px-3.5 text-[10px] font-semibold uppercase tracking-wider">Pace</th>
                  <th className="py-2.5 px-3.5 text-[10px] font-semibold uppercase tracking-wider">Left Today</th>
                  <th className="py-2.5 px-3.5 text-[10px] font-semibold uppercase tracking-wider">Net AP / Day</th>
                  <th className="py-2.5 px-3.5 text-[10px] font-semibold uppercase tracking-wider">Hits {rehab_planner.rehab_threshold_ap} AP</th>
                  <th className="py-2.5 px-3.5 text-[10px] font-semibold uppercase tracking-wider">Est. Sessions</th>
                  <th className="py-2.5 px-3.5 text-[10px] font-semibold uppercase tracking-wider text-right">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.05] bg-white/60 dark:bg-[#0c101b]/70">
                {(rehab_planner.scenarios || []).map((sc) => {
                  const isActive = sc.xan_per_day === rehab_planner.planned_xan_per_day;
                  const nr = sc.next_rehab;
                  return (
                    <tr
                      key={sc.xan_per_day}
                      onClick={() => handlePlanSettingChange({ planned_xan_per_day: sc.xan_per_day })}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-indigo-50/70 dark:bg-indigo-500/[0.09]'
                          : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {sc.xan_per_day} Xan/day
                        {isActive && (
                          <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                            ACTIVE
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                        {sc.xan_remaining_today} left
                      </td>
                      <td className="py-2.5 px-3.5 tabular-nums whitespace-nowrap">
                        <span className={sc.net_daily_ap <= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
                          {sc.net_daily_ap >= 0 ? `+${sc.net_daily_ap}` : sc.net_daily_ap} AP/d
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700 dark:text-zinc-200 whitespace-nowrap">
                        {sc.sustainable
                          ? 'Never (decays)'
                          : nr
                            ? (nr.days_until === 0 ? 'Today' : `${nr.days_until}d (${nr.date})`)
                            : '> 60d'}
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {sc.sustainable
                          ? '0'
                          : nr
                            ? `${nr.rehab.smart_clear.sessions} smart (${nr.rehab.full_clear.sessions} full)`
                            : `${sc.day_7.rehab.smart_clear.sessions} @7d`}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {sc.sustainable
                          ? '$0'
                          : nr
                            ? formatCompactCurrency(nr.rehab.smart_clear.total_cost)
                            : formatCompactCurrency(sc.day_7.rehab.smart_clear.total_cost)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 14-Day AP Trajectory Chart */}
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl relative overflow-hidden border-slate-200 dark:border-white/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/[0.07]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                14-Day Addiction Points (AP) History
              </h3>
              <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                End-of-day AP trajectory with 100 AP brain-debuff threshold
              </p>
            </div>
          </div>
          {activeDay && (
            <div className="text-[11px] sm:text-xs font-mono px-3 py-1 rounded-full bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-300 tabular-nums self-start sm:self-auto">
              {activeDay.label}: <strong>{activeDay.end_ap} AP</strong> &bull; +{activeDay.ap_gained} drug AP &bull; -{activeDay.jp_used} JP
            </div>
          )}
        </div>

        <div className="mt-3">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto select-none">
            <defs>
              <linearGradient id="apHistoryFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
              const y = padT + plotH * (1 - t);
              const val = Math.round(maxChartAp * t);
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
                  <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-slate-400 dark:fill-zinc-500 text-[10px] sm:text-[9px] font-mono">
                    {val}
                  </text>
                </g>
              );
            })}

            {/* 100 AP Threshold Line */}
            {threshold100Y >= padT && threshold100Y <= padT + plotH && (
              <g>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={threshold100Y}
                  y2={threshold100Y}
                  stroke="#ef4444"
                  strokeOpacity="0.55"
                  strokeDasharray="4 4"
                  strokeWidth="1.25"
                />
                <text x={svgW - padR} y={threshold100Y - 4} textAnchor="end" className="fill-rose-500 text-[8.5px] font-mono font-semibold">
                  100 AP Warning
                </text>
              </g>
            )}

            {areaPath && <path d={areaPath} fill="url(#apHistoryFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {chartPoints.map((pt, idx) => {
              const isActive = hoveredDayIdx === idx;
              const hitW = daily_series.length > 1 ? stepX : plotW;
              return (
                <g
                  key={pt.day.date}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredDayIdx(idx)}
                  onMouseLeave={() => setHoveredDayIdx(null)}
                  onClick={() => setHoveredDayIdx(idx === hoveredDayIdx ? null : idx)}
                >
                  <rect x={pt.x - hitW / 2} y={padT} width={hitW} height={plotH + 22} fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 5 : 3.5}
                    fill="#f59e0b"
                    className="stroke-white dark:stroke-[#0b101b]"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={Math.max(13, pt.y - 8)}
                    textAnchor="middle"
                    className={`text-[9.5px] sm:text-[8.5px] font-mono ${isActive ? 'fill-amber-600 dark:fill-amber-300 font-bold' : 'fill-slate-500 dark:fill-zinc-400'}`}
                  >
                    {pt.day.end_ap}
                  </text>
                  {(idx % 2 === 0 || idx === chartPoints.length - 1 || isActive) && (
                    <text
                      x={pt.x}
                      y={svgH - 10}
                      textAnchor="middle"
                      className={`text-[9.5px] sm:text-[8.5px] font-mono ${isActive ? 'fill-slate-900 dark:fill-white font-semibold' : 'fill-slate-400 dark:fill-zinc-500'}`}
                    >
                      {pt.day.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Chronological Event Log */}
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl border-slate-200 dark:border-white/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.07]">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Addiction &amp; Reduction Ledger
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Drug intakes, company JP reductions, and daily -20 AP decays
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: `All${eventCounts ? ` (${eventCounts.all})` : ''}` },
              { id: 'drugs', label: `Drugs${eventCounts ? ` (${eventCounts.drugs})` : ''}` },
              { id: 'reduction', label: `JP / Rehab${eventCounts ? ` (${eventCounts.reduction})` : ''}` },
              { id: 'decay', label: `Decay (-20)${eventCounts ? ` (${eventCounts.decay})` : ''}` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setEventFilter(tab.id); setPage(1); }}
                className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap ${
                  eventFilter === tab.id
                    ? 'bg-white dark:bg-white/[0.09] text-slate-900 dark:text-white font-semibold border border-slate-200 dark:border-white/[0.12] shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Cards */}
        <div className={`mt-4 space-y-2 md:hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {filteredEvents.length === 0 ? (
            <div className="text-center py-8 text-slate-400 dark:text-zinc-500 font-mono text-xs rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/60 dark:bg-[#0c101b]/70">
              No addiction events found in this filter.
            </div>
          ) : (
            filteredEvents.map((ev) => {
              const { tct, local } = formatTornTimestamp(ev.timestamp);
              const isPositive = ev.ap_delta > 0;
              return (
                <div
                  key={ev.id}
                  className="p-3 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#0c101b]/80 font-mono text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap font-medium text-slate-900 dark:text-white">
                        {ev.type === 'overdose' && <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                        <span>{ev.label}</span>
                        {ev.is_anchor && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25 font-bold">
                            VERIFIED
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                        {ev.detail}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`font-bold tabular-nums ${isPositive ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {isPositive ? '+' : ''}{ev.ap_delta} AP
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400 tabular-nums">
                        After: <strong className="text-slate-900 dark:text-white">{ev.ap_after} AP</strong>
                      </div>
                    </div>
                  </div>
                  <div className="pt-1.5 border-t border-slate-200/70 dark:border-white/[0.05] text-[10px] text-slate-400 dark:text-zinc-500 flex items-center justify-between gap-2">
                    <span className="truncate">{tct}</span>
                    <span className="truncate">{local}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className={`mt-4 hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.08] transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-100/95 dark:bg-[#090d16]/95 text-slate-600 dark:text-zinc-400 border-b border-slate-200 dark:border-white/[0.08] sticky top-0">
              <tr>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider">Event</th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider">Detail</th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider">AP Change</th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider">AP After</th>
                <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-right">Timestamp (TCT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.05] bg-white/60 dark:bg-[#0c101b]/70">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-400 dark:text-zinc-500">
                    No addiction events found in this filter.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((ev) => {
                  const { tct, local } = formatTornTimestamp(ev.timestamp);
                  const isPositive = ev.ap_delta > 0;
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          {ev.type === 'overdose' && <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                          <span>{ev.label}</span>
                          {ev.is_anchor && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25 font-bold">
                              VERIFIED
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-500 dark:text-zinc-400">
                        {ev.detail}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-bold tabular-nums">
                        <span className={isPositive ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          {isPositive ? '+' : ''}{ev.ap_delta} AP
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-900 dark:text-white tabular-nums">
                        {ev.ap_after} AP
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right text-slate-600 dark:text-zinc-300 text-[11px]">
                        <div>{tct}</div>
                        <div className="text-[10px] text-slate-400 dark:text-zinc-500">{local}</div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4">
          <PaginationBar
            page={pagination.page}
            limit={limit}
            total={pagination.total}
            totalPages={pagination.total_pages}
            loading={loading}
            itemLabel="events"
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
