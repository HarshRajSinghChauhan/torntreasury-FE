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
  TrendingUp,
  TrendingDown,
  Wallet,
  Plane,
  Flame,
  Calendar,
  X,
  Check,
  Sparkles,
  BarChart3,
} from 'lucide-react';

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
  const [goalInput, setGoalInput] = useState('');
  const [expenseCapInput, setExpenseCapInput] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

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
    if (data?.settings && !showGoalEditor) {
      setGoalInput(String(data.settings.weekly_savings_goal ?? 5000000));
      setExpenseCapInput(String(data.settings.weekly_expense_budget ?? 0));
    }
  }, [data?.settings, showGoalEditor]);

  const weeks = data?.weeks || [];
  const activeWeekIdx = hoveredWeekIdx !== null
    ? hoveredWeekIdx
    : (selectedWeekIdx !== null && weeks[selectedWeekIdx] ? selectedWeekIdx : Math.max(0, weeks.length - 1));
  const inspectedWeek = weeks[activeWeekIdx] || data?.current_week || null;

  const chartMaxVal = useMemo(() => {
    const goal = data?.settings?.weekly_savings_goal || 0;
    const maxWeek = weeks.reduce(
      (m, w) => Math.max(m, w.income?.total || 0, w.expense?.total || 0, Math.abs(w.net_saved || 0)),
      0
    );
    return Math.max(100000, goal * 1.15, maxWeek * 1.12);
  }, [weeks, data?.settings?.weekly_savings_goal]);

  if (!data) {
    return (
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 animate-pulse border-emerald-200/70 dark:border-emerald-500/20">
        <div className="h-6 w-60 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-24 bg-slate-200/70 dark:bg-zinc-800/40 rounded-2xl mb-4"></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-200/70 dark:bg-zinc-800/30 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  const { settings, cycle, current_week: currentWeek, budget_items: budgetItems = [], presets = [] } = data;
  const goalTarget = settings.weekly_savings_goal || 0;
  const isAchieved = currentWeek.goal_achieved;
  const isDeficit = currentWeek.net_saved < 0;
  const progressBarPct = goalTarget > 0
    ? Math.min(100, Math.max(0, (currentWeek.net_saved / goalTarget) * 100))
    : 100;

  const handleSaveGoalSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onUpdateSettings({
        weekly_savings_goal: Math.max(0, parseFloat(goalInput) || 0),
        weekly_expense_budget: Math.max(0, parseFloat(expenseCapInput) || 0),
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

  const handleToggleTravelCosts = async () => {
    if (savingSettings) return;
    setSavingSettings(true);
    try {
      await onUpdateSettings({
        include_travel_costs_in_expense: !settings.include_travel_costs_in_expense,
      });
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
    const weeklyBudget = formState.weekly_budget !== ''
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

  // SVG chart dimensions for 8-week Income vs Expense
  const svgW = 760;
  const svgH = 240;
  const padL = 54;
  const padR = 16;
  const padT = 20;
  const padB = 40;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const slotW = weeks.length > 0 ? plotW / weeks.length : plotW;
  const barW = Math.min(24, Math.max(10, slotW * 0.26));
  const goalY = goalTarget > 0 ? padT + plotH - Math.min(1, goalTarget / chartMaxVal) * plotH : null;

  const { tct: endTct } = formatTornTimestamp(cycle.end_ts);

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-emerald-200/80 dark:border-emerald-500/20 space-y-5">
      {/* Ambient Radial Glows */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-emerald-500/[0.09] dark:bg-emerald-500/[0.11] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 right-1/4 w-72 h-72 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.06] rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.07]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 shadow-sm">
            <Target className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
              Weekly Budget &amp; Savings Goal
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25">
                {cycle.label}
              </span>
              {cycle.streak_weeks > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/25">
                  <Flame className="w-3 h-3" /> {cycle.streak_weeks} wk streak
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Plan Xanax, candies &amp; weekly spending against flower/travel sales and bank interest profit
            </p>
          </div>
        </div>

        {/* Cycle & Goal Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-xl text-[11px] font-mono">
            <button
              type="button"
              onClick={() => handleToggleCycleMode('calendar_week')}
              disabled={savingSettings}
              className={`px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                settings.cycle_mode === 'calendar_week'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Mon–Sun Week
            </button>
            <button
              type="button"
              onClick={() => handleToggleCycleMode('bank_cycle')}
              disabled={savingSettings}
              className={`px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                settings.cycle_mode === 'bank_cycle'
                  ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/25'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              Bank Cycle
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGoalEditor((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-200 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Edit Goal
          </button>
        </div>
      </div>

      {/* Expandable Goal Settings Editor */}
      {showGoalEditor && (
        <form
          onSubmit={handleSaveGoalSettings}
          className="relative p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0b1120]/90 border border-emerald-200/80 dark:border-emerald-500/25 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 dark:text-white">
              Weekly Goal &amp; Tracking Preferences
            </span>
            <button
              type="button"
              onClick={() => setShowGoalEditor(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Close goal editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">
                Weekly Savings Goal ($)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                placeholder="5000000"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">
                Weekly Spend Cap ($ — 0 = Auto)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={expenseCapInput}
                onChange={(e) => setExpenseCapInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                placeholder="0"
              />
            </div>

            <div className="flex flex-col gap-2 py-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.include_travel_costs_in_expense}
                  onChange={handleToggleTravelCosts}
                  className="rounded border-slate-300 dark:border-zinc-700 text-emerald-500 w-4 h-4"
                />
                <span>Count travel buys in expense</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.auto_renew}
                  onChange={handleToggleAutoRenew}
                  className="rounded border-slate-300 dark:border-zinc-700 text-emerald-500 w-4 h-4"
                />
                <span>Auto-renew weekly cycle</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowGoalEditor(false)}
                className="px-3 py-2 rounded-xl text-xs font-mono text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 shadow-md shadow-emerald-500/20"
              >
                {savingSettings ? 'Saving...' : 'Save Goal'}
              </button>
            </div>
          </div>

          {cycle.requested_mode === 'bank_cycle' && cycle.effective_mode !== 'bank_cycle' && (
            <p className="text-[11px] font-mono text-amber-700 dark:text-amber-300">
              No active bank investment found yet — temporarily showing Mon–Sun TCT week until a City Bank term starts.
            </p>
          )}
        </form>
      )}

      {/* Explicit Weekly Goal Verdict Banner (YES / IN PROGRESS / DEFICIT) */}
      <div
        className={`relative rounded-2xl p-4 sm:p-5 border transition-all ${
          isAchieved
            ? 'bg-emerald-50/90 dark:bg-emerald-500/[0.10] border-emerald-300/80 dark:border-emerald-500/35'
            : isDeficit
            ? 'bg-rose-50/90 dark:bg-rose-500/[0.09] border-rose-300/80 dark:border-rose-500/30'
            : 'bg-sky-50/80 dark:bg-blue-500/[0.08] border-sky-200 dark:border-blue-500/25'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                isAchieved
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  : isDeficit
                  ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                  : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
              }`}
            >
              {isAchieved ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : isDeficit ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Clock className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-sm sm:text-base font-bold tracking-tight ${
                    isAchieved
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : isDeficit
                      ? 'text-rose-800 dark:text-rose-300'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {isAchieved
                    ? 'YES — You have achieved your weekly savings goal!'
                    : isDeficit
                    ? 'Not yet — Spending exceeds income this week'
                    : `In Progress — ${formatCurrency(currentWeek.goal_remaining)} more to reach your goal`}
                </span>
              </div>
              <p className="text-xs font-mono text-slate-600 dark:text-zinc-300 mt-1">
                {isAchieved ? (
                  <>
                    Saved <strong className="text-emerald-700 dark:text-emerald-300">{formatCurrency(currentWeek.net_saved)}</strong> vs{' '}
                    {formatCurrency(goalTarget)} goal (<strong className="text-emerald-700 dark:text-emerald-300">+{formatCurrency(currentWeek.goal_surplus)} surplus</strong>)
                  </>
                ) : (
                  <>
                    Net saved: <strong>{formatCurrency(currentWeek.net_saved)}</strong> / {formatCurrency(goalTarget)} goal &bull; Day {cycle.days_elapsed} of 7 &bull; Need{' '}
                    <strong className={isDeficit ? 'text-rose-700 dark:text-rose-300' : 'text-blue-700 dark:text-blue-300'}>
                      ~{formatCurrency(cycle.needed_per_day)}/day
                    </strong>
                  </>
                )}
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/80 dark:bg-[#090d16]/75 border border-slate-200/80 dark:border-white/[0.08] font-mono text-xs shrink-0 self-start md:self-auto"
            title={`Current cycle ends at ${endTct}`}
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-500 dark:text-zinc-400 block leading-none mb-0.5">
                {settings.auto_renew ? 'Auto-renews in' : 'Week ends in'}
              </span>
              <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatCountdown(remainingSec)}
              </span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
            <span className="text-slate-600 dark:text-zinc-400">
              Goal Progress: <strong className="text-slate-900 dark:text-white">{Math.max(0, currentWeek.goal_progress_pct).toFixed(1)}%</strong>
            </span>
            <span className="text-slate-500 dark:text-zinc-400">
              Week Elapsed: <strong className="text-slate-700 dark:text-zinc-300">{cycle.progress_pct.toFixed(0)}%</strong>
            </span>
          </div>
          <div className="relative w-full h-3 rounded-full bg-slate-200/90 dark:bg-zinc-900/90 border border-slate-300/60 dark:border-white/[0.06] overflow-hidden p-[1px]">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isAchieved
                  ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400'
                  : isDeficit
                  ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                  : 'bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400'
              }`}
              style={{ width: `${progressBarPct}%` }}
            />
            {/* Pace marker showing how far into the 7-day week we are */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-slate-800/50 dark:bg-white/60"
              style={{ left: `${Math.min(99.5, Math.max(0.5, cycle.progress_pct))}%` }}
              title={`Time pace marker (${cycle.progress_pct.toFixed(0)}% of week elapsed)`}
            />
          </div>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Weekly Income</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="text-sm sm:text-base xl:text-[17px] font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums whitespace-nowrap">
            +{formatCurrency(currentWeek.income.total)}
          </div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block truncate mt-1">
            Flowers: {formatCompactCurrency(currentWeek.income.travel_sales)} &bull; Bank: {formatCompactCurrency(currentWeek.income.bank_interest)}
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Weekly Expenses</span>
            <TrendingDown className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
          </div>
          <div className="text-sm sm:text-base xl:text-[17px] font-mono font-bold text-rose-600 dark:text-rose-400 mt-1.5 tabular-nums whitespace-nowrap">
            -{formatCurrency(currentWeek.expense.total)}
          </div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block truncate mt-1">
            Drugs: {formatCompactCurrency(currentWeek.expense.drugs)} &bull; Candy: {formatCompactCurrency(currentWeek.expense.candies)}
            {!settings.include_travel_costs_in_expense ? ' (excl. travel)' : ''}
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0d1424]/75 border border-slate-200/80 dark:border-white/[0.08] min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">Net Saved This Week</span>
            <Wallet className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
          </div>
          <div
            className={`text-sm sm:text-base xl:text-[17px] font-mono font-bold mt-1.5 tabular-nums whitespace-nowrap ${
              currentWeek.net_saved >= 0
                ? 'text-cyan-600 dark:text-cyan-300'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {currentWeek.net_saved >= 0 ? '+' : ''}{formatCurrency(currentWeek.net_saved)}
          </div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block truncate mt-1">
            4-wk avg: {formatCompactCurrency(cycle.avg_weekly_saved_4w)} / wk
          </span>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-amber-50/60 dark:bg-[#1a160c]/75 border border-amber-200/80 dark:border-amber-500/20 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 font-medium truncate">Unsold Travel Stock</span>
            <Plane className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          </div>
          <div className="text-sm sm:text-base xl:text-[17px] font-mono font-bold text-amber-700 dark:text-amber-300 mt-1.5 tabular-nums whitespace-nowrap">
            {currentWeek.unsold_travel_stock?.estimated_value > 0
              ? `~${formatCurrency(currentWeek.unsold_travel_stock.estimated_value)}`
              : '$0'}
          </div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 block truncate mt-1">
            {currentWeek.unsold_travel_stock?.total_qty > 0
              ? `${currentWeek.unsold_travel_stock.total_qty} flowers/plushies held`
              : 'All travel stock sold'}
          </span>
        </div>
      </div>

      {/* 8-Week Income vs Expense SVG Chart */}
      <div className="relative rounded-2xl p-4 bg-slate-50/80 dark:bg-[#090d16]/75 border border-slate-200/80 dark:border-white/[0.07]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              8-Week Income vs. Expense Trend
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Expenses
            </span>
            {goalTarget > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0 border-t-2 border-dashed border-cyan-500 inline-block" /> Goal ({formatCompactCurrency(goalTarget)})
              </span>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[520px] h-auto select-none"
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
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-zinc-500 text-[10px] font-mono"
                  >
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
              const incH = Math.max(0, (w.income.total / chartMaxVal) * plotH);
              const expH = Math.max(0, (w.expense.total / chartMaxVal) * plotH);
              const isSelected = idx === activeWeekIdx;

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

                  {/* Income Bar */}
                  <rect
                    x={cx - barW - 2}
                    y={padT + plotH - incH}
                    width={barW}
                    height={Math.max(incH, w.income.total > 0 ? 2 : 0)}
                    rx="4"
                    fill="#10b981"
                    opacity={isSelected ? 1 : 0.82}
                  />

                  {/* Expense Bar */}
                  <rect
                    x={cx + 2}
                    y={padT + plotH - expH}
                    width={barW}
                    height={Math.max(expH, w.expense.total > 0 ? 2 : 0)}
                    rx="4"
                    fill="#f43f5e"
                    opacity={isSelected ? 1 : 0.82}
                  />

                  {/* Goal Status Dot */}
                  <circle
                    cx={cx}
                    cy={padT - 8}
                    r="4"
                    fill={w.goal_achieved ? '#10b981' : (w.is_current ? '#3b82f6' : '#94a3b8')}
                  />

                  {/* X-axis label */}
                  <text
                    x={cx}
                    y={svgH - 18}
                    textAnchor="middle"
                    className={`text-[10px] font-mono ${
                      w.is_current || isSelected
                        ? 'fill-slate-900 dark:fill-white font-semibold'
                        : 'fill-slate-500 dark:fill-zinc-400'
                    }`}
                  >
                    {w.is_current ? 'This Wk' : w.short_label}
                  </text>
                  <text
                    x={cx}
                    y={svgH - 6}
                    textAnchor="middle"
                    className={`text-[9px] font-mono ${
                      w.net_saved >= 0
                        ? 'fill-emerald-600 dark:fill-emerald-400'
                        : 'fill-rose-600 dark:fill-rose-400'
                    }`}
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
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                {inspectedWeek.label}
                {inspectedWeek.is_current && (
                  <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-300 text-[9px]">LIVE</span>
                )}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] border ${
                  inspectedWeek.goal_achieved
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/[0.08]'
                }`}
              >
                {inspectedWeek.goal_achieved ? 'GOAL ACHIEVED' : (inspectedWeek.is_current ? 'IN PROGRESS' : 'BELOW GOAL')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums text-slate-600 dark:text-zinc-400">
              <span>Flowers/Plush: <strong className="text-emerald-600 dark:text-emerald-400">+{formatCompactCurrency(inspectedWeek.income.travel_sales)}</strong></span>
              <span>Other Sales: <strong className="text-emerald-600 dark:text-emerald-400">+{formatCompactCurrency(inspectedWeek.income.other_sales)}</strong></span>
              <span>Bank Int: <strong className="text-blue-600 dark:text-blue-400">+{formatCompactCurrency(inspectedWeek.income.bank_interest)}</strong></span>
              <span>Jobs/Crimes: <strong className="text-teal-600 dark:text-teal-400">+{formatCompactCurrency(inspectedWeek.income.job_crimes)}</strong></span>
              <span>Total Exp: <strong className="text-rose-600 dark:text-rose-400">-{formatCompactCurrency(inspectedWeek.expense.total)}</strong></span>
            </div>
          </div>
        )}
      </div>

      {/* Planned Weekly Item Budgets Section (Xanax, Candies, Rehab, Upkeep...) */}
      <div className="relative space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              Planned Weekly Purchase Budget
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-all shadow-md shadow-emerald-500/20 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" /> Add Budget Item
          </button>
        </div>

        {/* Smart Quick-Add Preset Chips */}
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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono bg-slate-100 hover:bg-emerald-50 dark:bg-white/[0.04] dark:hover:bg-emerald-500/15 border border-slate-200 hover:border-emerald-300 dark:border-white/[0.08] dark:hover:border-emerald-500/30 text-slate-700 hover:text-emerald-700 dark:text-zinc-300 dark:hover:text-emerald-300 transition-colors"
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
            className="p-4 rounded-2xl bg-slate-50/95 dark:bg-[#0b1120]/95 border border-emerald-200/80 dark:border-emerald-500/25 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                {editingItemId ? 'Edit Budget Item' : 'Add Weekly Budget Item'}
              </span>
              <button
                type="button"
                onClick={() => { setShowItemForm(false); setEditingItemId(null); }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Item / Expense Name</label>
                <input
                  type="text"
                  value={formState.label}
                  onChange={(e) => handleFormField('label', e.target.value)}
                  placeholder="e.g. Xanax or Candies"
                  className="w-full px-3 py-2 rounded-xl text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Category</label>
                <select
                  value={formState.category}
                  onChange={(e) => handleFormField('category', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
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
                  className="w-full px-3 py-2 rounded-xl text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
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
                  className="w-full px-3 py-2 rounded-xl text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1">Weekly Budget ($)</label>
                <input
                  type="number"
                  min="0"
                  value={formState.weekly_budget}
                  onChange={(e) => handleFormField('weekly_budget', e.target.value)}
                  placeholder="Auto"
                  className="w-full px-3 py-2 rounded-xl text-xs font-mono glass-input text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-mono text-rose-600 dark:text-rose-400">{formError}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                {formState.item_id
                  ? `Exact Torn item match (#${formState.item_id})`
                  : `Auto-matches by ${formState.category} category & name`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setShowItemForm(false); setEditingItemId(null); }}
                  className="px-3 py-1.5 rounded-xl text-xs font-mono text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingItem ? 'Saving...' : (editingItemId ? 'Update Item' : 'Save Item')}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Budget Items Table */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/60 dark:bg-[#090d16]/60 overflow-x-auto">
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
                    No planned weekly items yet. Use the quick-add chips above (like <strong>Xanax</strong> or <strong>Candies</strong>) to start tracking your budget!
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
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full border shrink-0 ${catMeta.badge}`}>
                            {catMeta.label}
                          </span>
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
                        <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                          {item.actual_qty} bought
                        </div>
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
                          <button
                            type="button"
                            onClick={() => openEditItem(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:text-zinc-400 dark:hover:text-emerald-300 dark:hover:bg-emerald-500/10 transition-colors"
                            title="Edit item"
                            aria-label={`Edit ${item.label}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-zinc-400 dark:hover:text-rose-300 dark:hover:bg-rose-500/10 disabled:opacity-40 transition-colors"
                            title="Remove item"
                            aria-label={`Delete ${item.label}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}

              {/* Reconciliation Row for Unbudgeted Spending */}
              {currentWeek.unbudgeted_spent > 0 && (
                <tr className="bg-slate-50/60 dark:bg-white/[0.02] text-slate-600 dark:text-zinc-400">
                  <td className="py-2.5 px-4" colSpan={3}>
                    Other / Unbudgeted Spending This Week
                    {settings.include_travel_costs_in_expense && currentWeek.expense.travel_abroad > 0 && (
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

      {/* Weekly Auto-Renewed History Table */}
      <div className="relative space-y-2.5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
          Weekly Goal History (Auto-Renewed)
        </h2>
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/60 dark:bg-[#090d16]/60 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.07] text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 bg-slate-50/80 dark:bg-white/[0.02]">
                <th className="py-2.5 px-4">Week Window (TCT)</th>
                <th className="py-2.5 px-3 text-right">Income</th>
                <th className="py-2.5 px-3 text-right">Expenses</th>
                <th className="py-2.5 px-3 text-right">Net Saved</th>
                <th className="py-2.5 px-3 text-right">Goal</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05] text-xs font-mono">
              {[...weeks].reverse().map((w) => (
                <tr
                  key={w.key}
                  onClick={() => setSelectedWeekIdx(w.index)}
                  className={`cursor-pointer transition-colors ${
                    w.index === activeWeekIdx
                      ? 'bg-emerald-50/50 dark:bg-emerald-500/[0.06]'
                      : 'hover:bg-slate-50/80 dark:hover:bg-white/[0.02]'
                  }`}
                >
                  <td className="py-2.5 px-4 whitespace-nowrap text-slate-800 dark:text-zinc-200 font-medium">
                    {w.label}
                    {w.is_current && (
                      <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/25">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                    +{formatCurrency(w.income.total)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-rose-600 dark:text-rose-400 tabular-nums whitespace-nowrap">
                    -{formatCurrency(w.expense.total)}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap ${
                      w.net_saved >= 0
                        ? 'text-slate-900 dark:text-white'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {w.net_saved >= 0 ? '+' : ''}{formatCurrency(w.net_saved)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                    {formatCurrency(w.goal_target)}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    {w.goal_achieved ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Achieved
                      </span>
                    ) : w.is_current ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
                        <Clock className="w-3 h-3" /> In Progress
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-white/[0.08]">
                        Missed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
