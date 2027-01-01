'use client';

import React, { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useDebouncedValue, usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatCurrency, formatCompactCurrency, formatTornTimestamp } from '../lib/utils';
import {
  Home,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Layers,
  ListOrdered,
  Users,
  Wrench,
  Calendar,
  Landmark,
} from 'lucide-react';

function normalizeTagList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((item) => String(item)).filter(Boolean);
  if (typeof val === 'object') {
    return Object.entries(val)
      .filter(([, active]) => Boolean(active))
      .map(([k, v]) => (typeof v === 'string' && v !== '1' ? `${k}: ${v}` : k.replace(/_/g, ' ')));
  }
  return [];
}

function getEventBadge(eventType) {
  if (eventType === 'upkeep') {
    return {
      label: 'Upkeep',
      cls: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
    };
  }
  if (eventType === 'move') {
    return {
      label: 'Move In',
      cls: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
    };
  }
  return {
    label: 'Rental',
    cls: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
  };
}

const DEFAULT_PROPERTIES_PARAMS = { page: 1, limit: 10, view: 'overview', filter: 'all', search: '' };

export function PropertiesTracker({ data: initialData, onSync, isSyncing, lastSynced = null }) {
  const [viewMode, setViewMode] = useState('overview'); // 'overview' | 'logs'
  const [logFilter, setLogFilter] = useState('all'); // 'all' | 'upkeep' | 'other'
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const debouncedSearch = useDebouncedValue(searchQuery.trim(), 250);
  const queryParams = useMemo(
    () => ({
      page,
      limit,
      view: viewMode,
      filter: viewMode === 'logs' ? logFilter : 'all',
      search: viewMode === 'logs' ? debouncedSearch : '',
    }),
    [page, limit, viewMode, logFilter, debouncedSearch]
  );

  const { data, loading } = usePaginatedQuery({
    initialData,
    fetcher: api.getProperties,
    params: queryParams,
    defaultParams: DEFAULT_PROPERTIES_PARAMS,
    refreshKey: lastSynced,
  });

  const summary = data?.summary || {};
  const loan = data?.loan || null;
  const activeProperty = data?.active_property || null;
  const liveProperties = data?.properties || [];
  const breakdown = data?.property_breakdown || [];
  const filteredLogs = data?.logs || [];
  const counts = data?.counts || {};
  const breakdownTotalCount = counts.breakdown ?? summary.properties_count ?? breakdown.length;
  const logsTotalCount = counts.logs ?? summary.payment_count ?? filteredLogs.length;
  const pagination = data?.pagination || {
    page: 1,
    limit,
    total: viewMode === 'logs' ? filteredLogs.length : breakdown.length,
    total_pages: 1,
  };
  const filteredLogTotalPaid = data?.filtered_total_paid ?? filteredLogs.reduce((sum, l) => sum + (l.upkeep_paid || 0), 0);

  if (!data) {
    return (
      <div className="glass-panel rounded-3xl p-6 animate-pulse border-amber-200/70 dark:border-amber-500/20">
        <div className="h-6 w-56 bg-slate-200 dark:bg-zinc-800/60 rounded mb-4"></div>
        <div className="h-32 bg-slate-200/70 dark:bg-zinc-800/30 rounded-xl"></div>
      </div>
    );
  }

  const hasLiveSync = summary.live_unpaid_fees !== null && summary.live_unpaid_fees !== undefined;
  const unpaidAmount = hasLiveSync ? Number(summary.live_unpaid_fees) : null;
  const showSpouseEstimate = Boolean(
    summary.is_spouse_rented &&
    unpaidAmount === 0 &&
    summary.estimated_accrued_upkeep !== null &&
    summary.estimated_accrued_upkeep !== undefined
  );
  const displayedDue = showSpouseEstimate ? Number(summary.estimated_accrued_upkeep) : unpaidAmount;
  const lastPaidFmt = summary.last_paid_at ? formatTornTimestamp(summary.last_paid_at) : null;
  const lastLoanFeeFmt = loan?.last_fee_event_at ? formatTornTimestamp(loan.last_fee_event_at) : null;
  const activeStaff = normalizeTagList(activeProperty?.staff);
  const activeMods = normalizeTagList(activeProperty?.modifications);

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all border-amber-200/80 dark:border-amber-500/20">
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-16 -left-16 w-72 h-72 bg-amber-500/[0.08] dark:bg-amber-500/[0.10] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 right-1/4 w-72 h-72 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.05] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.16)]">
            <Home className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Property & Upkeep Tracker
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Live unpaid upkeep, active residence breakdown, and historical property payment logs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onSync && (
            <button
              type="button"
              onClick={onSync}
              disabled={isSyncing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 transition-all disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Refresh Live'}
            </button>
          )}

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono">
            <button
              type="button"
              onClick={() => { setViewMode('overview'); setPage(1); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                viewMode === 'overview'
                  ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-500/30 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              By Property ({breakdownTotalCount})
            </button>
            <button
              type="button"
              onClick={() => { setViewMode('logs'); setPage(1); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                viewMode === 'logs'
                  ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-500/30 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              All Logs ({logsTotalCount})
            </button>
          </div>
        </div>
      </div>

      {/* Sync notice when live property state hasn't been synced yet */}
      {!hasLiveSync && (
        <div className="relative mt-4 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Live property details haven&apos;t been synced yet — showing resolved names and estimates from your archived logs. Click <strong>Refresh Live</strong> to pull Torn&apos;s live unpaid fees & property catalog.
            </span>
          </div>
        </div>
      )}

      {/* Separate Active Loan & Interest Banner (never mixed into Property Upkeep card) */}
      {loan?.has_active_loan && (
        <div className="relative mt-4 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/[0.08] px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-300 shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-white tracking-tight">
                  Active Loan (Duke)
                </span>
                {loan.unpaid_interest > 0 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                    Interest Due
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                    Interest Cleared
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5">
                {loan.unpaid_interest > 0
                  ? 'Excluded from Property Upkeep below (separated from Torn\u2019s combined unpaid fees)'
                  : 'Tracked separately from Property Upkeep'}
                {lastLoanFeeFmt && (
                  <span title={lastLoanFeeFmt.local} className="font-mono">
                    {` • Last fee: ${lastLoanFeeFmt.tct}`}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5 font-mono shrink-0 pl-12 md:pl-0">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Principal
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {formatCurrency(loan.principal || 0)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Unpaid Interest
              </div>
              <div className={`text-sm font-bold ${
                loan.unpaid_interest > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}>
                {formatCurrency(loan.unpaid_interest || 0)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Total Owed
              </div>
              <div className="text-sm font-bold text-indigo-700 dark:text-indigo-300">
                {formatCurrency(loan.total_owed || 0)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
        {/* Card 1: Live Unpaid Upkeep / Spouse-Rented Estimate */}
        <div className="rounded-xl p-4 bg-white/80 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>{showSpouseEstimate ? 'Est. Accrued Upkeep' : 'Live Unpaid Fees'}</span>
            {showSpouseEstimate ? (
              <Clock className="w-3.5 h-3.5 text-amber-500" />
            ) : hasLiveSync ? (
              unpaidAmount > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )
            ) : (
              <Clock className="w-3.5 h-3.5 text-slate-400" />
            )}
          </div>
          <div className={`text-xl font-bold font-mono mt-1.5 ${
            showSpouseEstimate
              ? (displayedDue > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400')
              : hasLiveSync
                ? (unpaidAmount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400')
                : 'text-slate-700 dark:text-zinc-200'
          }`}>
            {(hasLiveSync || showSpouseEstimate) ? formatCurrency(displayedDue) : 'Pending Sync'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
            {showSpouseEstimate
              ? `~${summary.estimated_accrued_days ?? 0}d × ${formatCompactCurrency(summary.daily_rate || 0)}/d (Torn networth tracks leaseholder)`
              : hasLiveSync
                ? (summary.synced_at ? `Synced ${new Date(summary.synced_at).toLocaleString()}` : 'From Torn networth fees')
                : `Last log left ${formatCurrency(summary.last_remaining_balance || 0)}`}
          </div>
        </div>

        {/* Card 2: Active Residence */}
        <div className="rounded-xl p-4 bg-white/80 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>Active Residence</span>
            <Home className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-white mt-1.5 truncate" title={activeProperty?.property_name || ''}>
            {activeProperty?.property_name || 'Unknown'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5 flex-wrap">
            {activeProperty?.property_id && (
              <span className="font-mono">#{activeProperty.property_id}</span>
            )}
            {activeProperty?.ownership && (
              <span className="capitalize">• {activeProperty.ownership}</span>
            )}
            {activeProperty?.happy ? (
              <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-mono">
                • <Sparkles className="w-3 h-3" /> {activeProperty.happy.toLocaleString()}
              </span>
            ) : null}
          </div>
        </div>

        {/* Card 3: Daily Upkeep Rate */}
        <div className="rounded-xl p-4 bg-white/80 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>Daily Upkeep Rate</span>
            <Calendar className="w-3.5 h-3.5 text-sky-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
            {summary.daily_rate ? `${formatCurrency(summary.daily_rate)}/day` : 'N/A'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
            {summary.rate_source === 'live'
              ? `Base ${formatCompactCurrency(activeProperty?.daily_upkeep || 0)} + Staff ${formatCompactCurrency(activeProperty?.daily_staff_cost || 0)}`
              : summary.rate_source === 'inferred_from_logs'
                ? 'Inferred from recent upkeep logs'
                : 'No upkeep rate data yet'}
          </div>
        </div>

        {/* Card 4: Total Paid & Last Payment */}
        <div className="rounded-xl p-4 bg-white/80 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span>Total Upkeep Paid</span>
            <Clock className="w-3.5 h-3.5 text-violet-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1.5">
            {formatCurrency(summary.total_upkeep_paid || 0)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 truncate" title={lastPaidFmt ? `${lastPaidFmt.tct} (${lastPaidFmt.local})` : ''}>
            {lastPaidFmt
              ? `Last: ${formatCompactCurrency(summary.last_paid_amount)} (${summary.days_since_last_payment}d ago)`
              : `${summary.payment_count || 0} recorded payments`}
          </div>
        </div>
      </div>

      {/* Active Property Details Strip (staff, modifications, rental) */}
      {activeProperty && (activeStaff.length > 0 || activeMods.length > 0 || activeProperty.rented) && (
        <div className="relative mt-4 rounded-2xl p-4 bg-slate-50/80 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.07] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
              <span>{activeProperty.property_name}</span>
              {activeProperty.status && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                  {activeProperty.status}
                </span>
              )}
            </div>
            {activeProperty.rented && (
              <div className="text-[11px] font-mono text-slate-600 dark:text-zinc-300">
                Rental: {activeProperty.rented.days_left ?? '?'}d left
                {activeProperty.rented.cost_per_day
                  ? ` @ ${formatCurrency(activeProperty.rented.cost_per_day)}/day`
                  : ''}
              </div>
            )}
          </div>

          {activeStaff.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400 font-mono mr-1">
                <Users className="w-3 h-3" /> Staff:
              </span>
              {activeStaff.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded-md bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-300">
                  {s}
                </span>
              ))}
            </div>
          )}

          {activeMods.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400 font-mono mr-1">
                <Wrench className="w-3 h-3" /> Upgrades:
              </span>
              {activeMods.map((m) => (
                <span key={m} className="px-2 py-0.5 rounded-md bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-300">
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 1: BY PROPERTY BREAKDOWN */}
      {viewMode === 'overview' && (
        <div className="relative mt-5 space-y-4">
          {liveProperties.length > 0 && (
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-2.5">
                Live Torn Properties ({liveProperties.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {liveProperties.map((prop) => {
                  const isActive = activeProperty?.property_id === prop.property_id;
                  return (
                    <div
                      key={prop.property_id}
                      className={`rounded-xl p-4 border transition-all ${
                        isActive
                          ? 'bg-amber-50/50 dark:bg-amber-500/[0.06] border-amber-200 dark:border-amber-500/30'
                          : 'bg-white/70 dark:bg-white/[0.02] border-slate-200/80 dark:border-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                              {prop.property_name}
                            </span>
                            {isActive && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                                ACTIVE
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                            ID #{prop.property_id} • Type #{prop.property_type} • Happy {Number(prop.happy || 0).toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right font-mono">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {formatCurrency(prop.total_daily_upkeep)}/day
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                            Base {formatCompactCurrency(prop.upkeep)} + Staff {formatCompactCurrency(prop.staff_cost)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-2.5">
              Upkeep Spend by Property ({breakdownTotalCount})
            </h3>
            <div className={`overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/70 dark:bg-[#090d16]/60 transition-opacity ${loading ? 'opacity-60' : ''}`}>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/[0.07] text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 bg-slate-50/80 dark:bg-white/[0.02]">
                    <th className="py-3 px-4">Property</th>
                    <th className="py-3 px-4">Ownership</th>
                    <th className="py-3 px-4 text-right">Daily Rate</th>
                    <th className="py-3 px-4 text-right">Payments</th>
                    <th className="py-3 px-4 text-right">Last Paid</th>
                    <th className="py-3 px-4 text-right">Total Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
                  {breakdown.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-zinc-400">
                        No property upkeep payments found in your archived logs yet.
                      </td>
                    </tr>
                  ) : (
                    breakdown.map((grp) => {
                      const lastTs = grp.last_paid_at ? formatTornTimestamp(grp.last_paid_at) : null;
                      return (
                        <tr key={grp.key} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {grp.property_name}
                              </span>
                              {grp.is_active && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                                  Active
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                              {grp.property_id ? `#${grp.property_id}` : ''}{grp.property_type ? ` (Type ${grp.property_type})` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4 capitalize text-slate-600 dark:text-zinc-300">
                            {grp.ownership || 'owned'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-zinc-300">
                            {grp.daily_rate ? `${formatCurrency(grp.daily_rate)}/d` : '—'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-zinc-300">
                            {grp.payment_count}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="font-mono text-slate-800 dark:text-zinc-200">
                              {formatCurrency(grp.last_paid_amount)}
                            </div>
                            {lastTs && (
                              <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                                {lastTs.tct.slice(0, 10)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                            {formatCurrency(grp.total_paid)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-3">
              <PaginationBar
                page={pagination.page}
                limit={limit}
                total={pagination.total}
                totalPages={pagination.total_pages}
                loading={loading}
                itemLabel="properties"
                onPageChange={setPage}
                onLimitChange={(nextLimit) => {
                  setLimit(nextLimit);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: ALL PROPERTY LOGS */}
      {viewMode === 'logs' && (
        <div className="relative mt-5 space-y-3">
          {/* Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { key: 'all', label: 'All Events' },
                { key: 'upkeep', label: 'Upkeep Payments' },
                { key: 'other', label: 'Moves & Rentals' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => { setLogFilter(tab.key); setPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition-all ${
                    logFilter === tab.key
                      ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30 font-semibold'
                      : 'bg-white/70 dark:bg-white/[0.02] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/[0.07] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                  placeholder="Search property, ID, ownership..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl text-base sm:text-xs bg-white dark:bg-[#090d16]/80 border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-zinc-400 shrink-0">
                Paid: <span className="font-semibold text-amber-600 dark:text-amber-400">{formatCurrency(filteredLogTotalPaid)}</span>
              </div>
            </div>
          </div>

          <div className={`overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white/70 dark:bg-[#090d16]/60 transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.07] text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 bg-slate-50/80 dark:bg-white/[0.02]">
                  <th className="py-3 px-4">Date (TCT / Local)</th>
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4 text-right">Due</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-zinc-400">
                      No matching property logs found.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((entry) => {
                    const ts = formatTornTimestamp(entry.timestamp);
                    const badge = getEventBadge(entry.event_type);
                    return (
                      <tr key={entry.log_id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4 font-mono whitespace-nowrap">
                          <div className="text-slate-800 dark:text-zinc-200">{ts.tct}</div>
                          <div className="text-[10px] text-slate-400 dark:text-zinc-500">{ts.local}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono border ${badge.cls}`}>
                            {badge.label}
                          </span>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">{entry.title}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {entry.property_name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                            {entry.property_id ? `#${entry.property_id}` : ''}
                            {entry.ownership ? ` • ${entry.ownership}` : ''}
                            {entry.happy ? ` • ${entry.happy.toLocaleString()} happy` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-zinc-300">
                          {entry.event_type === 'upkeep' ? formatCurrency(entry.upkeep_due) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                          {entry.event_type === 'upkeep' ? formatCurrency(entry.upkeep_paid) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          {entry.event_type === 'upkeep' ? (
                            entry.is_partial ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                                Partial ({formatCompactCurrency(entry.remaining_after)} left)
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                                Cleared
                              </span>
                            )
                          ) : (
                            <span className="text-slate-400 dark:text-zinc-500 text-[11px]">
                              {entry.days ? `${entry.days}d @ ${formatCurrency(entry.rent)}` : 'Info'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={pagination.page}
            limit={limit}
            total={pagination.total}
            totalPages={pagination.total_pages}
            loading={loading}
            itemLabel="logs"
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </div>
      )}
    </div>
  );
}
