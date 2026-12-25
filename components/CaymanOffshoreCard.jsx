'use client';

import React, { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { usePaginatedQuery } from '../lib/usePaginatedQuery';
import { PaginationBar } from './PaginationBar';
import { formatCurrency, formatCompactCurrency, formatTornTimestamp } from '../lib/utils';
import { Gem, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

const DEFAULT_CAYMAN_PARAMS = { page: 1, limit: 10 };

export function CaymanOffshoreCard({ data: initialData, fallbackBalance = 0, lastSynced = null }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const queryParams = useMemo(() => ({ page, limit }), [page, limit]);
  const { data, loading } = usePaginatedQuery({
    initialData,
    fetcher: api.getCayman,
    params: queryParams,
    defaultParams: DEFAULT_CAYMAN_PARAMS,
    refreshKey: lastSynced,
  });

  const summary = data?.summary || {
    current_balance: parseFloat(fallbackBalance) || 0,
    total_deposited: 0,
    total_withdrawn: 0,
    net_cayman_flow: 0,
  };
  const transactions = data?.transactions || [];
  const pagination = data?.pagination || { page: 1, limit, total: transactions.length, total_pages: 1 };

  return (
    <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl relative overflow-hidden transition-all h-full flex flex-col justify-between border-cyan-200/80 dark:border-cyan-500/20">
      {/* Subtle Cyan Ambient Radial Glow */}
      <div className="absolute -top-16 -left-16 w-64 h-64 bg-cyan-500/[0.10] dark:bg-cyan-500/[0.12] rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-20 -right-12 w-56 h-56 bg-teal-500/[0.06] dark:bg-teal-500/[0.06] rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-start justify-between pb-4 border-b border-slate-200 dark:border-white/[0.07] gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shrink-0 shadow-sm mt-0.5">
            <Gem className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
              Cayman Offshore Bank
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/25">
                Offshore Escrow
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-snug">
              Cayman Islands deposits &amp; withdrawals ledger
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 uppercase font-mono tracking-wider block mb-1">
            Offshore Balance
          </span>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(summary.current_balance)}
          </div>
        </div>
      </div>

      {/* Transactions Feed */}
      <div className={`relative my-auto py-4 space-y-2.5 overflow-y-auto max-h-[420px] pr-1.5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {transactions.length === 0 ? (
          <p className="text-xs font-mono text-slate-400 dark:text-zinc-500 text-center py-6">
            No Cayman Offshore deposit or withdrawal logs recorded yet.
          </p>
        ) : (
          transactions.map((tx) => {
            const isDeposit = tx.action_type === 'deposit';
            const { tct } = formatTornTimestamp(tx.timestamp);

            return (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/90 dark:bg-[#101320]/80 border border-slate-200/80 dark:border-white/[0.06] hover:border-slate-300 dark:hover:border-white/[0.12] transition-colors text-xs font-mono"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                      isDeposit
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25'
                        : 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/25'
                    }`}
                  >
                    {isDeposit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-white capitalize block truncate">
                      {tx.action_type}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-zinc-400 block truncate mt-0.5">
                      {tct}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2">
                  <span
                    className={`font-bold tabular-nums text-xs sm:text-sm ${
                      isDeposit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isDeposit ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                  {tx.balance_after !== null && tx.balance_after !== undefined ? (
                    <span className="text-[10px] text-slate-500 dark:text-zinc-500 block tabular-nums">
                      Bal: {formatCurrency(tx.balance_after)}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      <div className="relative mb-3">
        <PaginationBar
          compact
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

      {/* Summary Footer */}
      <div className="relative p-3 sm:p-3.5 rounded-2xl bg-slate-100/90 dark:bg-[#090d16]/85 border border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-zinc-400">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0"></span>
          <span className="text-slate-500 dark:text-zinc-400">Deposits:</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums truncate">
            {formatCompactCurrency(summary.total_deposited)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-rose-500 dark:bg-rose-400 shrink-0"></span>
          <span className="text-slate-500 dark:text-zinc-400">Withdrawals:</span>
          <span className="text-rose-600 dark:text-rose-400 font-semibold tabular-nums truncate">
            {formatCompactCurrency(summary.total_withdrawn)}
          </span>
        </div>
      </div>
    </div>
  );
}
