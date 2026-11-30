import React from 'react';
import Link from 'next/link';
import { Compass, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="glass-panel rounded-3xl p-8 text-center max-w-lg mx-auto my-12">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center text-slate-600 dark:text-zinc-300 mx-auto mb-4">
        <Compass className="w-6 h-6" />
      </div>
      <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1.5">
        Page Not Found
      </h2>
      <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 mb-6">
        The requested TornTreasury route does not exist.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-all"
      >
        <Home className="w-3.5 h-3.5" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
