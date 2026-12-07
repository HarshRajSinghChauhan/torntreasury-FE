'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Landmark,
  Shield,
  Swords,
  Plane,
  Receipt,
  Pill,
  Activity,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/bank-vault', label: 'Bank & Vault Reserves', icon: Landmark },
  { href: '/war-hits', label: 'War Hits Tracker', icon: Swords },
  { href: '/muggings', label: 'Mugging Defense', icon: Shield },
  { href: '/ledger', label: 'Travel & COGS Ledger', icon: Plane },
  { href: '/expenses', label: 'Expenses & Purchases', icon: Receipt },
  { href: '/addiction', label: 'Addiction & Rehab', icon: Pill },
  { href: '/audit-trail', label: 'Audit Trail', icon: Activity },
];

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile, backendOnline, keyStatus }) {
  const pathname = usePathname();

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
    <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.06]">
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
          <aside className="relative z-10 w-72 max-w-[82vw] h-full flex flex-col bg-white dark:bg-[#090c14] border-r border-slate-200 dark:border-white/[0.08] shadow-2xl">
            <div className="h-15 sm:h-16 px-4 flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.06]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-[1px]">
                  <div className="w-full h-full bg-white dark:bg-[#080a10] rounded-[11px] flex items-center justify-center">
                    <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-xs">TT</span>
                  </div>
                </div>
                <span className="font-semibold text-slate-900 dark:text-white text-sm tracking-tight">
                  TornTreasury
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderNavLinks(false, onCloseMobile)}
            {renderStatusFooter(false)}
          </aside>
        </div>
      )}
    </>
  );
}
