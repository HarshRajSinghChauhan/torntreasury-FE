'use client';

import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { AuthScreen } from './AuthScreen';
import { useTreasury } from './TreasuryProvider';

export function AppShell({ children }) {
  const {
    user,
    authReady,
    handleAuthenticated,
    logout,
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

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] dark:bg-[#07090e] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-[1px] animate-pulse">
            <div className="w-full h-full bg-white dark:bg-[#080a10] rounded-[11px] flex items-center justify-center">
              <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-sm">TT</span>
            </div>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen min-h-[100dvh] w-full max-w-full overflow-x-clip bg-[#f4f6fa] dark:bg-[#07090e] text-slate-900 dark:text-zinc-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-black transition-colors duration-200">
      <Header
        user={user}
        onLogout={logout}
        lastSynced={lastSynced}
        onSync={handleSync}
        isSyncing={isSyncing}
        backendOnline={backendOnline}
        rateLimit={rateLimit}
        onKeyUpdated={loadAllData}
        onOpenMobileMenu={() => setMobileSidebarOpen(true)}
      />

      {/* API Key Missing Notice Banner */}
      {keyStatus && !keyStatus.is_configured && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-300 px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-mono text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="leading-snug">
            <strong>No Torn API Key Connected</strong>: Tap the key/settings icon in the top bar to link your Torn City account.
          </span>
        </div>
      )}

      {/* Sync Status Banner */}
      {syncNotice && (
        <div className="bg-emerald-50 dark:bg-emerald-500/10 border-b border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-mono text-center flex items-center justify-center gap-2">
          <span>{syncNotice}</span>
        </div>
      )}

      {/* Main Layout with Persistent Sidebar */}
      <div className="flex-1 flex min-w-0 w-full">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          backendOnline={backendOnline}
          keyStatus={keyStatus}
          user={user}
          onLogout={logout}
          rateLimit={rateLimit}
        />

        <main className="flex-1 min-w-0 w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
