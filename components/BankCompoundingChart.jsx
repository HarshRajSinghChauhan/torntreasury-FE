'use client';

import React, { useState, useMemo } from 'react';
import { formatCurrency, formatCompactCurrency } from '../lib/utils';
import {
  Landmark,
  TrendingUp,
  RefreshCw,
  RotateCcw,
  Sparkles,
  CalendarCheck2,
  AlertCircle,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
} from 'lucide-react';

const TERM_OPTIONS = [
  { key: 'auto', label: 'Auto' },
  { key: '1w', label: '1w' },
  { key: '2w', label: '2w' },
  { key: '1m', label: '1m' },
  { key: '2m', label: '2m' },
  { key: '3m', label: '3m' },
];

const DAY_SEC = 86400;

function formatShortDate(unixSec) {
  const dt = new Date(unixSec * 1000);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
}

function buildLinePath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)}`;
  }
  return d;
}

/**
 * Exact client-side mirror of Torn bank rollover compounding.
 * contributionMode:
 *   - 'none': pure interest compounding ($0 added)
 *   - 'once': adds weeklyContribution ONCE when the current investment matures / rolls into next week
 *   - 'recurring': adds weeklyContribution * (termDays / 7) at every rollover
 */
function runCompoundingSimulation({
  nowSec,
  activeInvestment,
  currentBankBalance,
  termDays,
  rolloverTermRatePct,
  weeklyContribution = 0,
  contributionMode = 'none',
  bankCap = 2000000000,
  horizonDays = 90,
}) {
  const horizonEndTs = nowSec + horizonDays * DAY_SEC;
  const rolloverRate = Math.max(0, rolloverTermRatePct) / 100;
  const baseContribution = Math.max(0, weeklyContribution);

  let startBalance = Math.max(0, parseFloat(currentBankBalance) || 0);
  let initialPrincipal = startBalance;
  let firstMaturityTs = nowSec + termDays * DAY_SEC;
  let firstMaturityPayout = Math.min(bankCap, startBalance) * (1 + rolloverRate);

  if (activeInvestment) {
    initialPrincipal = parseFloat(activeInvestment.principal) || 0;
    firstMaturityPayout =
      parseFloat(activeInvestment.total_at_maturity) ||
      initialPrincipal + (parseFloat(activeInvestment.expected_profit) || 0);
    startBalance = parseFloat(activeInvestment.current_estimated_total) || initialPrincipal;
    firstMaturityTs = Math.max(
      nowSec,
      parseInt(activeInvestment.maturity_timestamp, 10) || nowSec + termDays * DAY_SEC
    );
  }

  let bankPrincipal = Math.min(bankCap, startBalance);
  let overflowCash = Math.max(0, startBalance - bankCap);
  let cumulativeInterest = 0;
  let cumulativeContributions = 0;
  let capHitTs = bankPrincipal >= bankCap && bankCap > 0 ? nowSec : null;

  const schedule = [];
  const anchors = [
    {
      timestamp: nowSec,
      bank_balance: bankPrincipal,
      overflow_cash: overflowCash,
      total_balance: bankPrincipal + overflowCash,
      cumulative_interest: 0,
      cumulative_contributions: 0,
      rollover_index: 0,
      event_label: 'Today',
    },
  ];

  let cycleStartTs = nowSec;
  let cycleEndTs = firstMaturityTs;
  let isFirstCycle = true;
  let cycleIdx = 0;
  let firstDepositTs = firstMaturityTs;

  while (cycleIdx < 30 && cycleStartTs < horizonEndTs) {
    cycleIdx += 1;
    let openingBank;
    let displayedInterest;
    let grossMatured;
    let rateUsed;

    if (isFirstCycle && activeInvestment) {
      openingBank = initialPrincipal;
      displayedInterest = Math.max(0, firstMaturityPayout - initialPrincipal);
      const remainingProfit = Math.max(0, firstMaturityPayout - startBalance);
      grossMatured = firstMaturityPayout;
      rateUsed = parseFloat(activeInvestment.interest_rate) || rolloverTermRatePct;
      cumulativeInterest += remainingProfit;
      isFirstCycle = false;
    } else {
      openingBank = bankPrincipal;
      displayedInterest = openingBank * rolloverRate;
      grossMatured = openingBank + displayedInterest;
      rateUsed = rolloverTermRatePct;
      cumulativeInterest += displayedInterest;
    }

    let contributionAdded = 0;
    if (contributionMode === 'once' && cycleIdx === 1) {
      contributionAdded = baseContribution;
      firstDepositTs = cycleEndTs;
    } else if (contributionMode === 'recurring') {
      contributionAdded = baseContribution * (termDays / 7);
      if (cycleIdx === 1) firstDepositTs = cycleEndTs;
    }

    // Keep exact maturity anchor BEFORE deposit so the jump on next-week deposit is crystal clear
    if (contributionAdded > 0) {
      anchors.push({
        timestamp: Math.max(cycleStartTs, cycleEndTs - 1),
        bank_balance: Math.min(bankCap, grossMatured),
        overflow_cash: overflowCash + Math.max(0, grossMatured - bankCap),
        total_balance: grossMatured + overflowCash,
        cumulative_interest: cumulativeInterest,
        cumulative_contributions: cumulativeContributions,
        rollover_index: cycleIdx,
        event_label: `Maturity #${cycleIdx}`,
      });
    }

    const nextRaw = grossMatured + contributionAdded;
    const newBank = Math.min(bankCap, nextRaw);
    overflowCash += Math.max(0, nextRaw - bankCap);
    cumulativeContributions += contributionAdded;
    if (capHitTs === null && newBank >= bankCap && bankCap > 0) {
      capHitTs = cycleEndTs;
    }

    schedule.push({
      cycle: cycleIdx,
      date_label: formatShortDate(cycleEndTs),
      maturity_ts: cycleEndTs,
      opening_principal: Math.round(openingBank),
      rate_pct: rateUsed,
      interest_earned: Math.round(displayedInterest),
      contribution_added: Math.round(contributionAdded),
      closing_bank: Math.round(newBank),
      overflow_cash: Math.round(overflowCash),
      total_balance: Math.round(newBank + overflowCash),
      is_active_cycle: cycleIdx === 1 && Boolean(activeInvestment),
    });

    bankPrincipal = newBank;
    anchors.push({
      timestamp: cycleEndTs,
      bank_balance: bankPrincipal,
      overflow_cash: overflowCash,
      total_balance: bankPrincipal + overflowCash,
      cumulative_interest: cumulativeInterest,
      cumulative_contributions: cumulativeContributions,
      rollover_index: cycleIdx,
      event_label: contributionAdded > 0 ? `Rollover #${cycleIdx} (+save)` : `Rollover #${cycleIdx}`,
    });

    cycleStartTs = cycleEndTs;
    cycleEndTs = cycleStartTs + termDays * DAY_SEC;
    if (cycleStartTs > horizonEndTs + termDays * DAY_SEC) break;
  }

  const sampleAtTs = (targetTs) => {
    if (anchors.length === 1 || targetTs <= anchors[0].timestamp) return anchors[0];
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (targetTs >= a.timestamp && targetTs <= b.timestamp) {
        const span = Math.max(1, b.timestamp - a.timestamp);
        const ratio = Math.min(1, Math.max(0, (targetTs - a.timestamp) / span));
        const bv = a.bank_balance + (b.bank_balance - a.bank_balance) * ratio;
        const ov = a.overflow_cash + (b.overflow_cash - a.overflow_cash) * ratio;
        const ci = a.cumulative_interest + (b.cumulative_interest - a.cumulative_interest) * ratio;
        const cc = a.cumulative_contributions + (b.cumulative_contributions - a.cumulative_contributions) * ratio;
        return {
          timestamp: targetTs,
          bank_balance: bv,
          overflow_cash: ov,
          total_balance: bv + ov,
          cumulative_interest: ci,
          cumulative_contributions: cc,
          rollover_index: b.rollover_index,
        };
      }
    }
    return anchors[anchors.length - 1];
  };

  const stepDays = horizonDays <= 14 ? 1 : horizonDays <= 30 ? 2 : 3;
  const series = [];
  for (let d = 0; d <= horizonDays; d += stepDays) {
    const ts = nowSec + d * DAY_SEC;
    series.push({
      day: d,
      label: d === 0 ? 'Today' : formatShortDate(ts),
      ...sampleAtTs(ts),
    });
  }
  if (series[series.length - 1]?.day !== horizonDays) {
    const ts = nowSec + horizonDays * DAY_SEC;
    series.push({
      day: horizonDays,
      label: formatShortDate(ts),
      ...sampleAtTs(ts),
    });
  }

  return {
    starting_balance: startBalance,
    first_deposit_ts: firstDepositTs,
    first_maturity_ts: firstMaturityTs,
    first_maturity_payout: firstMaturityPayout,
    cap_hit_ts: capHitTs,
    milestones: {
      month_1: { ...sampleAtTs(nowSec + 30 * DAY_SEC), date_label: formatShortDate(nowSec + 30 * DAY_SEC) },
      month_2: { ...sampleAtTs(nowSec + 60 * DAY_SEC), date_label: formatShortDate(nowSec + 60 * DAY_SEC) },
      month_3: { ...sampleAtTs(nowSec + 90 * DAY_SEC), date_label: formatShortDate(nowSec + 90 * DAY_SEC) },
    },
    series,
    anchors,
    rollover_schedule: schedule,
  };
}

/**
 * Computes a clean standalone 1-term growth curve starting directly from the current investment principal.
 */
function buildSingleTermSeries({ nowSec, principal, termDays, termRatePct, bankCap }) {
  const capped = Math.min(bankCap, Math.max(0, principal));
  const overflow = Math.max(0, principal - bankCap);
  const totalProfit = capped * (Math.max(0, termRatePct) / 100);
  const steps = Math.min(12, Math.max(7, Math.round(termDays <= 14 ? termDays : 10)));
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps;
    const day = Math.round(termDays * ratio * 10) / 10;
    const ts = nowSec + termDays * ratio * DAY_SEC;
    const earned = totalProfit * ratio;
    points.push({
      idx: i,
      day,
      label: i === 0 ? 'Start' : formatShortDate(ts),
      principal: capped + overflow,
      projected: capped + overflow + earned,
      profit: earned,
    });
  }
  return {
    start_value: capped + overflow,
    end_value: capped + overflow + totalProfit,
    profit: totalProfit,
    points,
  };
}

function getRateSourceLabel(source) {
  switch (source) {
    case 'live_torn_api':
      return 'Auto: Torn Live Rates + Merits';
    case 'bank_vault_active':
      return 'Auto: Bank & Vault Active Rate';
    case 'bank_vault_history':
      return 'Auto: Last Bank Investment Rate';
    default:
      return 'Default Estimate';
  }
}

export function BankCompoundingChart({
  data,
  weeklyGoal = 0,
  avgWeeklySaved = 0,
  onUpdateSettings,
  onRefreshRates,
}) {
  const compounding = data?.compounding;
  const settings = data?.settings;
  const generatedAt = data?.generated_at || Math.floor(Date.now() / 1000);

  const [refreshingRates, setRefreshingRates] = useState(false);
  const [rateNotice, setRateNotice] = useState('');
  const [showSchedule, setShowSchedule] = useState(false);

  // Chart 1 toggles & hover
  const [termChartSpan, setTermChartSpan] = useState('term'); // 'term' (1x selected term) | '90d' (compounded 3 months)
  const [hoveredC1, setHoveredC1] = useState(null);

  // Chart 2 toggles & hover
  const [depositMode, setDepositMode] = useState('once'); // 'once' (next week) | 'recurring' (every week)
  const [reinvestSource, setReinvestSource] = useState('goal'); // 'goal' | 'avg' | 'custom'
  const [customReinvest, setCustomReinvest] = useState('');
  const [hoveredC2, setHoveredC2] = useState(null);

  // Shared Term & Rate Controls (auto-synced by default)
  const [termChoice, setTermChoice] = useState(null);
  const [manualRatePct, setManualRatePct] = useState('');

  const rateInfo = compounding?.rate_info;
  const activeTermKey =
    termChoice && termChoice !== 'auto'
      ? termChoice
      : termChoice === 'auto'
      ? rateInfo?.active_term_key || '1w'
      : compounding?.selected_term_key || rateInfo?.active_term_key || '1w';

  const termMeta = rateInfo?.terms?.[activeTermKey] || {
    key: '1w',
    label: '1 Week',
    short_label: '1w',
    days: 7,
    term_rate_pct: 1.2,
    effective_apr_pct: 62.57,
    source: 'default_estimate',
  };
  const isManualRate = manualRatePct !== '' && !isNaN(parseFloat(manualRatePct));
  const effectiveTermRatePct = isManualRate ? Math.max(0, parseFloat(manualRatePct)) : termMeta.term_rate_pct;

  const budgetedSavingAmount = useMemo(() => {
    if (reinvestSource === 'avg') return Math.max(0, avgWeeklySaved || 0);
    if (reinvestSource === 'custom') return Math.max(0, parseFloat(customReinvest) || 0);
    return Math.max(0, weeklyGoal || 0);
  }, [reinvestSource, avgWeeklySaved, customReinvest, weeklyGoal]);

  const bankCap = rateInfo?.bank_cap || 2000000000;
  const currentInvPrincipal = compounding?.active_investment
    ? parseFloat(compounding.active_investment.principal) || 0
    : parseFloat(compounding?.current_bank_balance) || 0;

  // Standalone 1-term growth (for Chart 1 "This Term" view)
  const singleTermData = useMemo(() => {
    if (!compounding) return null;
    return buildSingleTermSeries({
      nowSec: generatedAt,
      principal: currentInvPrincipal,
      termDays: termMeta.days,
      termRatePct: effectiveTermRatePct,
      bankCap,
    });
  }, [compounding, generatedAt, currentInvPrincipal, termMeta.days, effectiveTermRatePct, bankCap]);

  // 90-day Interest Only simulation (baseline for Chart 1 "3 Months" & Chart 2 dashed line)
  const interestOnlySim = useMemo(() => {
    if (!compounding) return null;
    return runCompoundingSimulation({
      nowSec: generatedAt,
      activeInvestment: compounding.active_investment,
      currentBankBalance: compounding.current_bank_balance,
      termDays: termMeta.days,
      rolloverTermRatePct: effectiveTermRatePct,
      weeklyContribution: 0,
      contributionMode: 'none',
      bankCap,
      horizonDays: Math.max(90, termMeta.days),
    });
  }, [compounding, generatedAt, termMeta.days, effectiveTermRatePct, bankCap]);

  // 90-day With Budgeted Saving simulation (Chart 2 solid comparison line)
  const withSavingSim = useMemo(() => {
    if (!compounding) return null;
    return runCompoundingSimulation({
      nowSec: generatedAt,
      activeInvestment: compounding.active_investment,
      currentBankBalance: compounding.current_bank_balance,
      termDays: termMeta.days,
      rolloverTermRatePct: effectiveTermRatePct,
      weeklyContribution: budgetedSavingAmount,
      contributionMode: budgetedSavingAmount > 0 ? depositMode : 'none',
      bankCap,
      horizonDays: 90,
    });
  }, [compounding, generatedAt, termMeta.days, effectiveTermRatePct, budgetedSavingAmount, depositMode, bankCap]);

  if (!compounding || !singleTermData || !interestOnlySim || !withSavingSim) {
    return (
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 animate-pulse border-blue-200/70 dark:border-blue-500/20">
        <div className="h-6 w-56 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4" />
        <div className="h-64 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl" />
      </div>
    );
  }

  const handleRefreshRates = async () => {
    if (refreshingRates || !onRefreshRates) return;
    setRefreshingRates(true);
    setRateNotice('');
    try {
      const res = await onRefreshRates();
      setRateNotice(res?.message || 'Rates checked.');
      setTimeout(() => setRateNotice(''), 5000);
    } finally {
      setRefreshingRates(false);
    }
  };

  const handleTermClick = async (key) => {
    setTermChoice(key);
    setManualRatePct('');
    setHoveredC1(null);
    setHoveredC2(null);
    if (onUpdateSettings && key !== settings?.bank_term_preference) {
      await onUpdateSettings({ bank_term_preference: key }).catch(() => null);
    }
  };

  const handleResetAuto = () => {
    setManualRatePct('');
    setTermChoice('auto');
    setReinvestSource('goal');
    setDepositMode('once');
    setCustomReinvest('');
    setHoveredC1(null);
    setHoveredC2(null);
  };

  // ==================== CHART 1: Current Investment vs Growth in Selected Term ====================
  const c1Points = termChartSpan === 'term'
    ? singleTermData.points.map((pt) => ({
        label: pt.label,
        subLabel: pt.day === 0 ? 'Now' : `Day ${Math.round(pt.day)}`,
        baseline: pt.principal,
        growth: pt.projected,
        profit: pt.profit,
      }))
    : interestOnlySim.series.map((pt) => ({
        label: pt.label,
        subLabel: pt.day === 0 ? 'Today' : `+${pt.day}d`,
        baseline: interestOnlySim.starting_balance,
        growth: pt.total_balance,
        profit: pt.cumulative_interest,
      }));

  const c1AllVals = c1Points.flatMap((p) => [p.baseline, p.growth]);
  const c1MinRaw = Math.min(...c1AllVals);
  const c1MaxRaw = Math.max(...c1AllVals);
  const c1SpanRaw = Math.max(10000, c1MaxRaw - c1MinRaw);
  const c1YMin = Math.max(0, c1MinRaw - c1SpanRaw * 0.2);
  const c1YMax = c1MaxRaw + c1SpanRaw * 0.28;
  const c1YSpan = Math.max(1, c1YMax - c1YMin);

  const svgW = 580;
  const svgH = 260;
  const padL = 62;
  const padR = 26;
  const padT = 32;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  const c1X = (i) => (c1Points.length > 1 ? padL + (i / (c1Points.length - 1)) * plotW : padL + plotW / 2);
  const c1Y = (v) => padT + plotH - ((v - c1YMin) / c1YSpan) * plotH;

  const c1BaselinePts = c1Points.map((p, i) => ({ x: c1X(i), y: c1Y(p.baseline) }));
  const c1GrowthPts = c1Points.map((p, i) => ({ x: c1X(i), y: c1Y(p.growth) }));
  const c1GrowthPath = buildLinePath(c1GrowthPts);
  const c1BasePath = buildLinePath(c1BaselinePts);
  const c1AreaPath = c1GrowthPts.length > 1
    ? `${c1GrowthPath} L ${c1GrowthPts[c1GrowthPts.length - 1].x.toFixed(1)},${c1Y(c1Points[0].baseline).toFixed(1)} L ${c1GrowthPts[0].x.toFixed(1)},${c1Y(c1Points[0].baseline).toFixed(1)} Z`
    : '';
  const c1Active = hoveredC1 !== null && c1Points[hoveredC1] ? c1Points[hoveredC1] : c1Points[c1Points.length - 1];

  // ==================== CHART 2: Current Investment vs + Budgeted Saving Next Week ====================
  // Build unified series directly over the exact 90-day timeline using matching anchor timestamps
  const c2BaseSeries = interestOnlySim.series;
  const c2Points = c2BaseSeries.map((pt, i) => {
    const withPt = withSavingSim.series[i] || pt;
    return {
      day: pt.day,
      label: pt.label,
      timestamp: pt.timestamp,
      baseTotal: pt.total_balance,
      saveTotal: withPt.total_balance,
      extraTotal: withPt.total_balance - pt.total_balance,
      baseProfit: pt.cumulative_interest,
      saveProfit: withPt.cumulative_interest,
      extraInterest: withPt.cumulative_interest - pt.cumulative_interest,
      contributions: withPt.cumulative_contributions,
      overflow: withPt.overflow_cash,
    };
  });

  // Find index closest to the next-week deposit date
  const depositTs = withSavingSim.first_deposit_ts;
  const c2DepositIdx = c2Points.reduce((best, p, i) => {
    return Math.abs(p.timestamp - depositTs) < Math.abs(c2Points[best].timestamp - depositTs) ? i : best;
  }, 0);
  const c2M1Idx = c2Points.findIndex((p) => p.day >= 30);
  const c2M2Idx = c2Points.findIndex((p) => p.day >= 60);
  const c2M3Idx = c2Points.length - 1;

  const c2AllVals = c2Points.flatMap((p) => [p.baseTotal, p.saveTotal]);
  const c2MinRaw = Math.min(...c2AllVals);
  const c2MaxRaw = Math.max(...c2AllVals);
  const c2SpanRaw = Math.max(10000, c2MaxRaw - c2MinRaw);
  const c2YMin = Math.max(0, c2MinRaw - c2SpanRaw * 0.16);
  const c2ShowCap = c2MaxRaw >= bankCap * 0.55;
  const c2YMax = c2ShowCap ? Math.max(c2MaxRaw + c2SpanRaw * 0.24, bankCap * 1.04) : c2MaxRaw + c2SpanRaw * 0.26;
  const c2YSpan = Math.max(1, c2YMax - c2YMin);

  const c2X = (i) => (c2Points.length > 1 ? padL + (i / (c2Points.length - 1)) * plotW : padL + plotW / 2);
  const c2Y = (v) => padT + plotH - ((v - c2YMin) / c2YSpan) * plotH;

  const c2BasePts = c2Points.map((p, i) => ({ x: c2X(i), y: c2Y(p.baseTotal) }));
  const c2SavePts = c2Points.map((p, i) => ({ x: c2X(i), y: c2Y(p.saveTotal) }));
  const c2BasePath = buildLinePath(c2BasePts);
  const c2SavePath = buildLinePath(c2SavePts);
  // Shaded gain band between the 2 lines
  const c2BandPath = c2SavePts.length > 1 && c2BasePts.length > 1
    ? `${c2SavePath} ${[...c2BasePts].reverse().map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} Z`
    : '';
  const c2Active = hoveredC2 !== null && c2Points[hoveredC2]
    ? c2Points[hoveredC2]
    : (c2Points[c2M2Idx >= 0 ? c2M2Idx : c2M3Idx] || c2Points[c2Points.length - 1]);

  const c2Diff2M = withSavingSim.milestones.month_2.total_balance - interestOnlySim.milestones.month_2.total_balance;
  const c2ExtraInterest2M = withSavingSim.milestones.month_2.cumulative_interest - interestOnlySim.milestones.month_2.cumulative_interest;

  const isModified = isManualRate || (termChoice && termChoice !== 'auto') || reinvestSource !== 'goal' || depositMode !== 'once';

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 shadow-xl relative overflow-hidden transition-all border-blue-200/80 dark:border-blue-500/20 space-y-4 sm:space-y-5">
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-500/[0.09] dark:bg-blue-500/[0.11] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 left-1/4 w-72 h-72 bg-violet-500/[0.06] dark:bg-violet-500/[0.07] rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.07]">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 shadow-sm mt-0.5 sm:mt-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5 sm:gap-2 flex-wrap leading-snug">
                <span>City Bank Compound Forecast</span>
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/25">
                  {isManualRate
                    ? `What-If: +${effectiveTermRatePct.toFixed(2)}%/${termMeta.short_label || termMeta.key}`
                    : `+${effectiveTermRatePct.toFixed(2)}% / ${termMeta.label}`}
                </span>
              </h1>
              <p className="hidden sm:flex text-xs text-slate-500 dark:text-zinc-400 mt-0.5 items-center gap-2 flex-wrap">
                <span>{getRateSourceLabel(rateInfo?.primary_source)}</span>
                <span>&bull;</span>
                <span className="font-mono text-[11px]">
                  Merits: {rateInfo?.bank_merits ?? 0}/10
                  {rateInfo?.has_tci_stock ? ' · TCI +10%' : ''}
                  {` · APR ${termMeta.effective_apr_pct?.toFixed(2) ?? '0'}%`}
                </span>
              </p>
            </div>
          </div>
          <p className="sm:hidden text-[11px] text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 flex-wrap leading-relaxed">
            <span>{getRateSourceLabel(rateInfo?.primary_source)}</span>
            <span>&bull;</span>
            <span className="font-mono">
              Merits: {rateInfo?.bank_merits ?? 0}/10
              {rateInfo?.has_tci_stock ? ' · TCI +10%' : ''}
              {` · APR ${termMeta.effective_apr_pct?.toFixed(2) ?? '0'}%`}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
          {isModified && (
            <button
              type="button"
              onClick={handleResetAuto}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 border border-amber-200 dark:border-amber-500/25 text-amber-700 dark:text-amber-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Auto
            </button>
          )}
          <button
            type="button"
            onClick={handleRefreshRates}
            disabled={refreshingRates}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshingRates ? 'animate-spin' : ''}`} />
            {refreshingRates ? 'Refreshing...' : 'Refresh Rates'}
          </button>
        </div>
      </div>

      {rateNotice && (
        <div className="relative px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 text-xs font-mono text-blue-700 dark:text-blue-300">
          {rateNotice}
        </div>
      )}

      {/* 4 Milestone KPI Cards */}
      <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Current Investment</span>
            <Landmark className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          </div>
          <div className="text-[13px] sm:text-base xl:text-[17px] font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums truncate">
            {formatCurrency(currentInvPrincipal)}
          </div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block mt-1 tabular-nums truncate">
            {compounding.active_investment
              ? `Next payout: ${formatCompactCurrency(compounding.active_investment.total_at_maturity)}`
              : 'Synced from Bank & Vault'}
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-cyan-50/60 dark:bg-[#0c1926]/80 border border-cyan-200/80 dark:border-cyan-500/20 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 font-medium truncate">Selected Term ({termMeta.short_label || termMeta.key})</span>
            <CalendarCheck2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
          </div>
          <div className="text-[13px] sm:text-base xl:text-[17px] font-mono font-bold text-cyan-700 dark:text-cyan-300 mt-1.5 tabular-nums truncate">
            {formatCurrency(singleTermData.end_value)}
          </div>
          <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 block mt-1 tabular-nums truncate">
            +{formatCompactCurrency(singleTermData.profit)} (+{effectiveTermRatePct.toFixed(2)}%)
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-emerald-50/60 dark:bg-[#0c1c20]/80 border border-emerald-200/80 dark:border-emerald-500/20 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 font-medium truncate">Est. in 1 Month (30d)</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="text-[13px] sm:text-base xl:text-[17px] font-mono font-bold text-emerald-700 dark:text-emerald-300 mt-1.5 tabular-nums truncate">
            {formatCurrency(withSavingSim.milestones.month_1.total_balance)}
          </div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 block mt-1 tabular-nums truncate">
            Base: {formatCompactCurrency(interestOnlySim.milestones.month_1.total_balance)}
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-violet-50/50 dark:bg-[#141326]/80 border border-violet-200/80 dark:border-violet-500/20 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 font-medium truncate">Est. in 2 Months (60d)</span>
            <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
          </div>
          <div className="text-[13px] sm:text-base xl:text-[17px] font-mono font-bold text-violet-700 dark:text-violet-300 mt-1.5 tabular-nums truncate">
            {formatCurrency(withSavingSim.milestones.month_2.total_balance)}
          </div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 block mt-1 tabular-nums truncate">
            Base: {formatCompactCurrency(interestOnlySim.milestones.month_2.total_balance)}
            {c2Diff2M > 0 && ` (+${formatCompactCurrency(c2Diff2M)})`}
          </span>
        </div>
      </div>

      {/* Shared Controls Bar */}
      <div className="relative p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#090d16]/80 border border-slate-200/80 dark:border-white/[0.07] space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 flex items-center gap-1 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Term:
            </span>
            <div className="grid grid-cols-3 sm:inline-flex items-center gap-0.5 bg-white dark:bg-zinc-950/80 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-xl text-[11px] font-mono w-full sm:w-auto">
              {TERM_OPTIONS.map((opt) => {
                const selected = (termChoice ?? settings?.bank_term_preference ?? 'auto') === opt.key;
                const optRate = opt.key !== 'auto' ? rateInfo?.terms?.[opt.key]?.term_rate_pct : null;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleTermClick(opt.key)}
                    title={optRate ? `${opt.label}: +${optRate.toFixed(2)}% per term` : 'Follow active Bank & Vault term'}
                    className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg transition-all whitespace-nowrap text-center ${
                      selected
                        ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/25'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                    }`}
                  >
                    {opt.label}
                    {optRate !== null && selected && (
                      <span className="ml-1 text-[9px] opacity-80">({optRate.toFixed(2)}%)</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 text-[11px] font-mono w-full lg:w-auto">
            <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 text-slate-500 dark:text-zinc-400">
              <span>Budgeted Saving:</span>
              <select
                value={reinvestSource}
                onChange={(e) => {
                  const next = e.target.value;
                  setReinvestSource(next);
                  if (next === 'custom' && customReinvest === '') {
                    setCustomReinvest(String(Math.round(weeklyGoal || 5000000)));
                  }
                }}
                className="w-full sm:w-auto px-2.5 py-1.5 sm:py-1 rounded-lg glass-input text-base sm:text-[11px] text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="goal">Planned Bank Y ({formatCompactCurrency(weeklyGoal)})</option>
                <option value="avg">4-Wk Avg ({formatCompactCurrency(avgWeeklySaved)})</option>
                <option value="custom">Custom...</option>
              </select>
            </label>

            {reinvestSource === 'custom' && (
              <input
                type="number"
                min="0"
                step="1"
                value={customReinvest}
                onChange={(e) => setCustomReinvest(e.target.value)}
                placeholder="$ amount"
                className="w-full sm:w-28 px-2.5 py-1.5 sm:py-1 rounded-lg glass-input text-base sm:text-[11px] text-slate-900 dark:text-white focus:outline-none"
              />
            )}

            <label className="flex items-center justify-between sm:justify-start gap-1.5 text-slate-500 dark:text-zinc-400" title="Leave blank to auto-use Bank & Vault / live Torn rate">
              <span>Rate %/{termMeta.short_label || termMeta.key}:</span>
              <input
                type="number"
                min="0"
                step="any"
                value={manualRatePct}
                onChange={(e) => setManualRatePct(e.target.value)}
                placeholder={termMeta.term_rate_pct.toFixed(2)}
                className="w-24 sm:w-20 px-2.5 py-1.5 sm:py-1 rounded-lg glass-input text-base sm:text-[11px] text-slate-900 dark:text-white focus:outline-none"
              />
            </label>
          </div>
        </div>

        {rateInfo?.primary_source !== 'live_torn_api' && !isManualRate && (
          <p className="text-[10px] font-mono text-amber-700/90 dark:text-amber-300/80">
            Using active Bank &amp; Vault APR scaled across terms. Click <strong>Refresh Rates</strong> to pull Torn&apos;s real live 1w–3m rates.
          </p>
        )}
      </div>

      {/* ==================== TWO COMPARISON LINE CHARTS ==================== */}
      <div className="relative grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
        {/* CHART 1: Current Investment vs Growth in Selected Term */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-slate-50/75 dark:bg-[#090d16]/80 border border-cyan-200/70 dark:border-cyan-500/20 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
                1. Current Investment vs. Term Growth
              </h2>
              <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                {termChartSpan === 'term'
                  ? `${termMeta.label} (+${effectiveTermRatePct.toFixed(2)}%): +${formatCurrency(singleTermData.profit)} profit`
                  : `Compounding across 3 months @ +${effectiveTermRatePct.toFixed(2)}%/${termMeta.short_label || termMeta.key}`}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:inline-flex items-center gap-0.5 bg-white dark:bg-zinc-950/80 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg text-[10px] font-mono w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => { setTermChartSpan('term'); setHoveredC1(null); }}
                className={`px-2 py-1.5 sm:py-1 rounded-md transition-all whitespace-nowrap text-center ${
                  termChartSpan === 'term'
                    ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold border border-cyan-500/25'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                This Term ({termMeta.short_label || termMeta.key})
              </button>
              <button
                type="button"
                onClick={() => { setTermChartSpan('90d'); setHoveredC1(null); }}
                className={`px-2 py-1.5 sm:py-1 rounded-md transition-all whitespace-nowrap text-center ${
                  termChartSpan === '90d'
                    ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/25'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                3 Months
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-600 dark:text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-dashed border-slate-400 dark:border-zinc-500 inline-block" />
                Current ({formatCompactCurrency(c1Points[0]?.baseline || 0)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-cyan-500 inline-block" />
                Projected Growth
              </span>
            </div>
            <span className="sm:hidden text-slate-400 dark:text-zinc-500">Swipe ↔</span>
          </div>

          <div className="w-full overflow-x-auto pb-1">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[420px] sm:min-w-0 h-auto select-none"
              role="img"
              aria-label="Current investment versus growth in selected bank term line chart"
            >
              <defs>
                <linearGradient id="c1GrowthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {yTicks.map((t, i) => {
                const y = padT + plotH * (1 - t);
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
                    <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-slate-400 dark:fill-zinc-500 text-[10px] font-mono">
                      {formatCompactCurrency(c1YMin + c1YSpan * t)}
                    </text>
                  </g>
                );
              })}

              {/* Shaded profit zone above current investment */}
              {c1AreaPath && <path d={c1AreaPath} fill="url(#c1GrowthFill)" />}

              {/* Baseline: Current Investment */}
              {c1BasePath && (
                <path
                  d={c1BasePath}
                  fill="none"
                  className="stroke-slate-400 dark:stroke-zinc-500"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
              )}

              {/* Growth Line */}
              {c1GrowthPath && (
                <path
                  d={c1GrowthPath}
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Start, Mid, End Dots + Labels */}
              {[0, Math.floor((c1Points.length - 1) / 2), c1Points.length - 1]
                .filter((v, idx, arr) => arr.indexOf(v) === idx)
                .map((i) => {
                  const pt = c1Points[i];
                  if (!pt) return null;
                  const x = c1X(i);
                  const y = c1Y(pt.growth);
                  const isStart = i === 0;
                  const isEnd = i === c1Points.length - 1;
                  return (
                    <g key={`c1d-${i}`}>
                      <circle cx={x} cy={y} r={isEnd ? 5 : 4} fill={isStart ? '#64748b' : '#06b6d4'} className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                      <text
                        x={isStart ? x + 6 : isEnd ? x - 4 : x}
                        y={Math.max(padT + 10, y - 10)}
                        textAnchor={isStart ? 'start' : isEnd ? 'end' : 'middle'}
                        className="fill-cyan-700 dark:fill-cyan-300 text-[10px] font-mono font-bold"
                      >
                        {formatCompactCurrency(pt.growth)}
                      </text>
                      <text
                        x={x}
                        y={svgH - 12}
                        textAnchor={isStart ? 'start' : isEnd ? 'end' : 'middle'}
                        className="fill-slate-500 dark:fill-zinc-400 text-[10px] font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}

              {hoveredC1 !== null && c1Points[hoveredC1] && (
                <>
                  <line x1={c1X(hoveredC1)} x2={c1X(hoveredC1)} y1={padT} y2={padT + plotH} stroke="#06b6d4" strokeOpacity="0.5" strokeDasharray="3 3" />
                  <circle cx={c1X(hoveredC1)} cy={c1Y(c1Points[hoveredC1].growth)} r="5" fill="#06b6d4" className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                </>
              )}

              {c1Points.map((_, i) => {
                const w = c1Points.length > 1 ? plotW / (c1Points.length - 1) : plotW;
                return (
                  <rect
                    key={`c1h-${i}`}
                    x={c1X(i) - w / 2}
                    y={padT}
                    width={w}
                    height={plotH + 20}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredC1(i)}
                    onMouseLeave={() => setHoveredC1(null)}
                    onClick={() => setHoveredC1(i)}
                  />
                );
              })}
            </svg>
          </div>

          {c1Active && (
            <div className="px-3 py-2 rounded-xl bg-white/90 dark:bg-[#0c1220]/90 border border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-white">
                {c1Active.label} <span className="text-slate-400 dark:text-zinc-500 font-normal">({c1Active.subLabel})</span>
              </span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <span className="text-slate-500 dark:text-zinc-400">Base: {formatCurrency(c1Active.baseline)}</span>
                <span className="text-cyan-700 dark:text-cyan-300 font-bold">Value: {formatCurrency(c1Active.growth)}</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">+{formatCurrency(c1Active.profit)}</span>
              </div>
            </div>
          )}
        </div>

        {/* CHART 2: Current Investment vs + Budgeted Saving Put Into Bank Next Week */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-slate-50/75 dark:bg-[#090d16]/80 border border-violet-200/70 dark:border-violet-500/20 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                2. Current Investment vs. + Budgeted Saving
              </h2>
              <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1 flex-wrap">
                {budgetedSavingAmount > 0 ? (
                  <>
                    <ArrowUpRight className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>
                      +{formatCurrency(c2Diff2M)} more in 2m
                      {c2ExtraInterest2M > 0 && ` (+${formatCompactCurrency(c2ExtraInterest2M)} extra int)`}
                    </span>
                  </>
                ) : (
                  'Set a weekly saving goal or custom amount to compare'
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:inline-flex items-center gap-0.5 bg-white dark:bg-zinc-950/80 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg text-[10px] font-mono w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => { setDepositMode('once'); setHoveredC2(null); }}
                className={`px-2 py-1.5 sm:py-1 rounded-md transition-all whitespace-nowrap text-center ${
                  depositMode === 'once'
                    ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 font-semibold border border-violet-500/25'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                Next Week (1×)
              </button>
              <button
                type="button"
                onClick={() => { setDepositMode('recurring'); setHoveredC2(null); }}
                className={`px-2 py-1.5 sm:py-1 rounded-md transition-all whitespace-nowrap text-center ${
                  depositMode === 'recurring'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                Every Week
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-600 dark:text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-dashed border-cyan-500 inline-block" />
                Current Only
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-violet-500 inline-block" />
                + {formatCompactCurrency(budgetedSavingAmount)} {depositMode === 'once' ? 'Next Wk' : '/ Wk'}
              </span>
              {c2ShowCap && (
                <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <span className="w-3 h-0 border-t-2 border-dotted border-amber-500 inline-block" />
                  Cap {formatCompactCurrency(bankCap)}
                </span>
              )}
            </div>
            <span className="sm:hidden text-slate-400 dark:text-zinc-500">Swipe ↔</span>
          </div>

          <div className="w-full overflow-x-auto pb-1">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[420px] sm:min-w-0 h-auto select-none"
              role="img"
              aria-label="Current investment versus budgeted saving deposited into bank next week line chart"
            >
              <defs>
                <linearGradient id="c2GainBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.30" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.06" />
                </linearGradient>
              </defs>

              {yTicks.map((t, i) => {
                const y = padT + plotH * (1 - t);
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
                    <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-slate-400 dark:fill-zinc-500 text-[10px] font-mono">
                      {formatCompactCurrency(c2YMin + c2YSpan * t)}
                    </text>
                  </g>
                );
              })}

              {/* Bank Cap Reference Line ($2B / $3B) */}
              {c2ShowCap && (
                <g>
                  <line x1={padL} x2={svgW - padR} y1={c2Y(bankCap)} y2={c2Y(bankCap)} stroke="#f59e0b" strokeDasharray="3 4" strokeWidth="1.5" />
                  <text x={svgW - padR - 4} y={Math.max(padT + 10, c2Y(bankCap) - 5)} textAnchor="end" className="fill-amber-600 dark:fill-amber-400 text-[9px] font-mono font-semibold">
                    Max Cap: {formatCompactCurrency(bankCap)}
                  </text>
                </g>
              )}

              {/* Next Week Deposit Guide */}
              {budgetedSavingAmount > 0 && c2DepositIdx > 0 && (
                <g>
                  <line
                    x1={c2X(c2DepositIdx)}
                    x2={c2X(c2DepositIdx)}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="#8b5cf6"
                    strokeOpacity="0.45"
                    strokeDasharray="3 3"
                  />
                  <text x={c2X(c2DepositIdx)} y={padT - 10} textAnchor="middle" fill="#8b5cf6" className="text-[9.5px] font-mono font-bold">
                    {depositMode === 'once' ? 'DEPOSIT' : 'START'}
                  </text>
                </g>
              )}

              {/* Shaded difference band */}
              {budgetedSavingAmount > 0 && c2BandPath && (
                <path d={c2BandPath} fill="url(#c2GainBand)" />
              )}

              {/* Baseline: Current Investment Only */}
              {c2BasePath && (
                <path
                  d={c2BasePath}
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                />
              )}

              {/* Comparison: + Budgeted Saving */}
              {budgetedSavingAmount > 0 && c2SavePath && (
                <path
                  d={c2SavePath}
                  fill="none"
                  stroke="#8b5cf6"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Milestone markers: Today, +1M, +2M, +3M */}
              {[0, c2M1Idx, c2M2Idx, c2M3Idx]
                .filter((v, idx, arr) => v >= 0 && arr.indexOf(v) === idx)
                .map((i) => {
                  const pt = c2Points[i];
                  if (!pt) return null;
                  const x = c2X(i);
                  const isStart = i === 0;
                  const isEnd = i === c2Points.length - 1;
                  const anchor = isStart ? 'start' : isEnd ? 'end' : 'middle';
                  return (
                    <g key={`c2m-${i}`}>
                      <circle cx={x} cy={c2Y(pt.baseTotal)} r="3.5" fill="#06b6d4" className="stroke-white dark:stroke-[#090d16]" strokeWidth="1.5" />
                      {budgetedSavingAmount > 0 && i > 0 && (
                        <>
                          <circle cx={x} cy={c2Y(pt.saveTotal)} r="4.2" fill="#8b5cf6" className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                          <text
                            x={isEnd ? x - 4 : x}
                            y={Math.max(padT + 10, c2Y(pt.saveTotal) - 9)}
                            textAnchor={anchor}
                            className="fill-violet-700 dark:fill-violet-300 text-[9.5px] font-mono font-bold"
                          >
                            {formatCompactCurrency(pt.saveTotal)}
                          </text>
                        </>
                      )}
                      {budgetedSavingAmount > 0 && i > 0 && Math.abs(c2Y(pt.baseTotal) - c2Y(pt.saveTotal)) > 20 && (
                        <text
                          x={isEnd ? x - 4 : x}
                          y={Math.min(padT + plotH - 5, c2Y(pt.baseTotal) + 14)}
                          textAnchor={anchor}
                          className="fill-cyan-700 dark:fill-cyan-300 text-[9px] font-mono"
                        >
                          {formatCompactCurrency(pt.baseTotal)}
                        </text>
                      )}
                      <text
                        x={x}
                        y={svgH - 12}
                        textAnchor={anchor}
                        className="fill-slate-500 dark:fill-zinc-400 text-[10px] font-mono"
                      >
                        {pt.day === 0 ? 'Today' : `+${Math.round(pt.day / 30)}M`}
                      </text>
                    </g>
                  );
                })}

              {hoveredC2 !== null && c2Points[hoveredC2] && (
                <>
                  <line x1={c2X(hoveredC2)} x2={c2X(hoveredC2)} y1={padT} y2={padT + plotH} stroke="#8b5cf6" strokeOpacity="0.5" strokeDasharray="3 3" />
                  <circle cx={c2X(hoveredC2)} cy={c2Y(c2Points[hoveredC2].baseTotal)} r="4" fill="#06b6d4" className="stroke-white dark:stroke-[#090d16]" strokeWidth="1.5" />
                  {budgetedSavingAmount > 0 && (
                    <circle cx={c2X(hoveredC2)} cy={c2Y(c2Points[hoveredC2].saveTotal)} r="5" fill="#8b5cf6" className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                  )}
                </>
              )}

              {c2Points.map((_, i) => {
                const w = c2Points.length > 1 ? plotW / (c2Points.length - 1) : plotW;
                return (
                  <rect
                    key={`c2h-${i}`}
                    x={c2X(i) - w / 2}
                    y={padT}
                    width={w}
                    height={plotH + 20}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredC2(i)}
                    onMouseLeave={() => setHoveredC2(null)}
                    onClick={() => setHoveredC2(i)}
                  />
                );
              })}
            </svg>
          </div>

          {c2Active && (
            <div className="px-3 py-2 rounded-xl bg-white/90 dark:bg-[#0c1220]/90 border border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-white">
                {c2Active.label} {c2Active.day > 0 ? <span className="text-slate-400 dark:text-zinc-500 font-normal">(+{c2Active.day}d)</span> : null}
              </span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <span className="text-cyan-700 dark:text-cyan-300">Only: {formatCurrency(c2Active.baseTotal)}</span>
                {budgetedSavingAmount > 0 && (
                  <>
                    <span className="text-violet-700 dark:text-violet-300 font-bold">
                      W/ Save: {formatCurrency(c2Active.saveTotal)}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      +{formatCompactCurrency(c2Active.extraTotal)}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bank Cap Notice */}
      {(interestOnlySim.cap_hit_ts || (budgetedSavingAmount > 0 && withSavingSim.cap_hit_ts)) && (
        <div className="relative flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-xs font-mono text-amber-800 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Projected to hit Torn&apos;s <strong>{formatCurrency(bankCap)}</strong> City Bank cap around{' '}
            <strong>{formatShortDate(budgetedSavingAmount > 0 && withSavingSim.cap_hit_ts ? withSavingSim.cap_hit_ts : interestOnlySim.cap_hit_ts)}</strong>.
            Excess cash is tracked separately as overflow.
          </span>
        </div>
      )}

      {/* Collapsible Rollover Schedule Table */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowSchedule((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-slate-100/80 hover:bg-slate-200/70 dark:bg-white/[0.04] dark:hover:bg-white/[0.07] border border-slate-200/80 dark:border-white/[0.07] text-xs font-mono text-slate-700 dark:text-zinc-200 text-left transition-colors"
        >
          <span>
            Exact Rollover Schedule ({withSavingSim.rollover_schedule.length} cycles &bull;{' '}
            {budgetedSavingAmount > 0
              ? (depositMode === 'once'
                ? `+${formatCompactCurrency(budgetedSavingAmount)} next week`
                : `+${formatCompactCurrency(budgetedSavingAmount)}/wk`)
              : 'interest only'})
          </span>
          {showSchedule ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
        </button>

        {showSchedule && (
          <>
            {/* Mobile Cards View — Rollover Schedule */}
            <div className="mt-2.5 space-y-2 md:hidden">
              {withSavingSim.rollover_schedule.map((row) => (
                <div
                  key={row.cycle}
                  className={`p-3.5 rounded-2xl border font-mono text-xs space-y-2 tabular-nums ${
                    row.is_active_cycle
                      ? 'bg-blue-50/70 dark:bg-blue-500/[0.08] border-blue-200 dark:border-blue-500/30'
                      : 'bg-white/70 dark:bg-[#090d16]/75 border-slate-200/80 dark:border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">Cycle #{row.cycle}</span>
                      {row.is_active_cycle && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-300">Active</span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      Matures {row.date_label} &bull; <span className="text-blue-600 dark:text-blue-400">+{row.rate_pct.toFixed(2)}%</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 block">Opening Bank</span>
                      <span className="text-slate-800 dark:text-zinc-200">{formatCurrency(row.opening_principal)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 block">Closing Total</span>
                      <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(row.total_balance)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px]">
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Int: +{formatCurrency(row.interest_earned)}
                    </span>
                    <span className="text-violet-600 dark:text-violet-300">
                      Saved: {row.contribution_added > 0 ? `+${formatCurrency(row.contribution_added)}` : '$0'}
                    </span>
                  </div>

                  {row.overflow_cash > 0 && (
                    <div className="text-[10px] text-amber-600 dark:text-amber-400">
                      Overflow cash: {formatCurrency(row.overflow_cash)}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table — Rollover Schedule */}
            <div className="hidden md:block mt-2.5 rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/60 dark:bg-[#090d16]/60 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[660px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/[0.07] text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 bg-slate-50/80 dark:bg-white/[0.02]">
                    <th className="py-2.5 px-4">Cycle</th>
                    <th className="py-2.5 px-3">Maturity</th>
                    <th className="py-2.5 px-3 text-right">Opening Bank</th>
                    <th className="py-2.5 px-3 text-right">Rate</th>
                    <th className="py-2.5 px-3 text-right">Interest</th>
                    <th className="py-2.5 px-3 text-right">Saved Added</th>
                    <th className="py-2.5 px-4 text-right">Closing Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05] text-xs font-mono tabular-nums">
                  {withSavingSim.rollover_schedule.map((row) => (
                    <tr key={row.cycle} className={row.is_active_cycle ? 'bg-blue-50/50 dark:bg-blue-500/[0.06]' : ''}>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-zinc-300">
                        #{row.cycle}
                        {row.is_active_cycle && (
                          <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-300">Active</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-zinc-400">{row.date_label}</td>
                      <td className="py-2.5 px-3 text-right text-slate-800 dark:text-zinc-200">{formatCurrency(row.opening_principal)}</td>
                      <td className="py-2.5 px-3 text-right text-blue-600 dark:text-blue-400">+{row.rate_pct.toFixed(2)}%</td>
                      <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400 font-semibold">+{formatCurrency(row.interest_earned)}</td>
                      <td className="py-2.5 px-3 text-right text-violet-600 dark:text-violet-300">
                        {row.contribution_added > 0 ? `+${formatCurrency(row.contribution_added)}` : '$0'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                        {formatCurrency(row.total_balance)}
                        {row.overflow_cash > 0 && (
                          <span className="block text-[9px] text-amber-600 dark:text-amber-400 font-normal">
                            ({formatCompactCurrency(row.overflow_cash)} overflow)
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
