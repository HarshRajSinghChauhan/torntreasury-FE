'use client';

import React, { useState } from 'react';
import { Target, Landmark, CheckCircle2 } from 'lucide-react';
import { useTreasury } from '../../components/TreasuryProvider';
import { BudgetGoalTracker } from '../../components/BudgetGoalTracker';
import { BankCompoundingChart } from '../../components/BankCompoundingChart';
import { formatCompactCurrency } from '../../lib/utils';

export default function BudgetPage() {
  const {
    budget,
    updateBudgetSettings,
    addBudgetItem,
    updateBudgetItem,
    deleteBudgetItem,
    refreshBudgetBankRates,
  } = useTreasury();

  const [activeTab, setActiveTab] = useState('budget'); // 'budget' | 'compound'

  const goalAchieved = Boolean(budget?.current_week?.goal_achieved);
  const activeTermKey = budget?.compounding?.selected_term_key;
  const activeRate = budget?.compounding?.rate_info?.terms?.[activeTermKey]?.term_rate_pct;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Page Tab Bar */}
      <div className="glass-panel rounded-2xl p-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-slate-200/80 dark:border-white/[0.08]">
        <div
          className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 w-full sm:w-auto"
          role="tablist"
          aria-label="Budget and Forecast views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'budget'}
            onClick={() => setActiveTab('budget')}
            className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap min-w-0 ${
              activeTab === 'budget'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-500/30 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            <Target className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Weekly Budget</span>
            <span className="hidden sm:inline truncate">Weekly Savings &amp; Budget</span>
            {budget?.current_week && (
              goalAchieved ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <span className="hidden md:inline text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-200/70 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-400">
                  {formatCompactCurrency(budget.current_week.net_saved)}
                </span>
              )
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'compound'}
            onClick={() => setActiveTab('compound')}
            className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap min-w-0 ${
              activeTab === 'compound'
                ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-800 dark:text-blue-300 border border-blue-200/90 dark:border-blue-500/30 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            <Landmark className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Bank Forecast</span>
            <span className="hidden sm:inline truncate">Bank Compound Forecast</span>
            {activeRate !== undefined && (
              <span className="hidden md:inline text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-blue-100/80 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
                +{activeRate.toFixed(2)}%/{activeTermKey}
              </span>
            )}
          </button>
        </div>

        <span className="hidden lg:inline-block px-3 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
          {activeTab === 'budget'
            ? (budget?.cycle?.label ? `Cycle: ${budget.cycle.label}` : 'Auto-renewing weekly tracker')
            : (budget?.compounding?.current_bank_balance
              ? `Bank: ${formatCompactCurrency(budget.compounding.current_bank_balance)}`
              : 'Auto-synced Bank & Vault rates')}
        </span>
      </div>

      {/* Active Tab Content */}
      {activeTab === 'budget' ? (
        <BudgetGoalTracker
          data={budget}
          onUpdateSettings={updateBudgetSettings}
          onAddItem={addBudgetItem}
          onUpdateItem={updateBudgetItem}
          onDeleteItem={deleteBudgetItem}
        />
      ) : (
        <BankCompoundingChart
          data={budget}
          weeklyGoal={budget?.waterfall?.planned_to_bank ?? budget?.settings?.weekly_savings_goal ?? 0}
          avgWeeklySaved={budget?.cycle?.avg_weekly_saved_4w || 0}
          onUpdateSettings={updateBudgetSettings}
          onRefreshRates={refreshBudgetBankRates}
        />
      )}
    </div>
  );
}
