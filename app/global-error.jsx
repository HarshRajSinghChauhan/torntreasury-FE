'use client';

import React from 'react';

export default function GlobalError({ error, reset }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#070a10] text-slate-100 flex items-center justify-center p-6 font-sans">
        <div className="rounded-3xl border border-white/10 bg-[#0d111c] p-8 max-w-md w-full text-center shadow-2xl">
          <h2 className="text-base font-semibold text-white mb-2">Application Error</h2>
          <p className="text-xs font-mono text-zinc-400 mb-6 break-words">
            {error?.message || 'An unexpected error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-all"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
