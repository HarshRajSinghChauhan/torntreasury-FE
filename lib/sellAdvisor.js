export const DEFAULT_SELL_ADVISOR_PREFS = {
  bank_term: 'auto',
  target_anchor: '30d_median',
  default_recovery_weeks: 8,
  sell_channel: 'trade',
  item_overrides: {},
};

export const BANK_TERM_OPTIONS = [
  { key: 'auto', label: 'Auto' },
  { key: '1w', label: '1w' },
  { key: '2w', label: '2w' },
  { key: '1m', label: '1m' },
  { key: '2m', label: '2m' },
  { key: '3m', label: '3m' },
];

export const TARGET_ANCHOR_OPTIONS = [
  { key: '30d_median', label: '30D Median', short: '30D Med' },
  { key: 'pre_dip_15_30d', label: 'Pre-Dip (15–30d)', short: 'Pre-Dip' },
  { key: '30d_high', label: '30D High', short: '30D High' },
];

function roundMoney(num) {
  return Math.round(Number(num) || 0);
}

function round1(num) {
  return Math.round((Number(num) || 0) * 10) / 10;
}

function round4(num) {
  return Math.round((Number(num) || 0) * 10000) / 10000;
}

export function resolveSelectedTerm(bankContext, requestedTerm = 'auto') {
  const terms = bankContext?.terms || {};
  const candidates = [
    requestedTerm && requestedTerm !== 'auto' ? requestedTerm : null,
    bankContext?.preferred_term && bankContext.preferred_term !== 'auto' ? bankContext.preferred_term : null,
    bankContext?.active_term_key || null,
    '1w',
  ].filter(Boolean);

  for (const key of candidates) {
    if (terms[key]) {
      return { key, ...terms[key] };
    }
  }

  const firstKey = Object.keys(terms)[0];
  if (firstKey) return { key: firstKey, ...terms[firstKey] };

  return {
    key: '1w',
    label: '1 Week',
    short_label: '1w',
    days: 7,
    base_apr_pct: 0,
    effective_apr_pct: 0,
    term_rate_pct: 0,
    weekly_rate_pct: 0,
    source: 'default_estimate',
  };
}

export function resolveTargetPrice(item, targetAnchor, override = null) {
  if (override?.target_price && Number(override.target_price) > 0) {
    return {
      target_mv: Math.round(Number(override.target_price)),
      target_source: 'custom',
    };
  }

  const med30 = Number(item?.mv_30d_median) || 0;
  const high30 = Number(item?.mv_30d_high) || 0;
  const preDip = Number(item?.mv_pre_dip_median) || 0;
  const current = Math.max(0, roundMoney(item?.market_value));

  const order = targetAnchor === '30d_high'
    ? [['30d_high', high30], ['30d_median', med30], ['pre_dip_15_30d', preDip]]
    : targetAnchor === 'pre_dip_15_30d'
      ? [['pre_dip_15_30d', preDip], ['30d_median', med30], ['30d_high', high30]]
      : [['30d_median', med30], ['pre_dip_15_30d', preDip], ['30d_high', high30]];

  for (const [source, val] of order) {
    if (val > 0) {
      return {
        target_mv: Math.round(val),
        target_source: source,
      };
    }
  }

  return {
    target_mv: current,
    target_source: 'current_mv',
  };
}

function computeCappedBankFuture(principal, headroom, weeklyRate, earningWeeks) {
  if (principal <= 0) return 0;
  if (earningWeeks <= 0 || weeklyRate <= 0 || headroom <= 0) return principal;
  const eligible = Math.min(principal, headroom);
  const overflow = Math.max(0, principal - headroom);
  return eligible * (1 + weeklyRate * earningWeeks) + overflow;
}

export function getTargetSourceLabel(source) {
  switch (source) {
    case 'custom': return 'Custom';
    case '30d_high': return '30D High';
    case 'pre_dip_15_30d': return 'Pre-Dip';
    case '30d_median': return '30D Med';
    default: return 'Current';
  }
}

export function evaluateSellVsHold({
  item,
  bankContext,
  prefs = DEFAULT_SELL_ADVISOR_PREFS,
  defaultTradePct = 98,
  marketFeePct = 5,
  categoryTradePcts = {},
}) {
  const safePrefs = {
    ...DEFAULT_SELL_ADVISOR_PREFS,
    ...(prefs || {}),
    item_overrides: prefs?.item_overrides && typeof prefs.item_overrides === 'object' ? prefs.item_overrides : {},
  };

  const defaultT = Number(safePrefs.default_recovery_weeks);
  const fallbackT = Number.isFinite(defaultT) && defaultT > 0 ? Math.min(104, Math.max(0.5, defaultT)) : 8;
  const override = safePrefs.item_overrides[String(item.item_id)] || null;
  const selectedTerm = resolveSelectedTerm(bankContext, safePrefs.bank_term);

  const maturityWeeksD = Math.max(0, Number(bankContext?.weeks_until_maturity) || 0);
  const recoveryWeeksT = override?.recovery_weeks > 0
    ? Math.min(104, Math.max(0.5, Number(override.recovery_weeks)))
    : fallbackT;
  const recoverySource = override?.recovery_weeks > 0 ? 'custom' : 'default';

  const weeklyRatePct = Math.max(0, Number(selectedTerm?.weekly_rate_pct) || 0);
  const weeklyRate = weeklyRatePct / 100;
  const bankHeadroom = Number.isFinite(Number(bankContext?.bank_headroom))
    ? Math.max(0, Number(bankContext.bank_headroom))
    : Number.POSITIVE_INFINITY;
  const isAtBankCap = Boolean(bankContext?.is_at_bank_cap || bankHeadroom <= 0);

  const { target_mv, target_source } = resolveTargetPrice(item, safePrefs.target_anchor, override);
  const currentMv = Math.max(0, roundMoney(item.market_value));
  const sellableQty = Math.max(0, parseInt(item.sellable_qty, 10) || 0);
  const historyDays = Math.max(0, parseInt(item.mv_history_days, 10) || 0);
  const limitedHistory = historyDays < 20;

  let netFactor = 0.98;
  let appliedChannelPct = 98;
  if (safePrefs.sell_channel === 'market') {
    const fee = Number(marketFeePct) === 15 ? 15 : 5;
    appliedChannelPct = 100 - fee;
    netFactor = appliedChannelPct / 100;
  } else {
    const hasCat = categoryTradePcts && Object.prototype.hasOwnProperty.call(categoryTradePcts, item.category);
    const pct = hasCat ? Number(categoryTradePcts[item.category]) : Number(defaultTradePct);
    appliedChannelPct = Number.isFinite(pct) && pct > 0 ? pct : 98;
    netFactor = appliedChannelPct / 100;
  }

  const netNowTotal = currentMv * netFactor * sellableQty;
  const netTargetTotal = target_mv * netFactor * sellableQty;
  const upsidePct = currentMv > 0 ? round1(((target_mv - currentMv) / currentMv) * 100) : null;

  if (!item.is_tradeable || sellableQty <= 0 || currentMv <= 0) {
    return {
      verdict: 'na',
      reason: !item.is_tradeable ? 'Untradeable' : (currentMv <= 0 ? '$0 MV' : 'Fully locked'),
      reason_code: 'not_sellable',
      term_key: selectedTerm.key,
      weekly_rate_pct: round4(weeklyRatePct),
      maturity_weeks: round4(maturityWeeksD),
      recovery_weeks: round1(recoveryWeeksT),
      recovery_source: recoverySource,
      earning_weeks: 0,
      target_mv,
      target_source,
      current_mv: currentMv,
      upside_pct: upsidePct,
      net_channel: safePrefs.sell_channel,
      applied_channel_pct: appliedChannelPct,
      net_now_total: roundMoney(netNowTotal),
      net_target_total: roundMoney(netTargetTotal),
      bank_value_total: roundMoney(netNowTotal),
      bank_interest_total: 0,
      sell_advantage_total: 0,
      hold_advantage_total: 0,
      break_even_weeks: null,
      limited_history: limitedHistory,
      cap_limited: false,
    };
  }

  const earningWeeks = Math.max(0, recoveryWeeksT - maturityWeeksD);
  const capLimited = netNowTotal > bankHeadroom;
  const eligibleShare = netNowTotal > 0 ? Math.min(1, bankHeadroom / netNowTotal) : 0;

  let verdict;
  let reason;
  let reasonCode;
  let bankValueTotal;
  let breakEvenWeeks = null;

  if (target_mv <= currentMv) {
    bankValueTotal = computeCappedBankFuture(netNowTotal, bankHeadroom, weeklyRate, earningWeeks);
    verdict = 'sell';
    reason = target_mv < currentMv ? 'Above target' : 'At target';
    reasonCode = target_mv < currentMv ? 'above_target' : 'at_target';
    breakEvenWeeks = 0;
  } else {
    const effRate = weeklyRate * eligibleShare;
    breakEvenWeeks = effRate > 0
      ? round1(maturityWeeksD + ((target_mv / currentMv) - 1) / effRate)
      : null;

    if (isAtBankCap) {
      bankValueTotal = netNowTotal;
      verdict = 'hold';
      reason = 'At bank cap';
      reasonCode = 'at_bank_cap';
    } else if (recoveryWeeksT <= maturityWeeksD) {
      bankValueTotal = netNowTotal;
      verdict = 'hold';
      reason = 'Recovers before maturity';
      reasonCode = 'before_maturity';
    } else {
      bankValueTotal = computeCappedBankFuture(netNowTotal, bankHeadroom, weeklyRate, earningWeeks);
      if (bankValueTotal > netTargetTotal) {
        verdict = 'sell';
        reason = 'Bank beats recovery';
        reasonCode = 'bank_wins';
      } else {
        verdict = 'hold';
        reason = capLimited ? 'Cap limits bank gain' : 'Recovery beats bank';
        reasonCode = capLimited ? 'cap_limited_hold' : 'recovery_wins';
      }
    }
  }

  const roundedBankTotal = roundMoney(bankValueTotal);
  const roundedNowTotal = roundMoney(netNowTotal);
  const roundedTargetTotal = roundMoney(netTargetTotal);

  return {
    verdict,
    reason,
    reason_code: reasonCode,
    term_key: selectedTerm.key,
    weekly_rate_pct: round4(weeklyRatePct),
    maturity_weeks: round4(maturityWeeksD),
    recovery_weeks: round1(recoveryWeeksT),
    recovery_source: recoverySource,
    earning_weeks: round4(earningWeeks),
    target_mv,
    target_source,
    current_mv: currentMv,
    upside_pct: upsidePct,
    net_channel: safePrefs.sell_channel,
    applied_channel_pct: appliedChannelPct,
    net_now_total: roundedNowTotal,
    net_target_total: roundedTargetTotal,
    bank_value_total: roundedBankTotal,
    bank_interest_total: Math.max(0, roundedBankTotal - roundedNowTotal),
    sell_advantage_total: roundedBankTotal - roundedTargetTotal,
    hold_advantage_total: roundedTargetTotal - roundedBankTotal,
    break_even_weeks: breakEvenWeeks,
    limited_history: limitedHistory,
    cap_limited: capLimited && target_mv > currentMv,
  };
}
