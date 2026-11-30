'use client';

import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useTreasury } from './TreasuryProvider';

export function AppShell({ children }) {
  const {
    lastSynced,
    handleSync,
    isSyncing,
    backendOnline,
    rateLimit,
    loadAllData,
    keyStatus,
    syncNotice,
  } = useTreasury();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f4f6fa] dark:bg-[#07090e] text-slate-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-black transition-colors duration-200">
      <Header
        lastSynced={lastSynced}
        onSync={handleSync}
        isSyncing={isSyncing}
        backendOnline={backendOnline}
        rateLimit={rateLimit}
        onKeyUpdated={loadAllData}
        onOpenMobileMenu={() => setMobileSidebarOpen(true)}
      />

      {/* Demo Mode Notice Banner */}
      {keyStatus && !keyStatus.is_configured && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-300 px-4 py-2.5 text-xs font-mono text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            <strong>Demo Mode Active</strong>: You are viewing sample seed data. Click the <strong>&quot;Add Key&quot;</strong> button in the top bar to connect your real Torn City account!
          </span>
        </div>
      )}

      {/* Sync Status Banner */}
      {syncNotice && (
        <div className="bg-emerald-50 dark:bg-emerald-500/10 border-b border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-4 py-2 text-xs font-mono text-center flex items-center justify-center gap-2">
          <span>{syncNotice}</span>
        </div>
      )}

      {/* Main Layout with Persistent Sidebar */}
      <div className="flex-1 flex min-w-0">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          backendOnline={backendOnline}
          keyStatus={keyStatus}
        />

        <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
            {children}
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-white/[0.06] bg-white/60 dark:bg-[#07090e] py-6 text-center text-xs text-slate-500 dark:text-zinc-500 font-mono transition-colors">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            TornTreasury OS &bull; Personal Financial Sovereignty &bull; Single-User Encrypted Security
          </div>
          <div className="text-[11px] text-slate-400 dark:text-zinc-600">
            Node.js/Express + PostgreSQL + Next.js App Router
          </div>
        </div>
      </footer>
    </div>
  );
}
