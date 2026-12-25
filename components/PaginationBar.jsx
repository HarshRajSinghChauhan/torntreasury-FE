'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const PAGE_SIZE_OPTIONS = [10, 20, 30, 50];

export function PaginationBar({
  page = 1,
  limit = 10,
  total = 0,
  totalPages = 1,
  loading = false,
  itemLabel = 'items',
  onPageChange,
  onLimitChange,
  compact = false,
}) {
  const safeLimit = Math.max(1, Number(limit) || 10);
  const safeTotal = Math.max(0, Number(total) || 0);
  const safeTotalPages = Math.max(1, Number(totalPages) || Math.ceil(safeTotal / safeLimit) || 1);
  const safePage = Math.min(Math.max(1, Number(page) || 1), safeTotalPages);

  const startIdx = safeTotal === 0 ? 0 : (safePage - 1) * safeLimit + 1;
  const endIdx = Math.min(safePage * safeLimit, safeTotal);

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 font-mono text-xs text-slate-600 dark:text-zinc-400 ${
        compact
          ? 'pt-2.5 border-t border-slate-200/80 dark:border-white/[0.07]'
          : 'px-3.5 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-[#090d16]/75 border border-slate-200/80 dark:border-white/[0.07]'
      }`}
    >
      <div className="flex items-center justify-between sm:justify-start gap-3 flex-wrap">
        <span className="tabular-nums text-[11px] sm:text-xs">
          {safeTotal === 0
            ? `0 ${itemLabel}`
            : `Showing ${startIdx}–${endIdx} of ${safeTotal.toLocaleString()} ${itemLabel}`}
        </span>

        {onLimitChange && (
          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <span>Rows:</span>
            <select
              value={safeLimit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              disabled={loading}
              aria-label={`Rows per page for ${itemLabel}`}
              className="px-2 py-1 rounded-lg bg-white dark:bg-[#0d121f] border border-slate-200 dark:border-white/[0.1] text-base sm:text-[11px] text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500/50"
            >
              {PAGE_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-1.5">
        <button
          type="button"
          disabled={loading || safePage <= 1}
          onClick={() => onPageChange && onPageChange(Math.max(1, safePage - 1))}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] text-slate-700 dark:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors text-[11px]"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Prev</span>
        </button>

        <span className="px-2.5 text-[11px] text-slate-700 dark:text-zinc-300 tabular-nums whitespace-nowrap">
          Page {safePage} / {safeTotalPages}
        </span>

        <button
          type="button"
          disabled={loading || safePage >= safeTotalPages}
          onClick={() => onPageChange && onPageChange(Math.min(safeTotalPages, safePage + 1))}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] text-slate-700 dark:text-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors text-[11px]"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
