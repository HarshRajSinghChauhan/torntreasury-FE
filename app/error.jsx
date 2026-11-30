'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default function Error({ error, reset }) {
  return (
    <div className="glass-panel rounded-3xl p-8 text-center max-w-lg mx-auto my-12 border-rose-200/80 dark:border-rose-500/25">
      <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 mx-auto mb-4">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1.5">
        Something went wrong
      </h2>
      <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 mb-6 break-words">
        {error?.message || 'An unexpected error occurred while rendering this view.'}
      </p>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-zinc-200 font-medium text-xs transition-all"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
