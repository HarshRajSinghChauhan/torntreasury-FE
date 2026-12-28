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
  Clock,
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

function buildBandPath(topPts, bottomPts) {
  if (topPts.length < 2 || bottomPts.length !== topPts.length) return '';
  const top = buildLinePath(topPts);
  const rev = [...bottomPts].reverse().map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return `${top} ${rev} Z`;
}

function buildAreaToYPath(pts, baselineY) {
  if (pts.length < 2) return '';
  const line = buildLinePath(pts);
  const yStr = baselineY.toFixed(1);
  return `${line} L ${pts[pts.length - 1].x.toFixed(1)},${yStr} L ${pts[0].x.toFixed(1)},${yStr} Z`;
}

function computeYBounds(values, bankCap, { topPadRatio = 0.24, bottomPadRatio = 0.16 } = {}) {
  const valid = values.filter((v) => Number.isFinite(v));
  const minRaw = valid.length ? Math.min(...valid) : 0;
  const maxRaw = valid.length ? Math.max(...valid) : 10000;
  const spanRaw = Math.max(10000, maxRaw - minRaw);
  const yMin = Math.max(0, minRaw - spanRaw * bottomPadRatio);
  const showCap = bankCap > 0 && maxRaw >= bankCap * 0.85 && yMin <= bankCap;
  const yMax = showCap
    ? Math.max(maxRaw + spanRaw * topPadRatio, bankCap * 1.04)
    : maxRaw + spanRaw * topPadRatio;
  const ySpan = Math.max(1, yMax - yMin);
  return { minRaw, maxRaw, yMin, yMax, ySpan, showCap };
}

function SvgYAxisGrid({ yTicks, padL, padT, svgW, padR, plotH, bounds }) {
  return yTicks.map((t, i) => {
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
          {formatCompactCurrency(bounds.yMin + bounds.ySpan * t)}
        </text>
      </g>
    );
  });
}

function SvgOverflowLayer({ prefix, hasOverflow, overflowPath, capY, padL, padT, plotW, plotH, showCap, svgW, padR, bankCap, capText }) {
  const safeCapY = Math.min(padT + plotH, Math.max(padT, capY));
  const clipHeight = Math.max(0, safeCapY - padT);
  return (
    <>
      {hasOverflow && overflowPath && clipHeight > 0 && (
        <g clipPath={`url(#${prefix}OverflowClip)`}>
          <path d={overflowPath} fill={`url(#${prefix}OverflowHatch)`} />
        </g>
      )}
      {showCap && capY >= padT && capY <= padT + plotH && (
        <g>
          <line x1={padL} x2={svgW - padR} y1={capY} y2={capY} stroke="#f59e0b" strokeDasharray="3 4" strokeWidth="1.5" />
          <text x={svgW - padR - 4} y={Math.max(padT + 10, capY - 5)} textAnchor="end" className="fill-amber-600 dark:fill-amber-400 text-[9px] font-mono font-semibold">
            Max Cap: {formatCompactCurrency(bankCap)}{capText ? ` (${capText})` : ''}
          </text>
        </g>
      )}
    </>
  );
}

function ForecastReadoutBadges({ node, budgetedSavingAmount, totalLabel = 'Total' }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
      <span className="text-cyan-700 dark:text-cyan-300">Only: {formatCurrency(node.baseTotal)}</span>
      {budgetedSavingAmount > 0 && (
        <>
          <span className="text-indigo-600 dark:text-indigo-300">
            Saved: +{formatCompactCurrency(node.savedDeposits)}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
            Extra Int: +{formatCompactCurrency(node.extraInterest)}
          </span>
          <span className="text-violet-700 dark:text-violet-300 font-bold">
            {totalLabel}: {formatCurrency(node.saveTotal)}
          </span>
        </>
      )}
      {node.overflowCash > 0 && (
        <span className="text-amber-600 dark:text-amber-400 font-semibold">
          Overflow: {formatCompactCurrency(node.overflowCash)}
        </span>
      )}
    </div>
  );
}

function SvgOverflowDefs({ prefix, hasOverflow, capY, padL, padT, plotW, plotH }) {
  const clipHeight = Math.min(plotH, Math.max(0, capY - padT));
  return (
    <>
      <pattern id={`${prefix}OverflowHatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="8" fill="#f59e0b" fillOpacity="0.18" />
        <line x1="0" y1="0" x2="0" y2="8" stroke="#f59e0b" strokeOpacity="0.48" strokeWidth="2.5" />
      </pattern>
      {hasOverflow && clipHeight > 0 && (
        <clipPath id={`${prefix}OverflowClip`}>
          <rect x={padL} y={padT} width={plotW} height={clipHeight} />
        </clipPath>
      )}
    </>
  );
}

function buildHitSlices(nodes, minX, maxX) {
  if (!nodes.length) return [];
  const totalW = Math.max(1, maxX - minX);
  if (nodes.length === 1) {
    return [{ idx: 0, x: minX, w: totalW }];
  }
  return nodes.map((node, idx) => {
    const left = idx === 0 ? minX : (nodes[idx - 1].x + node.x) / 2;
    const right = idx === nodes.length - 1 ? maxX : (node.x + nodes[idx + 1].x) / 2;
    return {
      idx,
      x: Math.max(minX, left),
      w: Math.max(2, right - left),
    };
  });
}

function shouldShowCycleLabel(idx, total) {
  if (total <= 6) return true;
  if (idx === 0 || idx === total - 1) return true;
  const stride = total <= 10 ? 2 : 3;
  return idx % stride === 0;
}

/**
 * Exact client-side mirror of Torn bank rollover compounding with discrete cycle steps.
 * contributionMode:
 *   - 'none': pure interest compounding ($0 added)
 *   - 'once': adds weeklyContribution ONCE when the current investment matures / rolls into next cycle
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

  if (activeInvestment && parseFloat(activeInvestment.principal) > 0) {
    initialPrincipal = parseFloat(activeInvestment.principal) || 0;
    firstMaturityPayout =
      parseFloat(activeInvestment.total_at_maturity) ||
      initialPrincipal + (parseFloat(activeInvestment.expected_profit) || 0);
    // Start from the active cycle's principal so Today -> Cycle #1 step shows full cycle payout cleanly
    startBalance = initialPrincipal;
    firstMaturityTs = Math.max(
      nowSec + 1,
      parseInt(activeInvestment.maturity_timestamp, 10) || nowSec + termDays * DAY_SEC
    );
  }

  let bankPrincipal = Math.min(bankCap, startBalance);
  let overflowCash = Math.max(0, startBalance - bankCap);
  let cumulativeInterest = 0;
  let cumulativeContributions = 0;
  let capHitTs = bankPrincipal >= bankCap && bankCap > 0 ? nowSec : null;

  const schedule = [];
  const stepPoints = [
    {
      timestamp: nowSec,
      day: 0,
      label: 'Today',
      bank_balance: bankPrincipal,
      overflow_cash: overflowCash,
      total_balance: bankPrincipal + overflowCash,
      cumulative_interest: 0,
      cumulative_contributions: 0,
      cycle: 0,
      interest_earned: 0,
      contribution_added: 0,
      isCorner: false,
      isCycle: false,
      isNode: true,
    },
  ];

  let cycleStartTs = nowSec;
  let cycleEndTs = firstMaturityTs;
  let isFirstCycle = true;
  let cycleIdx = 0;
  let firstDepositTs = firstMaturityTs;

  while (cycleIdx < 30 && cycleStartTs < horizonEndTs) {
    cycleIdx += 1;
    const preBank = bankPrincipal;
    const preOverflow = overflowCash;
    const preTotal = preBank + preOverflow;
    const preInterest = cumulativeInterest;
    const preContributions = cumulativeContributions;

    let openingBank;
    let displayedInterest;
    let grossMatured;
    let rateUsed;

    if (isFirstCycle && activeInvestment && parseFloat(activeInvestment.principal) > 0) {
      openingBank = bankPrincipal;
      displayedInterest = Math.max(0, firstMaturityPayout - openingBank);
      grossMatured = Math.max(openingBank, firstMaturityPayout);
      rateUsed = parseFloat(activeInvestment.interest_rate) || rolloverTermRatePct;
      cumulativeInterest += displayedInterest;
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

    if (cycleEndTs <= horizonEndTs) {
      const dayAtStep = (cycleEndTs - nowSec) / DAY_SEC;
      // Pre-step corner holds locked term balance flat right up to rollover maturity
      stepPoints.push({
        timestamp: cycleEndTs,
        day: dayAtStep,
        label: formatShortDate(cycleEndTs),
        bank_balance: preBank,
        overflow_cash: preOverflow,
        total_balance: preTotal,
        cumulative_interest: preInterest,
        cumulative_contributions: preContributions,
        cycle: cycleIdx - 1,
        interest_earned: 0,
        contribution_added: 0,
        isCorner: true,
        isCycle: false,
        isNode: false,
      });

      // Post-step node records discrete jump at rollover (#cycleIdx)
      stepPoints.push({
        timestamp: cycleEndTs,
        day: dayAtStep,
        label: formatShortDate(cycleEndTs),
        bank_balance: bankPrincipal,
        overflow_cash: overflowCash,
        total_balance: bankPrincipal + overflowCash,
        cumulative_interest: cumulativeInterest,
        cumulative_contributions: cumulativeContributions,
        cycle: cycleIdx,
        interest_earned: displayedInterest,
        contribution_added: contributionAdded,
        isCorner: false,
        isCycle: true,
        isNode: true,
      });
    }

    cycleStartTs = cycleEndTs;
    cycleEndTs = cycleStartTs + termDays * DAY_SEC;
    if (cycleStartTs > horizonEndTs + termDays * DAY_SEC) break;
  }

  // Extend the final step flat out to horizonEndTs (+90d / +horizonDays)
  const lastStep = stepPoints[stepPoints.length - 1];
  if (lastStep && lastStep.timestamp < horizonEndTs) {
    stepPoints.push({
      ...lastStep,
      timestamp: horizonEndTs,
      day: horizonDays,
      label: formatShortDate(horizonEndTs),
      interest_earned: 0,
      contribution_added: 0,
      isCorner: false,
      isCycle: false,
      isHorizonEnd: true,
      isNode: true,
    });
  }

  const sampleStepAtTs = (targetTs) => {
    let matched = stepPoints[0];
    for (let i = 0; i < stepPoints.length; i++) {
      const pt = stepPoints[i];
      if (pt.timestamp <= targetTs) {
        if (!pt.isCorner || pt.timestamp < targetTs || i === 0) {
          matched = pt;
        }
      } else {
        break;
      }
    }
    return {
      ...matched,
      timestamp: targetTs,
    };
  };

  return {
    starting_balance: startBalance,
    first_deposit_ts: firstDepositTs,
    first_maturity_ts: firstMaturityTs,
    first_maturity_payout: firstMaturityPayout,
    cap_hit_ts: capHitTs,
    horizon_days: horizonDays,
    milestones: {
      month_1: { ...sampleStepAtTs(nowSec + 30 * DAY_SEC), date_label: formatShortDate(nowSec + 30 * DAY_SEC) },
      month_2: { ...sampleStepAtTs(nowSec + 60 * DAY_SEC), date_label: formatShortDate(nowSec + 60 * DAY_SEC) },
      month_3: { ...sampleStepAtTs(nowSec + 90 * DAY_SEC), date_label: formatShortDate(nowSec + 90 * DAY_SEC) },
    },
    stepPoints,
    sampleStepAtTs,
    rollover_schedule: schedule,
  };
}

/**
 * Aligns two step-exact simulations (Interest Only vs With Saving) so every step edge
 * shares identical timestamps and separates Saved Deposits, Extra Interest, and Overflow.
 */
function buildAlignedStepComparison(baseSim, saveSim) {
  const keys = [];
  const seen = new Set();

  const collect = (pts) => {
    for (const pt of pts) {
      const key = `${pt.timestamp}:${pt.isCorner ? 1 : 0}`;
      if (!seen.has(key)) {
        seen.add(key);
        keys.push({ timestamp: pt.timestamp, isCorner: Boolean(pt.isCorner) });
      }
    }
  };

  collect(baseSim.stepPoints);
  collect(saveSim.stepPoints);

  keys.sort((a, b) => {
    if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
    return (a.isCorner ? 0 : 1) - (b.isCorner ? 0 : 1);
  });

  const findState = (pts, timestamp, isCorner) => {
    // Exact corner/post match first, else latest post-step state before timestamp
    const exact = pts.find((p) => p.timestamp === timestamp && Boolean(p.isCorner) === isCorner);
    if (exact) return exact;
    let latest = pts[0];
    for (const p of pts) {
      if (p.timestamp < timestamp || (p.timestamp === timestamp && !p.isCorner)) {
        latest = p;
      }
    }
    return latest;
  };

  const stepPoints = keys.map(({ timestamp, isCorner }) => {
    const b = findState(baseSim.stepPoints, timestamp, isCorner);
    const s = findState(saveSim.stepPoints, timestamp, isCorner);
    const savedDeposits = s.cumulative_contributions || 0;
    const depositsOnlyTotal = b.total_balance + savedDeposits;
    const extraInterest = Math.max(0, (s.cumulative_interest || 0) - (b.cumulative_interest || 0));

    return {
      timestamp,
      day: s.day,
      label: s.label,
      isCorner,
      isCycle: !isCorner && (Boolean(s.isCycle) || Boolean(b.isCycle)),
      isHorizonEnd: !isCorner && (Boolean(s.isHorizonEnd) || Boolean(b.isHorizonEnd)),
      isNode: !isCorner && (Boolean(s.isNode) || Boolean(b.isNode)),
      cycle: Math.max(s.cycle || 0, b.cycle || 0),
      baseTotal: b.total_balance,
      baseBank: b.bank_balance,
      baseOverflow: b.overflow_cash,
      depositsOnlyTotal,
      savedDeposits,
      extraInterest,
      saveTotal: s.total_balance,
      saveBank: s.bank_balance,
      overflowCash: s.overflow_cash,
      extraTotal: s.total_balance - b.total_balance,
      cycleInterest: s.interest_earned || 0,
      cycleDeposit: s.contribution_added || 0,
    };
  });

  const nodes = stepPoints.filter((p) => p.isNode);
  const cycles = nodes.filter((p) => p.isCycle);
  return { stepPoints, nodes, cycles };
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

  // Full Timeline hover
  const [hoveredTimeline, setHoveredTimeline] = useState(null);

  // Chart 1 toggles & hover
  const [termChartSpan, setTermChartSpan] = useState('term'); // 'term' (1x selected term) | '90d' (compounded 3 months steps)
  const [hoveredC1, setHoveredC1] = useState(null);

  // Chart 2 toggles & hover
  const [depositMode, setDepositMode] = useState('once'); // 'once' (next cycle) | 'recurring' (every cycle)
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

  const horizonDays = Math.max(90, termMeta.days);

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

  // 90-day Interest Only simulation (step-exact baseline for Timeline, Chart 1 "3 Months", and Chart 2)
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
      horizonDays,
    });
  }, [compounding, generatedAt, termMeta.days, effectiveTermRatePct, bankCap, horizonDays]);

  // 90-day With Budgeted Saving simulation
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
      horizonDays,
    });
  }, [compounding, generatedAt, termMeta.days, effectiveTermRatePct, budgetedSavingAmount, depositMode, bankCap, horizonDays]);

  const alignedComparison = useMemo(() => {
    if (!interestOnlySim || !withSavingSim) return null;
    return buildAlignedStepComparison(interestOnlySim, withSavingSim);
  }, [interestOnlySim, withSavingSim]);

  const cleanHistorySeries = useMemo(() => {
    const raw = compounding?.history_series;
    if (!Array.isArray(raw)) return [];
    return raw
      .map((pt) => ({
        date: pt.date,
        timestamp: parseInt(pt.timestamp, 10) || 0,
        label: pt.label || formatShortDate(parseInt(pt.timestamp, 10) || 0),
        bank_balance: Math.max(0, parseFloat(pt.bank_balance) || 0),
      }))
      .filter((pt) => pt.timestamp > 0 && pt.timestamp <= generatedAt)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [compounding?.history_series, generatedAt]);

  if (!compounding || !singleTermData || !interestOnlySim || !withSavingSim || !alignedComparison) {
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
    setHoveredTimeline(null);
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
    setHoveredTimeline(null);
    setHoveredC1(null);
    setHoveredC2(null);
  };

  // ==================== FULL TIMELINE: Past 45d History + 90d Forecast ====================
  const tlW = 880;
  const tlH = 276;
  const tlPadL = 66;
  const tlPadR = 26;
  const tlPadT = 34;
  const tlPadB = 40;
  const tlPlotW = tlW - tlPadL - tlPadR;
  const tlPlotH = tlH - tlPadT - tlPadB;
  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  const horizonEndTs = generatedAt + horizonDays * DAY_SEC;
  const earliestHistTs = cleanHistorySeries.length > 0 ? cleanHistorySeries[0].timestamp : generatedAt;
  const tlMinTs =
    cleanHistorySeries.length >= 2
      ? Math.min(earliestHistTs, generatedAt - 7 * DAY_SEC)
      : cleanHistorySeries.length === 1
      ? Math.min(earliestHistTs - 3 * DAY_SEC, generatedAt - 14 * DAY_SEC)
      : generatedAt - 14 * DAY_SEC;
  const tlTimeSpan = Math.max(1, horizonEndTs - tlMinTs);
  const tlXForTs = (ts) => tlPadL + ((ts - tlMinTs) / tlTimeSpan) * tlPlotW;
  const tlTodayX = tlXForTs(generatedAt);

  const tlValues = [
    ...cleanHistorySeries.map((h) => h.bank_balance),
    ...alignedComparison.stepPoints.flatMap((p) => [p.baseTotal, p.saveTotal]),
  ];
  const tlBounds = computeYBounds(tlValues, bankCap, { topPadRatio: 0.24, bottomPadRatio: 0.16 });
  const tlY = (v) => tlPadT + tlPlotH - ((v - tlBounds.yMin) / tlBounds.ySpan) * tlPlotH;
  const tlCapY = tlY(bankCap);
  const tlHasOverflow = tlBounds.showCap && alignedComparison.stepPoints.some((p) => p.saveTotal > bankCap);

  const tlHistoryPts = cleanHistorySeries.map((h) => ({
    ...h,
    x: tlXForTs(h.timestamp),
    y: tlY(h.bank_balance),
  }));
  const tlHistoryLine = buildLinePath(tlHistoryPts);
  const tlHistoryArea = buildAreaToYPath(tlHistoryPts, tlPadT + tlPlotH);

  const tlBasePts = alignedComparison.stepPoints.map((p) => ({ x: tlXForTs(p.timestamp), y: tlY(p.baseTotal) }));
  const tlDepositPts = alignedComparison.stepPoints.map((p) => ({ x: tlXForTs(p.timestamp), y: tlY(p.depositsOnlyTotal) }));
  const tlSavePts = alignedComparison.stepPoints.map((p) => ({ x: tlXForTs(p.timestamp), y: tlY(p.saveTotal) }));

  const tlBaseLine = buildLinePath(tlBasePts);
  const tlDepositLine = buildLinePath(tlDepositPts);
  const tlSaveLine = buildLinePath(tlSavePts);
  const tlSavedBand = budgetedSavingAmount > 0 ? buildBandPath(tlDepositPts, tlBasePts) : '';
  const tlExtraInterestBand = budgetedSavingAmount > 0 ? buildBandPath(tlSavePts, tlDepositPts) : '';
  const tlOverflowArea = tlHasOverflow
    ? buildAreaToYPath(tlSavePts, Math.max(tlPadT + tlPlotH, tlCapY))
    : '';

  const tlCycleMarkers = alignedComparison.cycles.map((c) => ({
    ...c,
    x: tlXForTs(c.timestamp),
    yBase: tlY(c.baseTotal),
    ySave: tlY(c.saveTotal),
  }));

  // Build non-overlapping hover targets across Past History + Future Rollover Steps
  const tlHoverNodes = (() => {
    const raw = [
      ...cleanHistorySeries
        .filter((h) => tlXForTs(h.timestamp) < tlTodayX - 4)
        .map((h) => ({
          kind: 'history',
          timestamp: h.timestamp,
          x: tlXForTs(h.timestamp),
          label: h.label,
          subLabel: `${Math.max(1, Math.round((generatedAt - h.timestamp) / DAY_SEC))}d ago (Actual)`,
          bankBalance: h.bank_balance,
        })),
      ...alignedComparison.nodes.map((n) => ({
        kind: 'forecast',
        timestamp: n.timestamp,
        x: tlXForTs(n.timestamp),
        label: n.label,
        subLabel:
          n.day === 0
            ? 'Today (Forecast start)'
            : n.isCycle
            ? `Cycle #${n.cycle} (+${Math.round(n.day)}d)`
            : `+${Math.round(n.day)}d Horizon`,
        ...n,
      })),
    ].sort((a, b) => a.timestamp - b.timestamp);

    // Prevent micro-overlaps while preserving all forecast nodes
    const deduped = [];
    for (const item of raw) {
      const prev = deduped[deduped.length - 1];
      if (prev && Math.abs(item.x - prev.x) < 4) {
        if (item.kind === 'forecast' && prev.kind === 'history') {
          deduped[deduped.length - 1] = item;
        }
        continue;
      }
      deduped.push(item);
    }
    return deduped;
  })();

  const tlHoverSlices = buildHitSlices(tlHoverNodes, tlPadL, tlW - tlPadR);
  const tlActive =
    hoveredTimeline !== null && tlHoverNodes[hoveredTimeline]
      ? tlHoverNodes[hoveredTimeline]
      : tlHoverNodes[tlHoverNodes.length - 1];

  const histSpanDays =
    cleanHistorySeries.length >= 2
      ? Math.max(1, Math.round((generatedAt - cleanHistorySeries[0].timestamp) / DAY_SEC))
      : cleanHistorySeries.length;

  // ==================== CHART 1: Current Investment vs Growth in Selected Term ====================
  const svgW = 580;
  const svgH = 266;
  const padL = 62;
  const padR = 26;
  const padT = 32;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const isC1Steps = termChartSpan === '90d';
  const c1StepPts = isC1Steps
    ? interestOnlySim.stepPoints.map((pt) => ({
        timestamp: pt.timestamp,
        day: pt.day,
        label: pt.label,
        subLabel: pt.day === 0 ? 'Today' : pt.isCycle ? `Cycle #${pt.cycle} (+${Math.round(pt.day)}d)` : `+${Math.round(pt.day)}d`,
        baseline: interestOnlySim.starting_balance,
        growth: pt.total_balance,
        bankBalance: pt.bank_balance,
        overflow: pt.overflow_cash,
        profit: pt.cumulative_interest,
        isCorner: pt.isCorner,
        isCycle: pt.isCycle,
        isHorizonEnd: pt.isHorizonEnd,
        isNode: pt.isNode,
        cycle: pt.cycle,
      }))
    : singleTermData.points.map((pt, idx) => ({
        timestamp: generatedAt + pt.day * DAY_SEC,
        day: pt.day,
        label: pt.label,
        subLabel: pt.day === 0 ? 'Start' : `Day ${Math.round(pt.day)}`,
        baseline: pt.principal,
        growth: pt.projected,
        bankBalance: Math.min(bankCap, pt.principal),
        overflow: Math.max(0, pt.principal - bankCap),
        profit: pt.profit,
        isCorner: false,
        isCycle: idx === singleTermData.points.length - 1,
        isNode: true,
        cycle: idx === singleTermData.points.length - 1 ? 1 : 0,
      }));

  const c1Bounds = computeYBounds(
    c1StepPts.flatMap((p) => [p.baseline, p.growth]),
    bankCap,
    { topPadRatio: 0.28, bottomPadRatio: 0.20 }
  );
  const c1MaxDay = isC1Steps ? horizonDays : Math.max(1, termMeta.days);
  const c1X = (pt, idx) =>
    isC1Steps
      ? padL + (pt.day / c1MaxDay) * plotW
      : c1StepPts.length > 1
      ? padL + (idx / (c1StepPts.length - 1)) * plotW
      : padL + plotW / 2;
  const c1Y = (v) => padT + plotH - ((v - c1Bounds.yMin) / c1Bounds.ySpan) * plotH;
  const c1CapY = c1Y(bankCap);
  const c1HasOverflow = c1Bounds.showCap && c1StepPts.some((p) => p.growth > bankCap);

  const c1BasePts = c1StepPts.map((p, i) => ({ x: c1X(p, i), y: c1Y(p.baseline) }));
  const c1GrowthPts = c1StepPts.map((p, i) => ({ x: c1X(p, i), y: c1Y(p.growth) }));
  const c1BasePath = buildLinePath(c1BasePts);
  const c1GrowthPath = buildLinePath(c1GrowthPts);
  const c1AreaPath = buildBandPath(c1GrowthPts, c1BasePts);
  const c1OverflowPath = c1HasOverflow
    ? buildAreaToYPath(c1GrowthPts, Math.max(padT + plotH, c1CapY))
    : '';

  const c1Nodes = c1StepPts
    .map((p, i) => ({ ...p, x: c1X(p, i), y: c1Y(p.growth) }))
    .filter((p) => p.isNode);
  const c1Cycles = c1Nodes.filter((p) => p.isCycle);
  const c1Slices = buildHitSlices(c1Nodes, padL, svgW - padR);
  const c1Active = hoveredC1 !== null && c1Nodes[hoveredC1] ? c1Nodes[hoveredC1] : c1Nodes[c1Nodes.length - 1];

  // ==================== CHART 2: Current Investment vs + Budgeted Saving ====================
  const c2Values = alignedComparison.stepPoints.flatMap((p) => [p.baseTotal, p.saveTotal]);
  const c2Bounds = computeYBounds(c2Values, bankCap, { topPadRatio: 0.26, bottomPadRatio: 0.16 });
  const c2X = (day) => padL + (day / Math.max(1, horizonDays)) * plotW;
  const c2Y = (v) => padT + plotH - ((v - c2Bounds.yMin) / c2Bounds.ySpan) * plotH;
  const c2CapY = c2Y(bankCap);
  const c2HasOverflow = c2Bounds.showCap && alignedComparison.stepPoints.some((p) => p.saveTotal > bankCap);

  const c2BasePts = alignedComparison.stepPoints.map((p) => ({ x: c2X(p.day), y: c2Y(p.baseTotal) }));
  const c2DepositPts = alignedComparison.stepPoints.map((p) => ({ x: c2X(p.day), y: c2Y(p.depositsOnlyTotal) }));
  const c2SavePts = alignedComparison.stepPoints.map((p) => ({ x: c2X(p.day), y: c2Y(p.saveTotal) }));

  const c2BasePath = buildLinePath(c2BasePts);
  const c2DepositPath = buildLinePath(c2DepositPts);
  const c2SavePath = buildLinePath(c2SavePts);
  const c2SavedBandPath = budgetedSavingAmount > 0 ? buildBandPath(c2DepositPts, c2BasePts) : '';
  const c2ExtraInterestBandPath = budgetedSavingAmount > 0 ? buildBandPath(c2SavePts, c2DepositPts) : '';
  const c2OverflowPath = c2HasOverflow
    ? buildAreaToYPath(c2SavePts, Math.max(padT + plotH, c2CapY))
    : '';

  const c2Nodes = alignedComparison.nodes.map((n) => ({
    ...n,
    x: c2X(n.day),
    yBase: c2Y(n.baseTotal),
    ySave: c2Y(n.saveTotal),
  }));
  const c2Cycles = c2Nodes.filter((n) => n.isCycle);
  const c2Slices = buildHitSlices(c2Nodes, padL, svgW - padR);

  const c2DefaultNode =
    c2Nodes.find((n) => n.day >= 60) || c2Nodes[c2Nodes.length - 1];
  const c2Active = hoveredC2 !== null && c2Nodes[hoveredC2] ? c2Nodes[hoveredC2] : c2DefaultNode;

  const depositDay = Math.min(horizonDays, Math.max(0, (withSavingSim.first_deposit_ts - generatedAt) / DAY_SEC));
  const c2DepositX = c2X(depositDay);

  const c2EndSummary = alignedComparison.nodes[alignedComparison.nodes.length - 1];
  const c2Diff2M = withSavingSim.milestones.month_2.total_balance - interestOnlySim.milestones.month_2.total_balance;
  const c2ExtraInterest3M = c2EndSummary ? c2EndSummary.extraInterest : 0;
  const c2SavedDeposits3M = c2EndSummary ? c2EndSummary.savedDeposits : 0;

  const isModified =
    isManualRate || (termChoice && termChoice !== 'auto') || reinvestSource !== 'goal' || depositMode !== 'once';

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

      {/* ==================== HERO TIMELINE: Past 45d History + 90d Rollover Forecast ==================== */}
      <div className="relative rounded-2xl p-3.5 sm:p-4 bg-slate-50/75 dark:bg-[#090d16]/85 border border-blue-200/70 dark:border-blue-500/20 flex flex-col gap-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5 flex-wrap">
              <Clock className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>Bank Trajectory: Past {cleanHistorySeries.length > 0 ? `${histSpanDays}d` : '45d'} History &rarr; {horizonDays}d Rollover Forecast</span>
            </h2>
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
              {cleanHistorySeries.length > 0
                ? `${cleanHistorySeries.length} daily snapshot point${cleanHistorySeries.length === 1 ? '' : 's'} up to Today · ${alignedComparison.cycles.length} projected rollover cycle${alignedComparison.cycles.length === 1 ? '' : 's'} (${termMeta.short_label || termMeta.key})`
                : `No daily snapshots recorded yet (builds up to 45d over syncs) · Showing ${alignedComparison.cycles.length} rollover cycle${alignedComparison.cycles.length === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-mono shrink-0 flex-wrap">
            {budgetedSavingAmount > 0 ? (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 tabular-nums">
                +{horizonDays}d Gain: +{formatCompactCurrency(c2SavedDeposits3M)} saved &bull; +{formatCompactCurrency(c2ExtraInterest3M)} extra int
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25 tabular-nums">
                +{horizonDays}d Projected: {formatCompactCurrency(c2EndSummary?.baseTotal || 0)}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-600 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0 border-t-2 border-sky-500 inline-block" />
              Past History ({cleanHistorySeries.length}d)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0 border-t-2 border-dashed border-cyan-500 inline-block" />
              Current Only
            </span>
            {budgetedSavingAmount > 0 && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500/30 border border-indigo-400/60 inline-block" />
                  Saved Deposits
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-400/60 inline-block" />
                  Extra Interest
                </span>
              </>
            )}
            {tlBounds.showCap && (
              <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <span className="w-3 h-0 border-t-2 border-dotted border-amber-500 inline-block" />
                {tlHasOverflow ? `Overflow > ${formatCompactCurrency(bankCap)} Cap` : `Cap ${formatCompactCurrency(bankCap)}`}
              </span>
            )}
          </div>
          <span className="sm:hidden text-slate-400 dark:text-zinc-500">Swipe ↔</span>
        </div>

        <div className="w-full overflow-x-auto pb-1">
          <svg
            viewBox={`0 0 ${tlW} ${tlH}`}
            className="w-full min-w-[540px] sm:min-w-0 h-auto select-none"
            role="img"
            aria-label="Past 45 days bank balance history and 90 day rollover forecast line chart"
          >
            <defs>
              <linearGradient id="tlHistFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="tlSavedBandFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.09" />
              </linearGradient>
              <linearGradient id="tlInterestBandFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.16" />
              </linearGradient>
              <SvgOverflowDefs prefix="tl" hasOverflow={tlHasOverflow} capY={tlCapY} padL={tlPadL} padT={tlPadT} plotW={tlPlotW} plotH={tlPlotH} />
            </defs>

            {/* Distinct Past Zone Backdrop */}
            <rect
              x={tlPadL}
              y={tlPadT}
              width={Math.max(0, tlTodayX - tlPadL)}
              height={tlPlotH}
              className="fill-sky-500/[0.03] dark:fill-sky-400/[0.03]"
            />

            <SvgYAxisGrid yTicks={yTicks} padL={tlPadL} padT={tlPadT} svgW={tlW} padR={tlPadR} plotH={tlPlotH} bounds={tlBounds} />

            {/* Zone Labels */}
            <text x={tlPadL + 6} y={tlPadT + 12} className="fill-sky-600/80 dark:fill-sky-400/70 text-[9px] font-mono font-semibold uppercase tracking-wider">
              Past (Actual)
            </text>
            <text x={tlTodayX + 8} y={tlPadT + 12} className="fill-violet-600/80 dark:fill-violet-400/70 text-[9px] font-mono font-semibold uppercase tracking-wider">
              Forecast (Rollover Steps)
            </text>

            {/* Past History Curve */}
            {tlHistoryArea && <path d={tlHistoryArea} fill="url(#tlHistFill)" />}
            {tlHistoryLine && (
              <path
                d={tlHistoryLine}
                fill="none"
                stroke="#0ea5e9"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {tlHistoryPts.map((pt, i) => (
              <circle
                key={`tlhp-${i}`}
                cx={pt.x}
                cy={pt.y}
                r={i === tlHistoryPts.length - 1 ? 3.5 : 2}
                fill="#0ea5e9"
                className="opacity-85"
              />
            ))}

            {/* Forecast Bands (Saved Deposits + Extra Interest) */}
            {budgetedSavingAmount > 0 && tlSavedBand && <path d={tlSavedBand} fill="url(#tlSavedBandFill)" />}
            {budgetedSavingAmount > 0 && tlExtraInterestBand && <path d={tlExtraInterestBand} fill="url(#tlInterestBandFill)" />}

            <SvgOverflowLayer
              prefix="tl"
              hasOverflow={tlHasOverflow}
              overflowPath={tlOverflowArea}
              capY={tlCapY}
              padL={tlPadL}
              padT={tlPadT}
              plotW={tlPlotW}
              plotH={tlPlotH}
              showCap={tlBounds.showCap}
              svgW={tlW}
              padR={tlPadR}
              bankCap={bankCap}
              capText={tlHasOverflow ? 'Overflow = 0% int' : ''}
            />

            {/* TODAY Divider */}
            <g>
              <line x1={tlTodayX} x2={tlTodayX} y1={tlPadT} y2={tlPadT + tlPlotH} stroke="#64748b" strokeDasharray="4 3" strokeWidth="1.4" />
              <text x={tlTodayX} y={tlPadT - 10} textAnchor="middle" className="fill-slate-700 dark:fill-zinc-200 text-[9.5px] font-mono font-bold">
                TODAY
              </text>
            </g>

            {/* Forecast Step Lines */}
            {tlBaseLine && (
              <path
                d={tlBaseLine}
                fill="none"
                stroke="#06b6d4"
                strokeWidth="2.2"
                strokeDasharray="5 4"
                strokeLinejoin="miter"
              />
            )}
            {budgetedSavingAmount > 0 && tlDepositLine && (
              <path
                d={tlDepositLine}
                fill="none"
                stroke="#818cf8"
                strokeWidth="1.3"
                strokeDasharray="2 3"
                strokeOpacity="0.85"
              />
            )}
            {budgetedSavingAmount > 0 && tlSaveLine && (
              <path
                d={tlSaveLine}
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="2.6"
                strokeLinejoin="miter"
              />
            )}

            {/* Cycle Step Dots & Labels */}
            {tlCycleMarkers.map((c, idx) => (
              <g key={`tlc-${c.cycle}`}>
                <circle
                  cx={c.x}
                  cy={budgetedSavingAmount > 0 ? c.ySave : c.yBase}
                  r="3.4"
                  fill={budgetedSavingAmount > 0 ? '#8b5cf6' : '#06b6d4'}
                  className="stroke-white dark:stroke-[#090d16]"
                  strokeWidth="1.5"
                />
                {shouldShowCycleLabel(idx, tlCycleMarkers.length) && c.x - tlTodayX > 18 && (
                  <text
                    x={c.x}
                    y={Math.max(tlPadT + 22, (budgetedSavingAmount > 0 ? c.ySave : c.yBase) - 7)}
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-zinc-300 text-[8.5px] font-mono"
                  >
                    #{c.cycle}
                  </text>
                )}
              </g>
            ))}

            {/* X-Axis Key Date Anchors */}
            {[
              cleanHistorySeries.length > 0 && {
                x: tlXForTs(cleanHistorySeries[0].timestamp),
                text:
                  tlTodayX - tlXForTs(cleanHistorySeries[0].timestamp) > 62
                    ? `${cleanHistorySeries[0].label} (-${histSpanDays}d)`
                    : `-${histSpanDays}d`,
                anchor: 'start',
              },
              { x: tlTodayX, text: 'Today', anchor: 'middle' },
              { x: tlXForTs(generatedAt + 30 * DAY_SEC), text: '+1M', anchor: 'middle' },
              { x: tlXForTs(generatedAt + 60 * DAY_SEC), text: '+2M', anchor: 'middle' },
              { x: tlXForTs(horizonEndTs), text: `+${horizonDays}d`, anchor: 'end' },
            ]
              .filter(Boolean)
              .map((tk, i) => (
                <text
                  key={`tlxt-${i}`}
                  x={tk.x}
                  y={tlH - 12}
                  textAnchor={tk.anchor}
                  className="fill-slate-500 dark:fill-zinc-400 text-[10px] font-mono"
                >
                  {tk.text}
                </text>
              ))}

            {/* Hover Indicator */}
            {hoveredTimeline !== null && tlHoverNodes[hoveredTimeline] && (() => {
              const hn = tlHoverNodes[hoveredTimeline];
              return (
                <g>
                  <line x1={hn.x} x2={hn.x} y1={tlPadT} y2={tlPadT + tlPlotH} stroke={hn.kind === 'history' ? '#0ea5e9' : '#8b5cf6'} strokeOpacity="0.6" strokeDasharray="3 3" />
                  {hn.kind === 'history' ? (
                    <circle cx={hn.x} cy={tlY(hn.bankBalance)} r="5" fill="#0ea5e9" className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                  ) : (
                    <>
                      <circle cx={hn.x} cy={tlY(hn.baseTotal)} r="4" fill="#06b6d4" className="stroke-white dark:stroke-[#090d16]" strokeWidth="1.5" />
                      {budgetedSavingAmount > 0 && (
                        <circle cx={hn.x} cy={tlY(hn.saveTotal)} r="5" fill="#8b5cf6" className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                      )}
                    </>
                  )}
                </g>
              );
            })()}

            {/* Hit Rects */}
            {tlHoverSlices.map((sl) => (
              <rect
                key={`tlh-${sl.idx}`}
                x={sl.x}
                y={tlPadT}
                width={sl.w}
                height={tlPlotH + 20}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredTimeline(sl.idx)}
                onMouseLeave={() => setHoveredTimeline(null)}
                onClick={() => setHoveredTimeline(sl.idx)}
              />
            ))}
          </svg>
        </div>

        {tlActive && (
          <div className="px-3 py-2 rounded-xl bg-white/90 dark:bg-[#0c1220]/90 border border-slate-200/80 dark:border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 text-[11px] font-mono tabular-nums">
            <span className="font-semibold text-slate-900 dark:text-white">
              {tlActive.label}{' '}
              <span className="text-slate-400 dark:text-zinc-500 font-normal">({tlActive.subLabel})</span>
            </span>
            {tlActive.kind === 'history' ? (
              <span className="text-sky-600 dark:text-sky-400 font-bold">
                Actual Snapshot: {formatCurrency(tlActive.bankBalance)}
              </span>
            ) : (
              <ForecastReadoutBadges node={tlActive} budgetedSavingAmount={budgetedSavingAmount} totalLabel="Total" />
            )}
          </div>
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
                  : `${interestOnlySim.stepPoints.filter((p) => p.isCycle).length} rollover step(s) across ${horizonDays}d @ +${effectiveTermRatePct.toFixed(2)}%/${termMeta.short_label || termMeta.key}`}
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
                3 Months (Steps)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-600 dark:text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-dashed border-slate-400 dark:border-zinc-500 inline-block" />
                Current ({formatCompactCurrency(c1StepPts[0]?.baseline || 0)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-cyan-500 inline-block" />
                {isC1Steps ? 'Rollover Steps' : 'Projected Growth'}
              </span>
              {c1Bounds.showCap && (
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
              aria-label="Current investment versus growth in selected bank term line chart"
            >
              <defs>
                <linearGradient id="c1GrowthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.30" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.03" />
                </linearGradient>
                <SvgOverflowDefs prefix="c1" hasOverflow={c1HasOverflow} capY={c1CapY} padL={padL} padT={padT} plotW={plotW} plotH={plotH} />
              </defs>

              <SvgYAxisGrid yTicks={yTicks} padL={padL} padT={padT} svgW={svgW} padR={padR} plotH={plotH} bounds={c1Bounds} />

              {/* Shaded profit zone above current investment */}
              {c1AreaPath && <path d={c1AreaPath} fill="url(#c1GrowthFill)" />}

              <SvgOverflowLayer
                prefix="c1"
                hasOverflow={c1HasOverflow}
                overflowPath={c1OverflowPath}
                capY={c1CapY}
                padL={padL}
                padT={padT}
                plotW={plotW}
                plotH={plotH}
                showCap={c1Bounds.showCap}
                svgW={svgW}
                padR={padR}
                bankCap={bankCap}
                capText=""
              />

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
                  strokeWidth="2.6"
                  strokeLinecap={isC1Steps ? 'butt' : 'round'}
                  strokeLinejoin={isC1Steps ? 'miter' : 'round'}
                />
              )}

              {/* Cycle dots in 3 Months step view */}
              {isC1Steps &&
                c1Cycles.map((c, idx) => {
                  const endNodeX = c1Nodes[c1Nodes.length - 1]?.x ?? svgW - padR;
                  const nearEnd = endNodeX - c.x < 34;
                  return (
                    <g key={`c1cy-${c.cycle}`}>
                      <circle cx={c.x} cy={c.y} r="3.4" fill="#06b6d4" className="stroke-white dark:stroke-[#090d16]" strokeWidth="1.5" />
                      {shouldShowCycleLabel(idx, c1Cycles.length) && !nearEnd && (
                        <text x={c.x} y={Math.max(padT + 10, c.y - 8)} textAnchor="middle" className="fill-cyan-700 dark:fill-cyan-300 text-[8.5px] font-mono font-semibold">
                          #{c.cycle}
                        </text>
                      )}
                    </g>
                  );
                })}

              {/* Start, Mid, End Labels */}
              {[0, Math.floor((c1Nodes.length - 1) / 2), c1Nodes.length - 1]
                .filter((v, idx, arr) => arr.indexOf(v) === idx)
                .map((i) => {
                  const pt = c1Nodes[i];
                  if (!pt) return null;
                  const isStart = i === 0;
                  const isEnd = i === c1Nodes.length - 1;
                  const anchor = isStart ? 'start' : isEnd ? 'end' : 'middle';
                  return (
                    <g key={`c1d-${i}`}>
                      <circle cx={pt.x} cy={pt.y} r={isEnd ? 4.8 : 3.8} fill={isStart ? '#64748b' : '#06b6d4'} className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                      {(!isC1Steps || isStart || isEnd) && (
                        <text
                          x={isStart ? pt.x + 6 : isEnd ? pt.x - 4 : pt.x}
                          y={Math.max(padT + 10, pt.y - 11)}
                          textAnchor={anchor}
                          className="fill-cyan-700 dark:fill-cyan-300 text-[10px] font-mono font-bold"
                        >
                          {formatCompactCurrency(pt.growth)}
                        </text>
                      )}
                      <text
                        x={pt.x}
                        y={svgH - 12}
                        textAnchor={anchor}
                        className="fill-slate-500 dark:fill-zinc-400 text-[10px] font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}

              {hoveredC1 !== null && c1Nodes[hoveredC1] && (
                <>
                  <line x1={c1Nodes[hoveredC1].x} x2={c1Nodes[hoveredC1].x} y1={padT} y2={padT + plotH} stroke="#06b6d4" strokeOpacity="0.5" strokeDasharray="3 3" />
                  <circle cx={c1Nodes[hoveredC1].x} cy={c1Nodes[hoveredC1].y} r="5" fill="#06b6d4" className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                </>
              )}

              {c1Slices.map((sl) => (
                <rect
                  key={`c1h-${sl.idx}`}
                  x={sl.x}
                  y={padT}
                  width={sl.w}
                  height={plotH + 20}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredC1(sl.idx)}
                  onMouseLeave={() => setHoveredC1(null)}
                  onClick={() => setHoveredC1(sl.idx)}
                />
              ))}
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
                {c1Active.overflow > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                    Overflow: {formatCompactCurrency(c1Active.overflow)}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* CHART 2: Current Investment vs + Budgeted Saving (Separated Layers + Overflow) */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-slate-50/75 dark:bg-[#090d16]/80 border border-violet-200/70 dark:border-violet-500/20 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                2. Saved Deposits vs. Extra Interest vs. Cap
              </h2>
              <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1 flex-wrap">
                {budgetedSavingAmount > 0 ? (
                  <>
                    <ArrowUpRight className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>
                      +{formatCompactCurrency(c2SavedDeposits3M)} saved +{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        +{formatCompactCurrency(c2ExtraInterest3M)} extra int
                      </strong>{' '}
                      in {horizonDays}d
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
              {budgetedSavingAmount > 0 && (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500/30 border border-indigo-400/60 inline-block" />
                    Saved ({formatCompactCurrency(budgetedSavingAmount)} {depositMode === 'once' ? '1×' : '/wk'})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-400/60 inline-block" />
                    Extra Interest
                  </span>
                </>
              )}
              {c2Bounds.showCap && (
                <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <span className="w-3 h-0 border-t-2 border-dotted border-amber-500 inline-block" />
                  {c2HasOverflow ? `Overflow > ${formatCompactCurrency(bankCap)}` : `Cap ${formatCompactCurrency(bankCap)}`}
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
              aria-label="Stepped compounding comparison separating saved deposits, extra interest, and overflow cash above bank cap"
            >
              <defs>
                <linearGradient id="c2SavedBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.30" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.10" />
                </linearGradient>
                <linearGradient id="c2InterestBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.44" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.16" />
                </linearGradient>
                <SvgOverflowDefs prefix="c2" hasOverflow={c2HasOverflow} capY={c2CapY} padL={padL} padT={padT} plotW={plotW} plotH={plotH} />
              </defs>

              <SvgYAxisGrid yTicks={yTicks} padL={padL} padT={padT} svgW={svgW} padR={padR} plotH={plotH} bounds={c2Bounds} />

              {/* Separated Stacked Bands: Saved Deposits (Indigo) + Extra Interest (Emerald) */}
              {budgetedSavingAmount > 0 && c2SavedBandPath && <path d={c2SavedBandPath} fill="url(#c2SavedBand)" />}
              {budgetedSavingAmount > 0 && c2ExtraInterestBandPath && <path d={c2ExtraInterestBandPath} fill="url(#c2InterestBand)" />}

              <SvgOverflowLayer
                prefix="c2"
                hasOverflow={c2HasOverflow}
                overflowPath={c2OverflowPath}
                capY={c2CapY}
                padL={padL}
                padT={padT}
                plotW={plotW}
                plotH={plotH}
                showCap={c2Bounds.showCap}
                svgW={svgW}
                padR={padR}
                bankCap={bankCap}
                capText={c2HasOverflow ? 'Overflow Zone' : ''}
              />

              {/* First Deposit Cycle Guide */}
              {budgetedSavingAmount > 0 && depositDay > 0 && (
                <g>
                  <line
                    x1={c2DepositX}
                    x2={c2DepositX}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="#8b5cf6"
                    strokeOpacity="0.45"
                    strokeDasharray="3 3"
                  />
                  <text x={c2DepositX} y={padT - 10} textAnchor="middle" fill="#8b5cf6" className="text-[9.5px] font-mono font-bold">
                    {depositMode === 'once' ? 'DEPOSIT' : 'START'}
                  </text>
                </g>
              )}

              {/* Baseline: Current Investment Only (Stepped) */}
              {c2BasePath && (
                <path
                  d={c2BasePath}
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  strokeLinejoin="miter"
                />
              )}

              {/* Deposits-Only Divider (Base + Saved Deposits without Extra Interest) */}
              {budgetedSavingAmount > 0 && c2DepositPath && (
                <path
                  d={c2DepositPath}
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="1.4"
                  strokeDasharray="2 3"
                  strokeLinejoin="miter"
                />
              )}

              {/* Total With Budgeted Saving (Stepped) */}
              {budgetedSavingAmount > 0 && c2SavePath && (
                <path
                  d={c2SavePath}
                  fill="none"
                  stroke="#8b5cf6"
                  strokeWidth="2.6"
                  strokeLinejoin="miter"
                />
              )}

              {/* Rollover Cycle Markers (#1, #2, ...) */}
              {c2Cycles.map((c, idx) => (
                <g key={`c2cy-${c.cycle}`}>
                  <circle cx={c.x} cy={c.yBase} r="2.6" fill="#06b6d4" className="stroke-white dark:stroke-[#090d16]" strokeWidth="1.2" />
                  {budgetedSavingAmount > 0 && (
                    <circle cx={c.x} cy={c.ySave} r="3.4" fill="#8b5cf6" className="stroke-white dark:stroke-[#090d16]" strokeWidth="1.5" />
                  )}
                  {shouldShowCycleLabel(idx, c2Cycles.length) && (
                    <text
                      x={c.x}
                      y={Math.max(padT + 10, (budgetedSavingAmount > 0 ? c.ySave : c.yBase) - 8)}
                      textAnchor="middle"
                      className="fill-violet-700 dark:fill-violet-300 text-[8.5px] font-mono font-bold"
                    >
                      #{c.cycle}
                    </text>
                  )}
                </g>
              ))}

              {/* X-Axis Anchors */}
              {[
                { day: 0, text: 'Today', anchor: 'start' },
                { day: 30, text: '+1M', anchor: 'middle' },
                { day: 60, text: '+2M', anchor: 'middle' },
                { day: horizonDays, text: horizonDays === 90 ? '+3M' : `+${horizonDays}d`, anchor: 'end' },
              ].map((tk, i) => (
                <text
                  key={`c2xt-${i}`}
                  x={c2X(tk.day)}
                  y={svgH - 12}
                  textAnchor={tk.anchor}
                  className="fill-slate-500 dark:fill-zinc-400 text-[10px] font-mono"
                >
                  {tk.text}
                </text>
              ))}

              {hoveredC2 !== null && c2Nodes[hoveredC2] && (
                <>
                  <line x1={c2Nodes[hoveredC2].x} x2={c2Nodes[hoveredC2].x} y1={padT} y2={padT + plotH} stroke="#8b5cf6" strokeOpacity="0.5" strokeDasharray="3 3" />
                  <circle cx={c2Nodes[hoveredC2].x} cy={c2Nodes[hoveredC2].yBase} r="4" fill="#06b6d4" className="stroke-white dark:stroke-[#090d16]" strokeWidth="1.5" />
                  {budgetedSavingAmount > 0 && (
                    <circle cx={c2Nodes[hoveredC2].x} cy={c2Nodes[hoveredC2].ySave} r="5" fill="#8b5cf6" className="stroke-white dark:stroke-[#090d16]" strokeWidth="2" />
                  )}
                </>
              )}

              {c2Slices.map((sl) => (
                <rect
                  key={`c2h-${sl.idx}`}
                  x={sl.x}
                  y={padT}
                  width={sl.w}
                  height={plotH + 20}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredC2(sl.idx)}
                  onMouseLeave={() => setHoveredC2(null)}
                  onClick={() => setHoveredC2(sl.idx)}
                />
              ))}
            </svg>
          </div>

          {c2Active && (
            <div className="px-3 py-2 rounded-xl bg-white/90 dark:bg-[#0c1220]/90 border border-slate-200/80 dark:border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 text-[11px] font-mono tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-white">
                {c2Active.label}{' '}
                <span className="text-slate-400 dark:text-zinc-500 font-normal">
                  ({c2Active.isCycle ? `Cycle #${c2Active.cycle} · +${Math.round(c2Active.day)}d` : c2Active.day > 0 ? `+${Math.round(c2Active.day)}d` : 'Today'})
                </span>
              </span>
              <ForecastReadoutBadges node={c2Active} budgetedSavingAmount={budgetedSavingAmount} totalLabel="Total" />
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
            Excess cash is tracked separately in the amber overflow zone.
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
                ? `+${formatCompactCurrency(budgetedSavingAmount)} once on Cycle #1`
                : `+${formatCompactCurrency(budgetedSavingAmount)}/wk every cycle`)
              : 'interest only'})
          </span>
          {showSchedule ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
        </button>

        {showSchedule && (() => {
          const scheduleRows = withSavingSim.rollover_schedule;
          const totalScheduleInterest = scheduleRows.reduce((s, r) => s + (r.interest_earned || 0), 0);
          const totalScheduleSaved = scheduleRows.reduce((s, r) => s + (r.contribution_added || 0), 0);
          const finalScheduleBalance = scheduleRows.length > 0 ? scheduleRows[scheduleRows.length - 1].total_balance : 0;

          return (
            <>
              {/* Inline Forecast Controls & Totals Toolbar */}
              <div className="mt-2.5 p-3 rounded-xl bg-slate-50/90 dark:bg-[#090d16]/85 border border-slate-200/80 dark:border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-[11px] font-mono">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-0.5 bg-white dark:bg-zinc-950/80 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg text-[10px]">
                    <button
                      type="button"
                      onClick={() => { setDepositMode('once'); setHoveredC2(null); }}
                      className={`px-2.5 py-1 rounded-md transition-all whitespace-nowrap ${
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
                      className={`px-2.5 py-1 rounded-md transition-all whitespace-nowrap ${
                        depositMode === 'recurring'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25'
                          : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                      }`}
                    >
                      Every Week (+Target)
                    </button>
                  </div>

                  <select
                    value={reinvestSource}
                    onChange={(e) => {
                      const next = e.target.value;
                      setReinvestSource(next);
                      if (next === 'custom' && customReinvest === '') {
                        setCustomReinvest(String(Math.round(weeklyGoal || 5000000)));
                      }
                    }}
                    className="px-2 py-1 rounded-lg glass-input text-[10.5px] text-slate-900 dark:text-white focus:outline-none"
                    aria-label="Target weekly bank deposit source"
                  >
                    <option value="goal">Bank Target Y ({formatCompactCurrency(weeklyGoal)}/wk)</option>
                    <option value="avg">4-Wk Avg ({formatCompactCurrency(avgWeeklySaved)}/wk)</option>
                    <option value="custom">Custom $/wk...</option>
                  </select>

                  {reinvestSource === 'custom' && (
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={customReinvest}
                      onChange={(e) => setCustomReinvest(e.target.value)}
                      placeholder="$/wk"
                      className="w-28 px-2 py-1 rounded-lg glass-input text-[10.5px] text-slate-900 dark:text-white focus:outline-none"
                      aria-label="Custom weekly deposit amount"
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10.5px] tabular-nums">
                  <span className="text-slate-500 dark:text-zinc-400">
                    Total Int: <strong className="text-emerald-600 dark:text-emerald-400">+{formatCurrency(totalScheduleInterest)}</strong>
                  </span>
                  <span className="text-slate-500 dark:text-zinc-400">
                    Total Added: <strong className="text-violet-600 dark:text-violet-300">+{formatCurrency(totalScheduleSaved)}</strong>
                  </span>
                  <span className="text-slate-500 dark:text-zinc-400">
                    Final: <strong className="text-slate-900 dark:text-white">{formatCurrency(finalScheduleBalance)}</strong>
                  </span>
                </div>
              </div>

              {/* Mobile Cards View — Rollover Schedule */}
              <div className="mt-2.5 space-y-2 md:hidden">
                {scheduleRows.map((row) => (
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
                  {scheduleRows.map((row) => (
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
          );
        })()}
      </div>
    </div>
  );
}
