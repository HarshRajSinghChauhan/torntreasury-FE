'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Landmark,
  Shield,
  Swords,
  Plane,
  Package,
  Store,
  Receipt,
  Target,
  Home,
  ArrowLeftRight,
  Pill,
  Activity,
  ChevronLeft,
  ChevronRight,
  X,
  Sun,
  Moon,
  LogOut,
  Clock,
  Zap,
} from 'lucide-react';
import { useTheme } from './ThemeProvider';

export const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/sales-ledger', label: 'Trade & Market Sales', icon: Store },
  { href: '/ledger', label: 'Travel & COGS Ledger', icon: Plane },
  { href: '/inventory', label: 'Inventory & Sell Calc', icon: Package },
  { href: '/expenses', label: 'Expenses & Purchases', icon: Receipt },
  { href: '/budget', label: 'Budget & Goals', icon: Target },
  { href: '/bank-vault', label: 'Bank & Vault Reserves', icon: Landmark },
  { href: '/transfers', label: 'Player Transfers', icon: ArrowLeftRight },
  { href: '/properties', label: 'Property & Upkeep', icon: Home },
  { href: '/addiction', label: 'Addiction & Rehab', icon: Pill },
  { href: '/war-hits', label: 'War Hits Tracker', icon: Swords },
  { href: '/muggings', label: 'Mugging Defense', icon: Shield },
  { href: '/audit-trail', label: 'Audit Trail', icon: Activity },
];

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile, backendOnline, keyStatus, user, onLogout, rateLimit }) {
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  const [tctTime, setTctTime] = useState('');

  useEffect(() => {
    if (!mobileOpen) return;
    const updateClock = () => {
      const now = new Date();
      const h = String(now.getUTCHours()).padStart(2, '0');
      const m = String(now.getUTCMinutes()).padStart(2, '0');
      const s = String(now.getUTCSeconds()).padStart(2, '0');
      setTctTime(`${h}:${m}:${s} TCT`);
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, [mobileOpen]);

  const renderNavLinks = (isCollapsed = false, onNavigate, showCollapseBtn = false) => (
    <nav className="flex-1 px-2.5 pt-3 pb-4 space-y-1.5 overflow-y-auto">
      <div
        className={`flex items-center pb-2 ${
          isCollapsed ? 'justify-center px-1' : 'justify-between px-2.5'
        }`}
      >
        {!isCollapsed && (
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Navigation
          </span>
        )}
        {showCollapseBtn && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.07] text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={isCollapsed ? item.label : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
              isCollapsed ? 'justify-center px-2' : ''
            } ${
              isActive
                ? 'bg-emerald-50 dark:bg-white/[0.08] text-emerald-800 dark:text-white border border-emerald-200/80 dark:border-white/[0.08] shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 transition-colors ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 group-hover:text-slate-600 dark:text-zinc-500 dark:group-hover:text-zinc-300'
              }`}
            />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  const renderStatusFooter = (isCollapsed = false) => (
    <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.06] space-y-2">
      <div
        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-slate-100/80 dark:bg-zinc-900/50 border border-slate-200/70 dark:border-white/[0.05] text-[11px] font-mono ${
          isCollapsed ? 'justify-center px-1.5' : 'justify-between'
        }`}
        title={backendOnline ? 'Backend Connected' : 'Backend Offline'}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              backendOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
            }`}
          />
          {!isCollapsed && (
            <span className="text-slate-600 dark:text-zinc-400 truncate">
              {backendOnline ? (keyStatus?.is_configured ? 'Live Sync' : 'Demo Mode') : 'Offline'}
            </span>
          )}
        </div>
        {!isCollapsed && (
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 shrink-0">
            {backendOnline ? 'ONLINE' : 'DOWN'}
          </span>
        )}
      </div>

      {!isCollapsed && (
        <div className="px-1 text-center text-[10px] font-mono text-slate-400 dark:text-zinc-500">
          Built by{' '}
          <a
            href="https://www.torn.com/profiles.php?XID=4192781"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-slate-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
            title="View AuraFarm's Torn City profile"
          >
            AuraFarm [4192781]
          </a>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-16 h-[calc(100vh-4rem)] border-r border-slate-200/80 dark:border-white/[0.06] bg-white/75 dark:bg-[#090c14]/85 backdrop-blur-xl transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNavLinks(collapsed, undefined, true)}
        {renderStatusFooter(collapsed)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 dark:bg-black/75 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[84vw] h-full flex flex-col bg-white dark:bg-[#090c14] border-r border-slate-200 dark:border-white/[0.08] shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.06] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-[1px] shrink-0">
                  <div className="w-full h-full bg-white dark:bg-[#080a10] rounded-[11px] flex items-center justify-center">
                    <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-xs">TT</span>
                  </div>
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-slate-900 dark:text-white text-sm tracking-tight block truncate">
                    TornTreasury
                  </span>
                  {user?.email && (
                    <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 block truncate">
                      {user.email}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white shrink-0"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderNavLinks(false, onCloseMobile)}

            {/* Mobile Quick Controls (Clock, Quota, Theme, Logout) */}
            <div className="px-3 py-2.5 border-t border-slate-200/80 dark:border-white/[0.06] space-y-2">
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-zinc-900/50 border border-slate-200/70 dark:border-white/[0.05] text-[11px] font-mono">
                <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {tctTime || '--:--:-- TCT'}
                </span>
                <span className="flex items-center gap-1 text-slate-600 dark:text-zinc-300 tabular-nums">
                  <Zap className="w-3 h-3 text-emerald-500 shrink-0" />
                  {rateLimit?.used ?? 0}/{rateLimit?.limit ?? 100}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors"
                >
                  {mounted && theme === 'light' ? (
                    <>
                      <Moon className="w-3.5 h-3.5 text-slate-700" />
                      <span>Dark Mode</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span>Light Mode</span>
                    </>
                  )}
                </button>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      onCloseMobile();
                      onLogout();
                    }}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/25 text-xs font-medium text-rose-700 dark:text-rose-400 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            </div>

            {renderStatusFooter(false)}
          </aside>
        </div>
      )}
    </>
  );
}
