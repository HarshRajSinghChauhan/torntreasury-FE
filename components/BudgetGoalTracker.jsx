'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { formatCurrency, formatCompactCurrency, formatTornTimestamp } from '../lib/utils';
import {
  Target,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  SlidersHorizontal,
  ShieldCheck,
  Landmark,
  Plane,
  Flame,
  Calendar,
  X,
  Check,
  Sparkles,
  BarChart3,
  ArrowRight,
  Calculator,
} from 'lucide-react';

const WEEKDAY_OPTIONS = [
  { value: 'auto', label: 'Auto (Bank Day)' },
  { value: '0', label: 'Ends Sun (Mon–Sun)' },
  { value: '1', label: 'Ends Mon (Tue–Mon)' },
  { value: '2', label: 'Ends Tue (Wed–Tue)' },
  { value: '3', label: 'Ends Wed (Thu–Wed)' },
  { value: '4', label: 'Ends Thu (Fri–Thu)' },
  { value: '5', label: 'Ends Fri (Sat–Fri)' },
  { value: '6', label: 'Ends Sat (Sun–Sat)' },
];

const CATEGORY_META = {
  drug: {
    label: 'Drug',
    badge: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
  },
  candy: {
    label: 'Candy',
    badge: 'bg-pink-50 dark:bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-200 dark:border-pink-500/30',
  },
  alcohol: {
    label: 'Alcohol',
    badge: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
  },
  medical: {
    label: 'Medical',
    badge: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
  },
  travel: {
    label: 'Travel',
    badge: 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-500/30',
  },
  operating: {
    label: 'Operating',
    badge: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
  },
  item: {
    label: 'Item',
    badge: 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-white/[0.1]',
  },
  other: {
    label: 'Other',
    badge: 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-white/[0.1]',
  },
};

function formatCountdown(sec) {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(rem).padStart(2, '0')}s`;
}

function formatLateTag(hours) {
  if (hours === null || hours === undefined) return '';
  if (Math.abs(hours) < 1) return 'on time';
  return hours > 0 ? `+${hours.toFixed(0)}h late` : `${hours.toFixed(0)}h early`;
}

function formatRoundCompact(amount) {
  if (amount === undefined || amount === null) return '$0';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '$0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000) return `${sign}$${Math.round(abs / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${sign}$${Math.round(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}k`;
  return `${sign}$${Math.round(abs)}`;
}

const EMPTY_FORM = {
  label: '',
  category: 'drug',
  item_id: '',
  planned_qty: '1',
  unit_price: '',
  weekly_budget: '',
};

export function BudgetGoalTracker({
  data,
  onUpdateSettings,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}) {
  const [remainingSec, setRemainingSec] = useState(0);
  const [showGoalEditor, setShowGoalEditor] = useState(false);
  const [incomeGoalInput, setIncomeGoalInput] = useState('');
  const [expenseCapInput, setExpenseCapInput] = useState('');
  const [vaultTargetInput, setVaultTargetInput] = useState('');
  const [flightsGoalInput, setFlightsGoalInput] = useState('0');
  const [flightsCountryInput, setFlightsCountryInput] = useState('11');
  const [stockCostInput, setStockCostInput] = useState('0');
  const [savingSettings, setSavingSettings] = useState(false);

  // Built-in Income Goal (X) Calculator state
  const [showIncomeCalc, setShowIncomeCalc] = useState(false);
  const [calcFlights, setCalcFlights] = useState('21');
  const [calcQtyPerFlight, setCalcQtyPerFlight] = useState('33');
  const [calcBuyPrice, setCalcBuyPrice] = useState('6000');
  const [calcTraderPrice, setCalcTraderPrice] = useState('65000');
  const [calcFloatMode, setCalcFloatMode] = useState('market'); // 'market' | 'vault'
  const [calcMarketPrice, setCalcMarketPrice] = useState('63000');
  const [calcMarketFeePct, setCalcMarketFeePct] = useState('5');
  const [calcIncludeBankInt, setCalcIncludeBankInt] = useState(false);

  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [savingItem, setSavingItem] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formError, setFormError] = useState('');

  const [selectedWeekIdx, setSelectedWeekIdx] = useState(null);
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState(null);

  useEffect(() => {
    if (!data?.cycle?.end_ts) return;
    const tick = () => {
      const now = Math.floor(Date.now() / 1000);
      setRemainingSec(Math.max(0, data.cycle.end_ts - now));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [data?.cycle?.end_ts]);

  useEffect(() => {
    if (data?.waterfall && !showGoalEditor) {
      setIncomeGoalInput(String(Math.round(data.waterfall.income_goal ?? 0)));
      setExpenseCapInput(String(Math.round(data.settings?.weekly_expense_budget ?? 0)));
      setVaultTargetInput(String(Math.round(data.settings?.vault_emergency_target ?? 0)));
      setFlightsGoalInput(String(data.settings?.weekly_flights_goal ?? 0));
      setFlightsCountryInput(
        data.settings?.flights_goal_country_id !== null && data.settings?.flights_goal_country_id !== undefined
          ? String(data.settings.flights_goal_country_id)
          : 'all'
      );
      setStockCostInput(String(Math.round(data.settings?.planned_travel_stock_cost ?? 0)));
    }
  }, [data?.waterfall, data?.settings, showGoalEditor]);

  const weeks = data?.weeks || [];
  const activeWeekIdx =
    hoveredWeekIdx !== null
      ? hoveredWeekIdx
      : selectedWeekIdx !== null && weeks[selectedWeekIdx]
      ? selectedWeekIdx
      : Math.max(0, weeks.length - 1);
  const inspectedWeek = weeks[activeWeekIdx] || data?.current_week || null;

  const incomeGoalVal = data?.waterfall?.income_goal || 0;
  const chartMaxVal = useMemo(() => {
    const maxWeek = weeks.reduce(
      (m, w) => Math.max(m, w.income?.total || 0, w.expense?.total || 0, Math.max(0, w.net_saved || 0)),
      0
    );
    return Math.max(100000, incomeGoalVal * 1.15, maxWeek * 1.12);
  }, [weeks, incomeGoalVal]);

  if (!data) {
    return (
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 animate-pulse border-emerald-200/70 dark:border-emerald-500/20">
        <div className="h-6 w-60 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4" />
        <div className="h-24 bg-slate-200/70 dark:bg-zinc-800/40 rounded-2xl mb-4" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const {
    settings,
    waterfall,
    cycle,
    current_week: currentWeek,
    budget_items: budgetItems = [],
    presets = [],
    flights_destinations: flightDestinations = [],
  } = data;

  const currentFlights = currentWeek.flights || { total_flights: 0, by_country: [], goal_target: 0, goal_completed: 0, goal_remaining: 0, goal_passed: true, progress_pct: 0, goal_country_short: 'All', goal_country_name: 'All Countries', needed_per_day: 0 };

  const isNetTravelMode = settings.travel_accounting_mode !== 'gross';
  const verif = currentWeek.verification || {};
  const bv = currentWeek.bank_verification || {};

  // Live preview numbers inside the waterfall editor
  const draftX = Math.max(0, parseFloat(incomeGoalInput) || 0);
  const draftERaw = Math.max(0, parseFloat(expenseCapInput) || 0);
  const draftE = draftERaw > 0 ? draftERaw : (currentWeek.planned_items_total || 0);
  const draftZ = Math.max(0, parseFloat(vaultTargetInput) || 0);
  const draftRemaining = draftX - draftE;
  const draftVaultShortfall = Math.max(0, draftZ - (waterfall?.vault_current || 0));
  const draftToVault = Math.min(Math.max(0, draftRemaining), draftVaultShortfall);
  const draftToBank = Math.max(0, draftRemaining - draftToVault);

  // Built-in Income Goal Calculator math (accounts for 5% market fee & restock quick-sells vs Vault float)
  const activeBankProfit = parseFloat(data?.compounding?.active_investment?.expected_profit || 0) || 0;
  const activeBankTermRatePct =
    parseFloat(data?.compounding?.rate_info?.terms?.['1w']?.term_rate_pct || 0) ||
    parseFloat(data?.compounding?.active_investment?.interest_rate || 0) ||
    0.96;
  const calcResult = (() => {
    const flights = Math.max(0, parseInt(calcFlights, 10) || 0);
    const qtyPerFlight = Math.max(0, parseInt(calcQtyPerFlight, 10) || 0);
    const buyPrice = Math.max(0, parseFloat(calcBuyPrice) || 0);
    const traderPrice = Math.max(0, parseFloat(calcTraderPrice) || 0);
    const marketPrice = Math.max(0, parseFloat(calcMarketPrice) || 0);
    const feePct = Math.min(100, Math.max(0, parseFloat(calcMarketFeePct) || 0));

    const totalItems = flights * qtyPerFlight;
    const costPerFlight = qtyPerFlight * buyPrice;
    const totalBuyCost = flights * costPerFlight;
    const idealTraderGross = totalItems * traderPrice;

    if (calcFloatMode === 'vault' || totalBuyCost <= 0 || totalItems <= 0) {
      const grossRev = idealTraderGross;
      const netProfit = grossRev - totalBuyCost;
      const travelContribution = isNetTravelMode ? netProfit : grossRev;
      const bankAdd = calcIncludeBankInt ? activeBankProfit : 0;
      return {
        totalItems,
        costPerFlight,
        totalBuyCost,
        marketItemsSold: 0,
        avgMarketPerFlight: 0,
        traderItemsSold: totalItems,
        netPerMarketItem: marketPrice * (1 - feePct / 100),
        grossRev,
        netProfit,
        feeAndSpreadLoss: 0,
        estFloatInterestCost: Math.round(totalBuyCost * (activeBankTermRatePct / 100)),
        bankAdd,
        suggestedX: Math.round(Math.max(0, travelContribution + bankAdd)),
      };
    }

    const netPerMarketItem = marketPrice * (1 - feePct / 100);
    const marketItemsSold = netPerMarketItem > 0
      ? Math.min(totalItems, Math.ceil(totalBuyCost / netPerMarketItem))
      : totalItems;
    const avgMarketPerFlight = flights > 0 ? marketItemsSold / flights : 0;
    const traderItemsSold = Math.max(0, totalItems - marketItemsSold);
    const marketNetRev = marketItemsSold * netPerMarketItem;
    const traderRev = traderItemsSold * traderPrice;
    const grossRev = marketNetRev + traderRev;
    const netProfit = grossRev - totalBuyCost;
    const feeAndSpreadLoss = Math.max(0, idealTraderGross - grossRev);
    const travelContribution = isNetTravelMode ? netProfit : grossRev;
    const bankAdd = calcIncludeBankInt ? activeBankProfit : 0;

    return {
      totalItems,
      costPerFlight,
      totalBuyCost,
      marketItemsSold,
      avgMarketPerFlight,
      traderItemsSold,
      netPerMarketItem,
      grossRev,
      netProfit,
      feeAndSpreadLoss,
      estFloatInterestCost: Math.round(totalBuyCost * (activeBankTermRatePct / 100)),
      bankAdd,
      suggestedX: Math.round(Math.max(0, travelContribution + bankAdd)),
    };
  })();

  const handleOpenIncomeCalc = () => {
    setShowIncomeCalc((prev) => {
      if (!prev) {
        const fg = parseInt(flightsGoalInput, 10) || 0;
        if (fg > 0) setCalcFlights(String(fg));
      }
      return !prev;
    });
  };

  const handleApplyCalculatedX = (alsoSetVaultFloat = false) => {
    setIncomeGoalInput(String(calcResult.suggestedX));
    setStockCostInput(String(Math.round(calcResult.totalBuyCost || 0)));
    if (parseInt(calcFlights, 10) > 0) {
      setFlightsGoalInput(String(parseInt(calcFlights, 10)));
    }
    if (alsoSetVaultFloat && calcResult.totalBuyCost > 0) {
      const currentTarget = Math.max(0, parseFloat(vaultTargetInput) || 0);
      setVaultTargetInput(String(Math.round(Math.max(currentTarget, calcResult.totalBuyCost))));
    }
    setShowIncomeCalc(false);
  };

  const handleSaveGoalSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const nextRemaining = Math.max(0, draftRemaining);
      await onUpdateSettings({
        weekly_income_goal: draftX,
        weekly_expense_budget: draftERaw,
        vault_emergency_target: draftZ,
        weekly_savings_goal: nextRemaining,
        weekly_flights_goal: Math.max(0, parseInt(flightsGoalInput, 10) || 0),
        flights_goal_country_id: flightsCountryInput === 'all' ? null : parseInt(flightsCountryInput, 10),
        planned_travel_stock_cost: Math.max(0, parseFloat(stockCostInput) || 0),
      });
      setShowGoalEditor(false);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleCycleMode = async (mode) => {
    if (settings.cycle_mode === mode || savingSettings) return;
    setSavingSettings(true);
    try {
      await onUpdateSettings({ cycle_mode: mode });
      setSelectedWeekIdx(null);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangeWeekEndDay = async (val) => {
    if (savingSettings) return;
    setSavingSettings(true);
    try {
      await onUpdateSettings({
        week_end_day: val === 'auto' ? null : parseInt(val, 10),
        cycle_mode: 'calendar_week',
      });
      setSelectedWeekIdx(null);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleTravelMode = async (mode) => {
    if (settings.travel_accounting_mode === mode || savingSettings) return;
    setSavingSettings(true);
    try {
      const stockCost = Math.max(0, parseFloat(stockCostInput) || parseFloat(settings.planned_travel_stock_cost || 0) || 0);
      const updated = await onUpdateSettings({
        travel_accounting_mode: mode,
        include_travel_costs_in_expense: mode === 'gross',
        ...(stockCost > 0 ? { planned_travel_stock_cost: stockCost } : {}),
      });
      // Immediately reflect the shifted X & E even while Edit Plan is open
      if (updated?.waterfall && showGoalEditor) {
        setIncomeGoalInput(String(Math.round(updated.waterfall.income_goal ?? 0)));
        setExpenseCapInput(String(Math.round(updated.settings?.weekly_expense_budget ?? 0)));
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleAutoRenew = async () => {
    if (savingSettings) return;
    setSavingSettings(true);
    try {
      await onUpdateSettings({ auto_renew: !settings.auto_renew });
    } finally {
      setSavingSettings(false);
    }
  };

  const openPresetAdd = (preset) => {
    setEditingItemId(null);
    setFormError('');
    setFormState({
      label: preset.label,
      category: preset.category,
      item_id: preset.item_id ? String(preset.item_id) : '',
      planned_qty: String(preset.planned_qty || 1),
      unit_price: String(preset.unit_price || 0),
      weekly_budget: String(preset.weekly_budget || 0),
    });
    setShowItemForm(true);
  };

  const openBlankAdd = () => {
    setEditingItemId(null);
    setFormError('');
    setFormState(EMPTY_FORM);
    setShowItemForm(true);
  };

  const openEditItem = (item) => {
    setEditingItemId(item.id);
    setFormError('');
    setFormState({
      label: item.label,
      category: item.category,
      item_id: item.item_id ? String(item.item_id) : '',
      planned_qty: String(item.planned_qty || 1),
      unit_price: String(item.unit_price || 0),
      weekly_budget: String(item.weekly_budget || 0),
    });
    setShowItemForm(true);
  };

  const handleFormField = (field, value) => {
    setFormState((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'planned_qty' || field === 'unit_price') {
        const qty = Math.max(1, parseInt(next.planned_qty, 10) || 1);
        const unit = Math.max(0, parseFloat(next.unit_price) || 0);
        if (unit > 0) {
          next.weekly_budget = String(Math.round(qty * unit));
        }
      }
      return next;
    });
  };

  const handleSubmitItem = async (e) => {
    e.preventDefault();
    const label = formState.label.trim();
    if (!label) {
      setFormError('Please enter an item name.');
      return;
    }

    const qty = Math.max(1, parseInt(formState.planned_qty, 10) || 1);
    const unitPrice = Math.max(0, parseFloat(formState.unit_price) || 0);
    const weeklyBudget =
      formState.weekly_budget !== ''
        ? Math.max(0, parseFloat(formState.weekly_budget) || 0)
        : qty * unitPrice;

    const payload = {
      label,
      category: formState.category || 'item',
      item_id: formState.item_id ? parseInt(formState.item_id, 10) || null : null,
      planned_qty: qty,
      unit_price: unitPrice,
      weekly_budget: weeklyBudget > 0 ? weeklyBudget : qty * unitPrice,
    };

    setSavingItem(true);
    setFormError('');
    try {
      if (editingItemId) {
        await onUpdateItem(editingItemId, payload);
      } else {
        await onAddItem(payload);
      }
      setShowItemForm(false);
      setEditingItemId(null);
      setFormState(EMPTY_FORM);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save item');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await onDeleteItem(id);
    } finally {
      setDeletingId(null);
    }
  };

  // Hero status logic
  const isAchieved = Boolean(currentWeek.goal_achieved);
  const isDeficit = currentWeek.net_saved < 0;
  const rolloverShort = bv.rollover_verified && bv.status === 'verified_short';

  // SVG chart dimensions for 8-week Income vs Expense
  const svgW = 760;
  const svgH = 240;
  const padL = 54;
  const padR = 16;
  const padT = 28;
  const padB = 40;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const slotW = weeks.length > 0 ? plotW / weeks.length : plotW;
  const barW = Math.min(24, Math.max(10, slotW * 0.26));
  const goalY = incomeGoalVal > 0 ? padT + plotH - Math.min(1, incomeGoalVal / chartMaxVal) * plotH : null;

  const { tct: endTct } = formatTornTimestamp(cycle.end_ts);
  const selectedEndDayVal = settings.week_end_day === null || settings.week_end_day === undefined
    ? 'auto'
    : String(settings.week_end_day);

  const incomePct = verif.income?.target > 0
    ? Math.min(100, Math.max(0, (verif.income.actual / verif.income.target) * 100))
    : 100;
  const expensePct = verif.expense?.budget > 0
    ? Math.min(100, Math.max(0, (verif.expense.actual / verif.expense.budget) * 100))
    : 0;
  const vaultPct = verif.vault?.target > 0
    ? Math.min(100, Math.max(0, (verif.vault.current / verif.vault.target) * 100))
    : 100;

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 shadow-xl relative overflow-hidden transition-all border-emerald-200/80 dark:border-emerald-500/20 space-y-4 sm:space-y-5">
      {/* Ambient Radial Glows */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-emerald-500/[0.09] dark:bg-emerald-500/[0.11] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 right-1/4 w-72 h-72 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.06] rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="relative flex flex-col gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.07]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 shadow-sm mt-0.5 sm:mt-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5 sm:gap-2 flex-wrap leading-snug">
                  <span>Weekly Waterfall Plan &amp; Goals</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25">
                    {cycle.label}
                    {cycle.effective_mode === 'calendar_week' && cycle.effective_week_start_label
                      ? ` (${cycle.effective_week_start_label}–${cycle.effective_week_end_label})`
                      : ''}
                  </span>
                  {cycle.streak_weeks > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/25">
                      <Flame className="w-3 h-3" /> {cycle.streak_weeks} wk streak
                    </span>
                  )}
                </h1>
                <p className="hidden sm:block text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Income Goal (X) &minus; Expense Budget (E) &rarr; Faction Vault Target (Z) &rarr; Verified Bank Top-Up (Y)
                </p>
              </div>
            </div>
            <p className="sm:hidden text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
              Income Goal (X) &minus; Expense Budget (E) &rarr; Faction Vault Target (Z) &rarr; Verified Bank Top-Up (Y)
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowGoalEditor((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-mono bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold transition-colors shadow-md shadow-emerald-500/20 w-full sm:w-auto sm:self-start lg:self-auto shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {showGoalEditor ? 'Close Plan Editor' : 'Edit Plan (X / E / Z)'}
          </button>
        </div>

        {/* Mode Switches Row: Accounting Mode + Week Window + End Day Picker */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5">
          {/* Option A vs Option B toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 text-[11px] font-mono w-full sm:w-auto">
            <span className="text-slate-400 dark:text-zinc-500 text-[10px] uppercase tracking-wider">Travel Mode:</span>
            <div className="grid grid-cols-2 sm:inline-flex items-center gap-0.5 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-xl w-full sm:w-auto">
              <button
                type="button"
                onClick={() => handleToggleTravelMode('net_profit')}
                disabled={savingSettings}
                title="Nets Flower/Plushie abroad buys against sales so Expense Budget stays pure consumption"
                className={`px-2.5 py-1.5 sm:py-1 rounded-lg transition-all whitespace-nowrap text-center ${
                  isNetTravelMode
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                Net Travel Profit
              </button>
              <button
                type="button"
                onClick={() => handleToggleTravelMode('gross')}
                disabled={savingSettings}
                title="Shows gross sales in Income and includes all abroad buys in Expense (matches /expenses page)"
                className={`px-2.5 py-1.5 sm:py-1 rounded-lg transition-all whitespace-nowrap text-center ${
                  !isNetTravelMode
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-500/25'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                Gross Cash Flow
              </button>
            </div>
          </div>

          {/* Week Window Mode + Custom End Weekday Picker */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-[11px] font-mono w-full sm:w-auto">
            <div className="grid grid-cols-2 sm:inline-flex items-center gap-0.5 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-xl w-full sm:w-auto">
              <button
                type="button"
                onClick={() => handleToggleCycleMode('calendar_week')}
                disabled={savingSettings}
                className={`px-2.5 py-1.5 sm:py-1 rounded-lg transition-all whitespace-nowrap text-center ${
                  settings.cycle_mode === 'calendar_week'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                Fixed 7d Week
              </button>
              <button
                type="button"
                onClick={() => handleToggleCycleMode('bank_cycle')}
                disabled={savingSettings}
                className={`px-2.5 py-1.5 sm:py-1 rounded-lg transition-all whitespace-nowrap text-center ${
                  settings.cycle_mode === 'bank_cycle'
                    ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/25'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                Bank Cycle
              </button>
            </div>

            {settings.cycle_mode === 'calendar_week' && (
              <select
                value={selectedEndDayVal}
                onChange={(e) => handleChangeWeekEndDay(e.target.value)}
                disabled={savingSettings}
                className="w-full sm:w-auto px-2.5 py-2 sm:py-1.5 rounded-xl text-base sm:text-[11px] font-mono glass-input text-slate-800 dark:text-zinc-200 focus:outline-none"
                title="Choose which TCT day your weekly cycle ends (Auto detects your active bank's maturity weekday)"
              >
                {WEEKDAY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value === 'auto' && cycle.detected_bank_end_label
                      ? `Auto (Ends ${cycle.detected_bank_end_label})`
                      : opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Bank Weekday Drift Notice */}
      {cycle.week_end_drift && (
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-xs font-mono text-amber-800 dark:text-amber-300">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Your active bank investment now matures on <strong>{cycle.week_end_drift.detected_label}</strong> (week currently ends {cycle.week_end_drift.current_label}).
          </span>
          <button
            type="button"
            onClick={() => handleChangeWeekEndDay(String(cycle.week_end_drift.detected_day))}
            className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 font-semibold whitespace-nowrap self-start sm:self-auto"
          >
            Switch to {cycle.week_end_drift.detected_label}
          </button>
        </div>
      )}

      {/* Expandable Waterfall Plan Editor */}
      {showGoalEditor && (
        <form
          onSubmit={handleSaveGoalSettings}
          className="relative p-3.5 sm:p-4 rounded-2xl bg-slate-50/95 dark:bg-[#0b1120]/95 border border-emerald-200/80 dark:border-emerald-500/25 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Weekly Waterfall Plan (X &minus; E &rarr; Vault Z &rarr; Bank Y)
            </span>
            <button
              type="button"
              onClick={() => setShowGoalEditor(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
              aria-label="Close plan editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-[11px] font-mono text-slate-600 dark:text-zinc-300 truncate">
                  ① Weekly Income Goal — X ($)
                </label>
                <button
                  type="button"
                  onClick={handleOpenIncomeCalc}
                  className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300 shrink-0 transition-colors"
                >
                  <Calculator className="w-3 h-3" />
                  {showIncomeCalc ? 'Hide Calc' : 'Calc from Flights'}
                </button>
              </div>
              <input
                type="number"
                min="0"
                step="1"
                value={incomeGoalInput}
                onChange={(e) => setIncomeGoalInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-base sm:text-sm font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                placeholder="20000000"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-600 dark:text-zinc-300 mb-1">
                ② Expense Budget — E ($ · 0 = Auto items)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={expenseCapInput}
                onChange={(e) => setExpenseCapInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-base sm:text-sm font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                placeholder="0"
              />
              {draftERaw === 0 && (
                <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 mt-1 block">
                  Auto from planned items: {formatCurrency(currentWeek.planned_items_total)}
                </span>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-600 dark:text-zinc-300 mb-1">
                ③ Faction Vault Target — Z ($ cap · 0 = None)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={vaultTargetInput}
                onChange={(e) => setVaultTargetInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-base sm:text-sm font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                placeholder="0"
              />
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 mt-1 block">
                Current Vault: {formatCurrency(waterfall.vault_current)}
              </span>
            </div>
          </div>

          {/* Built-In Income Goal Calculator */}
          {showIncomeCalc && (
            <div className="p-3 sm:p-3.5 rounded-2xl bg-cyan-50/60 dark:bg-[#081520]/90 border border-cyan-200/80 dark:border-cyan-500/25 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span>Income Goal Calculator (Market Fee &amp; Float)</span>
                </span>
                <div className="grid grid-cols-2 sm:inline-flex items-center gap-0.5 bg-white dark:bg-zinc-950/80 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg text-[10px] font-mono w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setCalcFloatMode('market')}
                    className={`px-2 py-1.5 sm:py-1 rounded-md transition-all whitespace-nowrap text-center ${
                      calcFloatMode === 'market'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-500/25'
                        : 'text-slate-500 dark:text-zinc-400 border border-transparent'
                    }`}
                  >
                    Market Quick-Sell
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcFloatMode('vault')}
                    className={`px-2 py-1.5 sm:py-1 rounded-md transition-all whitespace-nowrap text-center ${
                      calcFloatMode === 'vault'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25'
                        : 'text-slate-500 dark:text-zinc-400 border border-transparent'
                    }`}
                  >
                    Vault Float (0% fee)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Flights / wk</label>
                  <input type="number" min="0" step="1" value={calcFlights} onChange={(e) => setCalcFlights(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Qty / flight</label>
                  <input type="number" min="0" step="1" value={calcQtyPerFlight} onChange={(e) => setCalcQtyPerFlight(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Buy cost / ea ($)</label>
                  <input type="number" min="0" step="1" value={calcBuyPrice} onChange={(e) => setCalcBuyPrice(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Trader bulk / ea ($)</label>
                  <input type="number" min="0" step="1" value={calcTraderPrice} onChange={(e) => setCalcTraderPrice(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none" />
                </div>
              </div>

              {calcFloatMode === 'market' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Market sell / ea ($)</label>
                    <input type="number" min="0" step="1" value={calcMarketPrice} onChange={(e) => setCalcMarketPrice(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Market fee (%)</label>
                    <input type="number" min="0" max="100" step="any" value={calcMarketFeePct} onChange={(e) => setCalcMarketFeePct(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none" />
                  </div>
                  <div className="col-span-2 flex items-end pb-1">
                    <span className="text-[10px] font-mono text-slate-600 dark:text-zinc-300 leading-snug">
                      Net/item after fee: <strong>{formatCurrency(calcResult.netPerMarketItem)}</strong> &bull; Sells ~<strong>{calcResult.avgMarketPerFlight.toFixed(2)}/flight</strong> ({calcResult.marketItemsSold}/wk) to cover {formatCompactCurrency(calcResult.costPerFlight)}/flight
                    </span>
                  </div>
                </div>
              )}

              {/* Result Breakdown */}
              <div className="p-2.5 rounded-xl bg-white/80 dark:bg-[#090d16]/80 border border-slate-200/80 dark:border-white/[0.08] text-[11px] font-mono space-y-1.5 tabular-nums">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-zinc-300">
                  <span>Total: <strong>{calcResult.totalItems}</strong> pcs</span>
                  <span>Stock Cost: <strong className="text-rose-600 dark:text-rose-400">-{formatCurrency(calcResult.totalBuyCost)}</strong></span>
                  <span>Gross Rev: <strong>{formatCurrency(calcResult.grossRev)}</strong></span>
                  <span>Net Profit: <strong className="text-emerald-600 dark:text-emerald-400">{formatCurrency(calcResult.netProfit)}</strong></span>
                </div>
                {calcFloatMode === 'market' ? (
                  <div className="text-[10px] text-amber-700 dark:text-amber-300 leading-relaxed">
                    Fee + spread loss: <strong>-{formatCurrency(calcResult.feeAndSpreadLoss)}/wk</strong> ({calcResult.marketItemsSold} market + {calcResult.traderItemsSold} trader). Keeping {formatCompactCurrency(calcResult.totalBuyCost)} in Vault instead costs only ~{formatCompactCurrency(calcResult.estFloatInterestCost)}/wk in missed interest.
                  </div>
                ) : (
                  <div className="text-[10px] text-emerald-700 dark:text-emerald-300 leading-relaxed">
                    Full {calcResult.totalItems} pcs sold to trader (0% fee). Keep <strong>{formatCurrency(calcResult.totalBuyCost)}</strong> liquid in Vault as weekly buying float.
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5">
                {activeBankProfit > 0 ? (
                  <label className="inline-flex items-center gap-2 text-[11px] font-mono text-slate-700 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={calcIncludeBankInt}
                      onChange={(e) => setCalcIncludeBankInt(e.target.checked)}
                      className="rounded border-slate-300 dark:border-zinc-700 text-cyan-500 w-3.5 h-3.5"
                    />
                    <span>+ Est. bank interest ({formatCompactCurrency(activeBankProfit)})</span>
                  </label>
                ) : (
                  <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                    Using {isNetTravelMode ? 'Net Travel Profit' : 'Gross Cash Flow'} mode
                  </span>
                )}

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
                  {calcFloatMode === 'vault' && calcResult.totalBuyCost > 0 && (
                    <button
                      type="button"
                      onClick={() => handleApplyCalculatedX(true)}
                      className="px-3 py-2 sm:py-1.5 rounded-lg text-[11px] font-mono font-semibold bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-800 dark:text-teal-200 transition-colors text-center"
                    >
                      Apply X + Vault Float ({formatCompactCurrency(calcResult.totalBuyCost)})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleApplyCalculatedX(false)}
                    className="px-3 py-2 sm:py-1.5 rounded-lg text-[11px] font-semibold bg-cyan-500 hover:bg-cyan-400 text-zinc-950 transition-colors text-center"
                  >
                    Apply X = {formatCurrency(calcResult.suggestedX)} ({isNetTravelMode ? 'Net' : 'Gross'})
                  </button>
                </div>
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums leading-relaxed">
                Net X: <strong>{formatCurrency(Math.round(calcResult.netProfit + calcResult.bankAdd))}</strong> &bull; Gross X: <strong>{formatCurrency(Math.round(calcResult.grossRev + calcResult.bankAdd))}</strong> (diff: {formatCurrency(Math.round(calcResult.totalBuyCost))} stock cost auto-adjusts when switching Travel Mode after saving).
              </div>
            </div>
          )}

          {/* Weekly Flights Goal Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-200/70 dark:border-white/[0.06]">
            <div>
              <label className="block text-[11px] font-mono text-slate-600 dark:text-zinc-300 mb-1">
                Weekly Flights Goal (Outbound Trips · 0 = Off)
              </label>
              <input
                type="number"
                min="0"
                max="200"
                step="1"
                value={flightsGoalInput}
                onChange={(e) => setFlightsGoalInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-base sm:text-sm font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                placeholder="14"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-600 dark:text-zinc-300 mb-1">
                Target Country
              </label>
              <select
                value={flightsCountryInput}
                onChange={(e) => setFlightsCountryInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-base sm:text-sm font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="all">All Countries (Any flight)</option>
                {flightDestinations.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name} ({d.short_name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Waterfall Preview */}
          <div
            className={`p-3 rounded-xl border text-[11px] font-mono flex flex-wrap items-center gap-x-2.5 gap-y-1.5 ${
              draftRemaining < 0
                ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                : 'bg-emerald-50/70 dark:bg-emerald-500/[0.07] border-emerald-200 dark:border-emerald-500/25 text-slate-700 dark:text-zinc-200'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 flex-wrap">
              <span><strong>X:</strong> {formatCompactCurrency(draftX)}</span>
              <span>&minus;</span>
              <span><strong>E:</strong> {formatCompactCurrency(draftE)}</span>
              <span>=</span>
              <strong className={draftRemaining < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-300'}>
                {formatCompactCurrency(draftRemaining)} left
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
              <span>
                Vault fill: <strong>{formatCompactCurrency(draftToVault)}</strong>
                {draftVaultShortfall === 0 && draftZ > 0 ? ' (full)' : ''}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-bold">
              <ArrowRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
              <span>Bank Top-Up (Y): {formatCompactCurrency(draftToBank)}</span>
            </span>
            {draftRemaining < 0 && (
              <span className="w-full text-[10px] font-semibold">
                Over-budgeted by {formatCurrency(Math.abs(draftRemaining))} — raise Income Goal (X) or lower Expense Budget (E).
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.auto_renew}
                onChange={handleToggleAutoRenew}
                className="rounded border-slate-300 dark:border-zinc-700 text-emerald-500 w-4 h-4"
              />
              <span>Auto-renew weekly cycle</span>
            </label>
            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setShowGoalEditor(false)}
                className="px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/[0.06] text-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-4 py-2 sm:py-1.5 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 shadow-md shadow-emerald-500/20 text-center"
              >
                {savingSettings ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Explicit Weekly Verdict Header + Auto-Renew Countdown */}
      <div
        className={`relative rounded-2xl p-3.5 sm:p-4 border transition-all ${
          isAchieved
            ? 'bg-emerald-50/90 dark:bg-emerald-500/[0.10] border-emerald-300/80 dark:border-emerald-500/35'
            : rolloverShort || isDeficit
            ? 'bg-rose-50/90 dark:bg-rose-500/[0.08] border-rose-300/80 dark:border-rose-500/30'
            : 'bg-sky-50/80 dark:bg-blue-500/[0.08] border-sky-200 dark:border-blue-500/25'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1.5 md:space-y-0">
            <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isAchieved
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : rolloverShort || isDeficit
                    ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                }`}
              >
                {isAchieved ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : rolloverShort || isDeficit ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-sm sm:text-base font-bold tracking-tight leading-snug ${
                      isAchieved
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : rolloverShort || isDeficit
                        ? 'text-rose-800 dark:text-rose-300'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {isAchieved
                      ? 'YES — Weekly plan achieved!'
                      : rolloverShort
                      ? `Rollover verified short — ${formatCurrency(bv.verified_topup)} added (planned ${formatCurrency(waterfall.planned_to_bank)})`
                      : isDeficit
                      ? 'Not yet — Expenses exceed income so far'
                      : `In Progress — ${verif.checks_passed || 0}/4 checks passed`}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-zinc-300 shrink-0">
                    {verif.checks_passed || 0}/{verif.total_checks || 4} verified
                  </span>
                </div>
                <p className="hidden sm:block text-xs font-mono text-slate-600 dark:text-zinc-300 mt-1">
                  Day {cycle.days_elapsed} of 7 &bull; Net saved so far: <strong>{formatCurrency(currentWeek.net_saved)}</strong>
                  {!verif.income?.passed && cycle.days_remaining > 0.1 && (
                    <> &bull; Need <strong>~{formatCurrency(cycle.needed_per_day)}/day</strong> more income to hit X</>
                  )}
                  {bv.rollover_verified && bv.kept_outside_bank > 0 && (
                    <> &bull; <strong className="text-amber-700 dark:text-amber-300">{formatCurrency(bv.kept_outside_bank)} kept outside bank</strong></>
                  )}
                </p>
              </div>
            </div>
            <p className="sm:hidden text-[11px] font-mono text-slate-600 dark:text-zinc-300 leading-relaxed">
              Day {cycle.days_elapsed} of 7 &bull; Net saved so far: <strong>{formatCurrency(currentWeek.net_saved)}</strong>
              {!verif.income?.passed && cycle.days_remaining > 0.1 && (
                <> &bull; Need <strong>~{formatCurrency(cycle.needed_per_day)}/day</strong> more income to hit X</>
              )}
              {bv.rollover_verified && bv.kept_outside_bank > 0 && (
                <> &bull; <strong className="text-amber-700 dark:text-amber-300">{formatCurrency(bv.kept_outside_bank)} kept outside bank</strong></>
              )}
            </p>
          </div>

          <div
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/80 dark:bg-[#090d16]/75 border border-slate-200/80 dark:border-white/[0.08] font-mono text-xs shrink-0 w-full md:w-auto"
            title={`Current cycle ends at ${endTct}`}
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="flex-1 flex items-center justify-between md:block gap-2">
              <span className="text-[10px] text-slate-500 dark:text-zinc-400 md:block leading-none md:mb-0.5">
                {settings.auto_renew ? 'Auto-renews in' : 'Week ends in'}
              </span>
              <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatCountdown(remainingSec)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Step Waterfall Verification Cards */}
      <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {/* ① Income Goal (X) */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate">① Income Goal (X)</span>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full border shrink-0 ${
              verif.income?.passed
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/25'
            }`}>
              {verif.income?.passed ? 'HIT' : 'OPEN'}
            </span>
          </div>
          <div className="text-[15px] sm:text-base xl:text-[17px] font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
            {currentWeek.income.total >= 0 ? '+' : ''}{formatCurrency(currentWeek.income.total)}
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${incomePct}%` }} />
          </div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block leading-snug">
            Goal: {formatCompactCurrency(waterfall.income_goal)}
            {isNetTravelMode && currentWeek.income.travel_stock_buy_cost > 0
              ? ` · Travel: ${formatCompactCurrency(currentWeek.income.travel_sales_gross)}−${formatCompactCurrency(currentWeek.income.travel_stock_buy_cost)}`
              : ` · Flowers: ${formatCompactCurrency(currentWeek.income.travel_sales)}`}
          </span>
        </div>

        {/* ② Expense Budget (E) */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate">② Expense Budget (E)</span>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full border shrink-0 ${
              verif.expense?.passed
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
            }`}>
              {verif.expense?.passed ? 'OK' : 'OVER'}
            </span>
          </div>
          <div className={`text-[15px] sm:text-base xl:text-[17px] font-mono font-bold tabular-nums truncate ${
            verif.expense?.passed ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'
          }`}>
            -{formatCurrency(currentWeek.expense.total)}
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${verif.expense?.passed ? 'bg-cyan-500' : 'bg-rose-500'}`}
              style={{ width: `${Math.min(100, expensePct)}%` }}
            />
          </div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block leading-snug">
            Budget: {formatCompactCurrency(waterfall.expense_budget)}
            {isNetTravelMode ? ' · Pure consumption' : ' · Incl. travel buys'}
          </span>
        </div>

        {/* ③ Faction Vault Emergency Target (Z) */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-teal-500 shrink-0" /> ③ Vault Target (Z)
            </span>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full border shrink-0 ${
              verif.vault?.passed
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
            }`}>
              {waterfall.vault_target <= 0 ? 'OFF' : verif.vault?.passed ? 'FULL' : 'FILL'}
            </span>
          </div>
          <div className="text-[15px] sm:text-base xl:text-[17px] font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums truncate">
            {formatCurrency(waterfall.vault_current)}
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
            <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${vaultPct}%` }} />
          </div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block leading-snug">
            {waterfall.vault_target <= 0
              ? 'Target $0 (100% goes to Bank)'
              : waterfall.vault_shortfall > 0
              ? `Need ${formatCompactCurrency(waterfall.vault_shortfall)} to reach ${formatCompactCurrency(waterfall.vault_target)}`
              : `Target ${formatCompactCurrency(waterfall.vault_target)} met · Wk flow ${currentWeek.vault_flow?.net >= 0 ? '+' : ''}${formatCompactCurrency(currentWeek.vault_flow?.net || 0)}`}
          </span>
        </div>

        {/* ④ Verified Bank Top-Up (Y) */}
        <div className="p-3 sm:p-3.5 rounded-2xl bg-blue-50/50 dark:bg-[#0d1629]/80 border border-blue-200/80 dark:border-blue-500/25 min-w-0 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] text-slate-600 dark:text-zinc-300 font-medium truncate flex items-center gap-1">
              <Landmark className="w-3 h-3 text-blue-500 shrink-0" /> ④ Bank Top-Up (Y)
            </span>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full border shrink-0 ${
              bv.status === 'verified_met'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : bv.status === 'verified_short'
                ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
                : 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/25'
            }`}>
              {bv.status === 'verified_met' ? 'VERIFIED' : bv.status === 'verified_short' ? 'SHORT' : 'PENDING'}
            </span>
          </div>
          <div className="text-[15px] sm:text-base xl:text-[17px] font-mono font-bold text-blue-700 dark:text-blue-300 tabular-nums truncate">
            {bv.rollover_verified
              ? `${bv.verified_topup >= 0 ? '+' : ''}${formatCurrency(bv.verified_topup)}`
              : `Plan: ${formatCurrency(waterfall.planned_to_bank)}`}
          </div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 block leading-snug">
            {bv.rollover_verified ? (
              <>
                Verified log 5450 ({formatLateTag(bv.hours_after_maturity)})
                {bv.kept_outside_bank > 0 && ` · Kept ${formatCompactCurrency(bv.kept_outside_bank)} outside`}
                {bv.extra_from_prior_cash > 0 && ` · +${formatCompactCurrency(bv.extra_from_prior_cash)} prior cash`}
              </>
            ) : (
              `Awaiting bank rollover · Saved so far: ${formatCompactCurrency(currentWeek.net_saved)}`
            )}
          </span>
        </div>
      </div>

      {/* Weekly Flights Goal + Unsold Travel Stock Strip */}
      <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3.5">
        <div
          className={`p-3.5 rounded-2xl border space-y-2 ${
            currentFlights.goal_target > 0 && currentFlights.goal_passed
              ? 'bg-emerald-50/75 dark:bg-emerald-500/[0.08] border-emerald-200 dark:border-emerald-500/30'
              : 'bg-teal-50/60 dark:bg-[#0b181b]/80 border-teal-200/80 dark:border-teal-500/20'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 min-w-0">
              <Plane className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="truncate">
                Weekly Flights Goal{currentFlights.goal_target > 0 ? ` — ${currentFlights.goal_country_short}` : ''}
              </span>
            </span>
            {currentFlights.goal_target > 0 ? (
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border shrink-0 ${
                  currentFlights.goal_passed
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 font-semibold'
                    : 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-500/25'
                }`}
              >
                {currentFlights.goal_passed ? 'ACHIEVED' : `${currentFlights.goal_remaining} LEFT`}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setShowGoalEditor(true)}
                className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/80 hover:bg-teal-100 dark:bg-white/[0.06] dark:hover:bg-teal-500/20 border border-teal-200 dark:border-teal-500/30 text-teal-700 dark:text-teal-300 shrink-0"
              >
                Set Goal
              </button>
            )}
          </div>

          {currentFlights.goal_target > 0 ? (
            <>
              <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  {currentFlights.goal_completed} / {currentFlights.goal_target}{' '}
                  <span className="text-[11px] font-normal text-slate-500 dark:text-zinc-400">
                    {currentFlights.goal_country_name === 'All Countries' ? 'flights' : `to ${currentFlights.goal_country_short}`}
                  </span>
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {currentFlights.goal_passed
                    ? `${currentFlights.progress_pct.toFixed(0)}% complete`
                    : `~${currentFlights.needed_per_day}/day needed`}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${currentFlights.goal_passed ? 'bg-emerald-500' : 'bg-teal-500'}`}
                  style={{ width: `${Math.min(100, Math.max(0, currentFlights.progress_pct || 0))}%` }}
                />
              </div>
            </>
          ) : (
            <div className="font-mono text-xs text-slate-600 dark:text-zinc-300">
              <strong className="text-slate-900 dark:text-white">{currentFlights.total_flights}</strong> outbound flight{currentFlights.total_flights === 1 ? '' : 's'} this week (no target set yet)
            </div>
          )}

          {currentFlights.by_country?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {currentFlights.by_country.slice(0, 5).map((c) => (
                <span
                  key={c.country_id}
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    currentFlights.goal_country_id === c.country_id
                      ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30 font-semibold'
                      : 'bg-white/70 dark:bg-white/[0.04] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  {c.short_name}: {c.count}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-50/75 dark:bg-[#1a160c]/75 border border-amber-200/80 dark:border-amber-500/20 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              Unsold Travel Stock
            </span>
            <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300">
              {currentWeek.unsold_travel_stock?.total_qty || 0} pcs held
            </span>
          </div>
          <div className="text-base sm:text-lg font-mono font-bold text-amber-700 dark:text-amber-300 tabular-nums">
            {currentWeek.unsold_travel_stock?.estimated_value > 0
              ? `~${formatCurrency(currentWeek.unsold_travel_stock.estimated_value)}`
              : '$0'}
          </div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400">
            {currentWeek.unsold_travel_stock?.total_qty > 0
              ? 'Estimated market value of flowers/plushies bought this week awaiting sale'
              : 'All flowers/plushies bought this week have been sold'}
          </span>
        </div>
      </div>

      {/* 8-Week Income vs Expense SVG Chart */}
      <div className="relative rounded-2xl p-3.5 sm:p-4 bg-slate-50/80 dark:bg-[#090d16]/75 border border-slate-200/80 dark:border-white/[0.07]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
                8-Week Income vs. Expense Trend
              </h2>
            </div>
            <span className="sm:hidden text-[10px] font-mono text-slate-400 dark:text-zinc-500 shrink-0">
              Tap bar · Swipe ↔
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono text-slate-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Income ({isNetTravelMode ? 'Net Travel' : 'Gross'})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Expenses
            </span>
            {incomeGoalVal > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-dashed border-cyan-500 inline-block" /> Goal X ({formatCompactCurrency(incomeGoalVal)})
              </span>
            )}
          </div>
        </div>

        <div className="relative w-full overflow-x-auto pb-1">
          {hoveredWeekIdx !== null && weeks[hoveredWeekIdx] && (() => {
            const hw = weeks[hoveredWeekIdx];
            const pctLeft = ((padL + slotW * hoveredWeekIdx + slotW / 2) / svgW) * 100;
            const alignRight = hoveredWeekIdx >= weeks.length - 2;
            const alignLeft = hoveredWeekIdx <= 1;
            const posClass = alignRight
              ? '-translate-x-full'
              : alignLeft
              ? 'translate-x-0'
              : '-translate-x-1/2';

            return (
              <div
                className={`pointer-events-none hidden sm:block absolute top-2 z-20 min-w-[205px] rounded-xl bg-white/95 dark:bg-[#0c1220]/95 backdrop-blur-md border border-slate-200 dark:border-white/[0.12] shadow-xl p-2.5 text-[11px] font-mono tabular-nums ${posClass}`}
                style={{ left: `${pctLeft}%` }}
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-slate-200/80 dark:border-white/[0.08]">
                  <span className="font-semibold text-slate-900 dark:text-white">{hw.label}</span>
                  {hw.is_current && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-300">LIVE</span>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-zinc-400">Total Income</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {hw.income.total >= 0 ? '+' : ''}{formatCurrency(hw.income.total)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-zinc-400">Total Expense</span>
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      -{formatCurrency(hw.expense.total)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200/80 dark:border-white/[0.08]">
                    <span className="text-slate-600 dark:text-zinc-300">Net Saved</span>
                    <span className={`font-bold ${hw.net_saved >= 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-400'}`}>
                      {hw.net_saved >= 0 ? '+' : ''}{formatCurrency(hw.net_saved)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[460px] sm:min-w-0 h-auto select-none"
            role="img"
            aria-label="8-week income versus expenses comparison chart"
          >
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
                    {formatCompactCurrency(chartMaxVal * t)}
                  </text>
                </g>
              );
            })}

            {goalY !== null && (
              <line
                x1={padL}
                x2={svgW - padR}
                y1={goalY}
                y2={goalY}
                stroke="#06b6d4"
                strokeDasharray="5 4"
                strokeWidth="1.5"
                strokeOpacity="0.85"
              />
            )}

            {weeks.map((w, idx) => {
              const cx = padL + slotW * idx + slotW / 2;
              const incH = Math.max(0, (Math.max(0, w.income.total) / chartMaxVal) * plotH);
              const expH = Math.max(0, (w.expense.total / chartMaxVal) * plotH);
              const isSelected = idx === activeWeekIdx;
              const wBv = w.bank_verification || {};

              return (
                <g
                  key={w.key}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredWeekIdx(idx)}
                  onMouseLeave={() => setHoveredWeekIdx(null)}
                  onClick={() => setSelectedWeekIdx(idx)}
                >
                  <rect
                    x={padL + slotW * idx + 2}
                    y={padT}
                    width={slotW - 4}
                    height={plotH + 26}
                    rx="8"
                    className={
                      isSelected
                        ? 'fill-slate-900/[0.05] dark:fill-white/[0.05]'
                        : 'fill-transparent hover:fill-slate-900/[0.03] dark:hover:fill-white/[0.03]'
                    }
                  />
                  <rect x={cx - barW - 2} y={padT + plotH - incH} width={barW} height={Math.max(incH, w.income.total > 0 ? 2 : 0)} rx="4" fill="#10b981" opacity={isSelected ? 1 : 0.82} />
                  {w.income.total !== 0 && (
                    <text
                      x={cx - 2}
                      y={Math.max(padT + 8, padT + plotH - incH - 5)}
                      textAnchor="end"
                      className={`text-[9px] font-mono tabular-nums ${
                        isSelected
                          ? 'fill-emerald-600 dark:fill-emerald-300 font-bold'
                          : 'fill-slate-700 dark:fill-zinc-200 font-semibold'
                      }`}
                    >
                      {formatRoundCompact(w.income.total)}
                    </text>
                  )}
                  <rect x={cx + 2} y={padT + plotH - expH} width={barW} height={Math.max(expH, w.expense.total > 0 ? 2 : 0)} rx="4" fill="#f43f5e" opacity={isSelected ? 1 : 0.82} />
                  {w.expense.total > 0 && (
                    <text
                      x={cx + 2}
                      y={Math.max(padT + 8, padT + plotH - expH - 5)}
                      textAnchor="start"
                      className={`text-[9px] font-mono tabular-nums ${
                        isSelected
                          ? 'fill-rose-600 dark:fill-rose-300 font-bold'
                          : 'fill-slate-600 dark:fill-zinc-300 font-semibold'
                      }`}
                    >
                      {formatRoundCompact(w.expense.total)}
                    </text>
                  )}
                  <circle
                    cx={cx}
                    cy={padT - 12}
                    r="4"
                    fill={
                      w.goal_achieved
                        ? '#10b981'
                        : wBv.status === 'verified_short'
                        ? '#f59e0b'
                        : w.is_current
                        ? '#3b82f6'
                        : '#94a3b8'
                    }
                  />
                  <text
                    x={cx}
                    y={svgH - 18}
                    textAnchor="middle"
                    className={`text-[10px] font-mono ${w.is_current || isSelected ? 'fill-slate-900 dark:fill-white font-semibold' : 'fill-slate-500 dark:fill-zinc-400'}`}
                  >
                    {w.is_current ? 'This Wk' : w.short_label}
                  </text>
                  <text
                    x={cx}
                    y={svgH - 6}
                    textAnchor="middle"
                    className={`text-[9px] font-mono ${w.net_saved >= 0 ? 'fill-emerald-600 dark:fill-emerald-400' : 'fill-rose-600 dark:fill-rose-400'}`}
                  >
                    {w.net_saved >= 0 ? '+' : ''}{formatCompactCurrency(w.net_saved)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Inspected Week Breakdown Strip */}
        {inspectedWeek && (
          <div className="mt-3 p-3 rounded-xl bg-white/90 dark:bg-[#0c1220]/90 border border-slate-200/80 dark:border-white/[0.07] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-[11px] font-mono">
            <div className="flex items-center justify-between sm:justify-start gap-2 flex-wrap">
              <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                {inspectedWeek.label}
                {inspectedWeek.is_current && (
                  <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-300 text-[9px]">LIVE</span>
                )}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                {inspectedWeek.verification?.checks_passed || 0}/4 checks
              </span>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-4 gap-y-1.5 tabular-nums text-slate-600 dark:text-zinc-400">
              <span>
                {isNetTravelMode ? 'Travel Profit' : 'Travel Sales'}:{' '}
                <strong className={inspectedWeek.income.travel_sales >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                  {inspectedWeek.income.travel_sales >= 0 ? '+' : ''}{formatCompactCurrency(inspectedWeek.income.travel_sales)}
                </strong>
              </span>
              <span>Bank Int: <strong className="text-blue-600 dark:text-blue-400">+{formatCompactCurrency(inspectedWeek.income.bank_interest)}</strong></span>
              <span className="col-span-2 sm:col-span-1">
                Bank Top-Up:{' '}
                {inspectedWeek.bank_verification?.rollover_verified ? (
                  <strong className="text-blue-600 dark:text-blue-300">
                    +{formatCompactCurrency(inspectedWeek.bank_verification.verified_topup)}
                    {inspectedWeek.bank_verification.kept_outside_bank > 0 && ` (kept ${formatCompactCurrency(inspectedWeek.bank_verification.kept_outside_bank)})`}
                  </strong>
                ) : (
                  <strong className="text-slate-400 dark:text-zinc-500">Pending</strong>
                )}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Planned Weekly Item Budgets Section (Xanax, Candies, Rehab, Upkeep...) */}
      <div className="relative space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
              Planned Weekly Expense Items
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-white/[0.08]">
                {budgetItems.length} item{budgetItems.length === 1 ? '' : 's'} &bull; {formatCurrency(currentWeek.planned_items_total)}/wk
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Auto-matches your synced Torn purchases every week (carries over automatically on renewal)
            </p>
          </div>

          <button
            type="button"
            onClick={openBlankAdd}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-all shadow-md shadow-emerald-500/20 w-full sm:w-auto sm:self-auto shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add Budget Item
          </button>
        </div>

        {/* Quick-Add Preset Chips */}
        {presets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500 mr-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Quick add:
            </span>
            {presets.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => openPresetAdd(preset)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-full text-[11px] font-mono bg-slate-100 hover:bg-emerald-50 dark:bg-white/[0.04] dark:hover:bg-emerald-500/15 border border-slate-200 hover:border-emerald-300 dark:border-white/[0.08] dark:hover:border-emerald-500/30 text-slate-700 hover:text-emerald-700 dark:text-zinc-300 dark:hover:text-emerald-300 transition-colors"
                title={`Estimated from ${preset.price_source === 'your_history' ? 'your purchase history' : 'Torn market value'}: ${formatCurrency(preset.unit_price)} each`}
              >
                <Plus className="w-3 h-3" />
                {preset.label}
                {preset.weekly_budget > 0 && (
                  <span className="text-slate-400 dark:text-zinc-500">({formatCompactCurrency(preset.weekly_budget)})</span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Inline Add / Edit Form */}
        {showItemForm && (
          <form
            onSubmit={handleSubmitItem}
            className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/95 dark:bg-[#0b1120]/95 border border-emerald-200/80 dark:border-emerald-500/25 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                {editingItemId ? 'Edit Budget Item' : 'Add Weekly Budget Item'}
              </span>
              <button type="button" onClick={() => { setShowItemForm(false); setEditingItemId(null); }} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
              <div className="col-span-2">
                <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Item / Expense Name</label>
                <input
                  type="text"
                  value={formState.label}
                  onChange={(e) => handleFormField('label', e.target.value)}
                  placeholder="e.g. Xanax or Candies"
                  className="w-full px-3 py-2 rounded-xl text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                  required
                />
              </div>

              <div className="col-span-2 lg:col-span-1">
                <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Category</label>
                <select
                  value={formState.category}
                  onChange={(e) => handleFormField('category', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="drug">Drug (Xanax, etc.)</option>
                  <option value="candy">Candy</option>
                  <option value="alcohol">Alcohol</option>
                  <option value="medical">Medical</option>
                  <option value="operating">Operating / Upkeep / Rehab</option>
                  <option value="travel">Travel Abroad</option>
                  <option value="item">Other Item</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Qty / Week</label>
                <input
                  type="number"
                  min="1"
                  value={formState.planned_qty}
                  onChange={(e) => handleFormField('planned_qty', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Est. Unit Price ($)</label>
                <input
                  type="number"
                  min="0"
                  value={formState.unit_price}
                  onChange={(e) => handleFormField('unit_price', e.target.value)}
                  placeholder="825000"
                  className="w-full px-3 py-2 rounded-xl text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="col-span-2 lg:col-span-1">
                <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Weekly Budget ($)</label>
                <input
                  type="number"
                  min="0"
                  value={formState.weekly_budget}
                  onChange={(e) => handleFormField('weekly_budget', e.target.value)}
                  placeholder="Auto"
                  className="w-full px-3 py-2 rounded-xl text-base sm:text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>

            {formError && <p className="text-xs font-mono text-rose-600 dark:text-rose-400">{formError}</p>}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                {formState.item_id
                  ? `Exact Torn item match (#${formState.item_id})`
                  : `Auto-matches by ${formState.category} category & name`}
              </span>
              <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                <button type="button" onClick={() => { setShowItemForm(false); setEditingItemId(null); }} className="px-3 py-2 sm:py-1.5 rounded-xl text-xs font-mono text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/[0.06] text-center">
                  Cancel
                </button>
                <button type="submit" disabled={savingItem} className="inline-flex items-center justify-center gap-1 px-4 py-2 sm:py-1.5 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950">
                  <Check className="w-3.5 h-3.5" />
                  {savingItem ? 'Saving...' : editingItemId ? 'Update Item' : 'Save Item'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Mobile Cards View — Budget Items */}
        <div className="space-y-2.5 md:hidden">
          {budgetItems.length === 0 ? (
            <div className="py-7 px-4 text-center text-xs font-mono text-slate-500 dark:text-zinc-400 rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/60 dark:bg-[#090d16]/60">
              No planned weekly items yet. Use the quick-add chips above (like <strong>Xanax</strong> or <strong>Candies</strong>) to build your Expense Budget (E).
            </div>
          ) : (
            budgetItems.map((item) => {
              const catMeta = CATEGORY_META[item.category] || CATEGORY_META.item;
              const barPct = Math.min(100, Math.max(0, item.percent_used || 0));
              const barColor =
                item.status === 'over_budget'
                  ? 'bg-rose-500'
                  : item.status === 'near_limit'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-[#090d16]/75 font-mono text-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-900 dark:text-white truncate">{item.label}</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full border shrink-0 ${catMeta.badge}`}>{catMeta.label}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                        Plan: {item.planned_qty} × {formatCompactCurrency(item.unit_price)} &bull; {item.actual_qty} bought
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditItem(item)}
                        className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:text-zinc-400 dark:hover:text-emerald-300 dark:hover:bg-emerald-500/10 transition-colors"
                        title="Edit item"
                        aria-label={`Edit ${item.label}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={deletingId === item.id}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-zinc-400 dark:hover:text-rose-300 dark:hover:bg-rose-500/10 disabled:opacity-40 transition-colors"
                        title="Remove item"
                        aria-label={`Delete ${item.label}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-2 tabular-nums">
                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 block">Spent</span>
                      <span className={item.status === 'over_budget' ? 'font-bold text-rose-600 dark:text-rose-400 text-sm' : 'font-bold text-slate-900 dark:text-white text-sm'}>
                        {formatCurrency(item.actual_spent)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 block">Budget</span>
                      <span className="font-semibold text-slate-700 dark:text-zinc-200">
                        {formatCurrency(item.weekly_budget)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] mb-1 tabular-nums">
                      <span className={item.status === 'over_budget' ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-500 dark:text-zinc-400'}>
                        {item.percent_used.toFixed(0)}% used
                      </span>
                      <span className="text-slate-500 dark:text-zinc-400">
                        {item.remaining_budget >= 0
                          ? `${formatCompactCurrency(item.remaining_budget)} left`
                          : `${formatCompactCurrency(Math.abs(item.remaining_budget))} over`}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${barPct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {currentWeek.unbudgeted_spent > 0 && (
            <div className="p-3 rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] font-mono text-xs flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-slate-700 dark:text-zinc-300 font-medium">Other / Unbudgeted</div>
                <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                  Total wk expense: <strong className="text-slate-700 dark:text-zinc-200">{formatCurrency(currentWeek.expense.total)}</strong>
                  {!isNetTravelMode && currentWeek.expense.travel_abroad > 0 && ` (incl. ${formatCompactCurrency(currentWeek.expense.travel_abroad)} travel)`}
                </div>
              </div>
              <span className="font-bold tabular-nums text-amber-700 dark:text-amber-300 shrink-0">
                {formatCurrency(currentWeek.unbudgeted_spent)}
              </span>
            </div>
          )}
        </div>

        {/* Desktop Budget Items Table */}
        <div className="hidden md:block rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/60 dark:bg-[#090d16]/60 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.07] text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 bg-slate-50/80 dark:bg-white/[0.02]">
                <th className="py-2.5 px-4">Item / Category</th>
                <th className="py-2.5 px-3 text-right">Plan (Qty × Price)</th>
                <th className="py-2.5 px-3 text-right">Budget</th>
                <th className="py-2.5 px-3 text-right">Spent (This Wk)</th>
                <th className="py-2.5 px-3 w-44">Progress</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05] text-xs font-mono">
              {budgetItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-slate-500 dark:text-zinc-400">
                    No planned weekly items yet. Use the quick-add chips above (like <strong>Xanax</strong> or <strong>Candies</strong>) to build your Expense Budget (E).
                  </td>
                </tr>
              ) : (
                budgetItems.map((item) => {
                  const catMeta = CATEGORY_META[item.category] || CATEGORY_META.item;
                  const barPct = Math.min(100, Math.max(0, item.percent_used || 0));
                  const barColor =
                    item.status === 'over_budget'
                      ? 'bg-rose-500'
                      : item.status === 'near_limit'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-slate-900 dark:text-white truncate">{item.label}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full border shrink-0 ${catMeta.badge}`}>{catMeta.label}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                        {item.planned_qty} × {formatCompactCurrency(item.unit_price)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-800 dark:text-zinc-200 tabular-nums whitespace-nowrap">
                        {formatCurrency(item.weekly_budget)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className={item.status === 'over_budget' ? 'font-bold text-rose-600 dark:text-rose-400' : 'font-semibold text-slate-900 dark:text-white'}>
                          {formatCurrency(item.actual_spent)}
                        </div>
                        <div className="text-[10px] text-slate-400 dark:text-zinc-500">{item.actual_qty} bought</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className={item.status === 'over_budget' ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-500 dark:text-zinc-400'}>
                            {item.percent_used.toFixed(0)}%
                          </span>
                          <span className="text-slate-400 dark:text-zinc-500">
                            {item.remaining_budget >= 0
                              ? `${formatCompactCurrency(item.remaining_budget)} left`
                              : `${formatCompactCurrency(Math.abs(item.remaining_budget))} over`}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${barPct}%` }} />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openEditItem(item)} className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:text-zinc-400 dark:hover:text-emerald-300 dark:hover:bg-emerald-500/10 transition-colors" title="Edit item" aria-label={`Edit ${item.label}`}>
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleDelete(item.id)} disabled={deletingId === item.id} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-zinc-400 dark:hover:text-rose-300 dark:hover:bg-rose-500/10 disabled:opacity-40 transition-colors" title="Remove item" aria-label={`Delete ${item.label}`}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}

              {currentWeek.unbudgeted_spent > 0 && (
                <tr className="bg-slate-50/60 dark:bg-white/[0.02] text-slate-600 dark:text-zinc-400">
                  <td className="py-2.5 px-4" colSpan={3}>
                    Other / Unbudgeted Spending This Week
                    {!isNetTravelMode && currentWeek.expense.travel_abroad > 0 && (
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 ml-1.5">
                        (incl. {formatCompactCurrency(currentWeek.expense.travel_abroad)} travel buys)
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                    {formatCurrency(currentWeek.unbudgeted_spent)}
                  </td>
                  <td className="py-2.5 px-3 text-[10px] text-slate-400 dark:text-zinc-500" colSpan={2}>
                    Total wk expense: <strong className="text-slate-700 dark:text-zinc-200">{formatCurrency(currentWeek.expense.total)}</strong>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verified Weekly History Table */}
      <div className="relative space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
            Weekly History &amp; Verified Rollovers (Auto-Renewed)
          </h2>
        </div>

        {/* Mobile Cards View — Weekly History */}
        <div className="space-y-2.5 md:hidden">
          {[...weeks].reverse().map((w) => {
            const wbv = w.bank_verification || {};
            const isSelected = w.index === activeWeekIdx;
            return (
              <button
                key={w.key}
                type="button"
                onClick={() => setSelectedWeekIdx(w.index)}
                className={`w-full text-left p-3.5 rounded-2xl border font-mono text-xs space-y-2.5 transition-colors ${
                  isSelected
                    ? 'bg-emerald-50/70 dark:bg-emerald-500/[0.08] border-emerald-300/80 dark:border-emerald-500/35'
                    : 'bg-white/70 dark:bg-[#090d16]/75 border-slate-200/80 dark:border-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="font-semibold text-slate-900 dark:text-white">{w.label}</span>
                    {w.is_current && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/25">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="shrink-0">
                    {w.goal_achieved ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Achieved
                      </span>
                    ) : wbv.status === 'verified_short' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/25">
                        Short
                      </span>
                    ) : w.is_current ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
                        <Clock className="w-3 h-3" /> {w.verification?.checks_passed || 0}/4
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-white/[0.08]">
                        Missed
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  <div>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 block">Income</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      {w.income.total >= 0 ? '+' : ''}{formatCompactCurrency(w.income.total)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 block">Expenses</span>
                    <span className="text-rose-600 dark:text-rose-400 font-semibold">
                      -{formatCompactCurrency(w.expense.total)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 block">Net Saved</span>
                    <span className={`font-bold ${w.net_saved >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'}`}>
                      {w.net_saved >= 0 ? '+' : ''}{formatCompactCurrency(w.net_saved)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.05] text-[10.5px] tabular-nums">
                  <div className="flex items-center gap-2.5 text-slate-500 dark:text-zinc-400">
                    <span>
                      Vault:{' '}
                      <strong className="text-teal-600 dark:text-teal-400">
                        {(w.vault_flow?.net || 0) >= 0 ? '+' : ''}{formatCompactCurrency(w.vault_flow?.net || 0)}
                      </strong>
                    </span>
                    <span>
                      Flights:{' '}
                      {w.flights?.goal_target > 0 ? (
                        <strong className={w.flights.goal_passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-zinc-200'}>
                          {w.flights.goal_completed}/{w.flights.goal_target} {w.flights.goal_country_short}
                        </strong>
                      ) : (
                        <strong className="text-slate-700 dark:text-zinc-200">{w.flights?.total_flights || 0}</strong>
                      )}
                    </span>
                  </div>
                  <div className="text-right">
                    {wbv.rollover_verified ? (
                      <span className={wbv.status === 'verified_met' ? 'font-bold text-blue-600 dark:text-blue-300' : 'font-bold text-amber-600 dark:text-amber-300'}>
                        {wbv.verified_topup >= 0 ? '+' : ''}{formatCompactCurrency(wbv.verified_topup)}
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-zinc-500">Top-up: Pending</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Desktop Weekly History Table */}
        <div className="hidden md:block rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/60 dark:bg-[#090d16]/60 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.07] text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 bg-slate-50/80 dark:bg-white/[0.02]">
                <th className="py-2.5 px-4">Week Window (TCT)</th>
                <th className="py-2.5 px-3 text-right">Income</th>
                <th className="py-2.5 px-3 text-right">Expenses</th>
                <th className="py-2.5 px-3 text-right">Net Saved</th>
                <th className="py-2.5 px-3 text-right">Vault Flow</th>
                <th className="py-2.5 px-3 text-right">Flights</th>
                <th className="py-2.5 px-3 text-right">Verified Bank Top-Up</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05] text-xs font-mono">
              {[...weeks].reverse().map((w) => {
                const wbv = w.bank_verification || {};
                return (
                  <tr
                    key={w.key}
                    onClick={() => setSelectedWeekIdx(w.index)}
                    className={`cursor-pointer transition-colors ${
                      w.index === activeWeekIdx ? 'bg-emerald-50/50 dark:bg-emerald-500/[0.06]' : 'hover:bg-slate-50/80 dark:hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="py-2.5 px-4 whitespace-nowrap text-slate-800 dark:text-zinc-200 font-medium">
                      {w.label}
                      {w.is_current && (
                        <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/25">Current</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                      {w.income.total >= 0 ? '+' : ''}{formatCurrency(w.income.total)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-600 dark:text-rose-400 tabular-nums whitespace-nowrap">
                      -{formatCurrency(w.expense.total)}
                    </td>
                    <td className={`py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap ${w.net_saved >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'}`}>
                      {w.net_saved >= 0 ? '+' : ''}{formatCurrency(w.net_saved)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-teal-600 dark:text-teal-400 tabular-nums whitespace-nowrap">
                      {(w.vault_flow?.net || 0) >= 0 ? '+' : ''}{formatCompactCurrency(w.vault_flow?.net || 0)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                      {w.flights?.goal_target > 0 ? (
                        <span className={w.flights.goal_passed ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-600 dark:text-zinc-300'}>
                          {w.flights.goal_completed}/{w.flights.goal_target}{' '}
                          <span className="text-[10px] text-slate-400 dark:text-zinc-500">{w.flights.goal_country_short}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-zinc-400">{w.flights?.total_flights || 0}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                      {wbv.rollover_verified ? (
                        <div>
                          <span className={wbv.status === 'verified_met' ? 'font-bold text-blue-600 dark:text-blue-300' : 'font-bold text-amber-600 dark:text-amber-300'}>
                            {wbv.verified_topup >= 0 ? '+' : ''}{formatCurrency(wbv.verified_topup)}
                          </span>
                          <span className="block text-[9px] text-slate-400 dark:text-zinc-500">
                            {formatLateTag(wbv.hours_after_maturity)}
                            {wbv.kept_outside_bank > 0 && ` · Kept ${formatCompactCurrency(wbv.kept_outside_bank)}`}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 dark:text-zinc-500">Pending</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {w.goal_achieved ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Achieved
                        </span>
                      ) : wbv.status === 'verified_short' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/25">
                          Short
                        </span>
                      ) : w.is_current ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
                          <Clock className="w-3 h-3" /> {w.verification?.checks_passed || 0}/4
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-white/[0.08]">
                          Missed
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
