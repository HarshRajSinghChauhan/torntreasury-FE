'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Package,
  RefreshCw,
  Search,
  Lock,
  Unlock,
  ShieldAlert,
  Calculator,
  Check,
  X,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Store,
  Handshake,
  Coins,
  TrendingUp,
  Filter,
  AlertCircle,
  LineChart,
} from 'lucide-react';
import { api } from '../lib/api';
import { useTreasury } from './TreasuryProvider';
import { ItemPriceHistoryModal } from './ItemPriceHistoryModal';
import { formatCurrency, formatCompactCurrency, formatTornTimestamp } from '../lib/utils';

const TRADE_PCT_PRESETS = [95, 98, 100, 101];
const MARKET_FEE_OPTIONS = [5, 15];
const AUTO_REFRESH_STALE_SECONDS = 15 * 60;

function roundMoney(num) {
  return Math.round(Number(num) || 0);
}

function formatPct(num) {
  const n = Number(num) || 0;
  return Number.isInteger(n) ? `${n}%` : `${n.toFixed(1)}%`;
}

export function InventorySellPlanner() {
  const { keyStatus } = useTreasury();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [savingLockId, setSavingLockId] = useState(null);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'sellable' | 'locked'
  const [sellableOnly, setSellableOnly] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('total_desc'); // 'total_desc' | 'total_asc' | 'mv_desc' | 'qty_desc' | 'name_asc'

  // Inline lock editor state
  const [editingLockItemId, setEditingLockItemId] = useState(null);
  const [lockDraftQty, setLockDraftQty] = useState('');

  // Payout calculator selection: { [item_id]: sellQty }
  const [selectedMap, setSelectedMap] = useState({});
  // Per-item custom trader offer ($/ea), only applied when tradePricingMode === 'price'
  const [tradePricingMode, setTradePricingMode] = useState('percent'); // 'percent' | 'price'
  const [customPricesMap, setCustomPricesMap] = useState({});
  // Optional lump-sum batch offer comparison check (collapsed by default)
  const [showLumpSum, setShowLumpSum] = useState(false);
  const [lumpSumOfferInput, setLumpSumOfferInput] = useState('');
  // MV trend badge window ('7d' | '30d') and chart modal item
  const [trendWindow, setTrendWindow] = useState('7d');
  const [chartItem, setChartItem] = useState(null);

  // Selling terms (hydrated from backend user_inventory_settings)
  const [marketFeePct, setMarketFeePct] = useState(5);
  const [defaultTradePctInput, setDefaultTradePctInput] = useState('98');
  const [categoryOverrides, setCategoryOverrides] = useState({});
  const [showOverrides, setShowOverrides] = useState(false);
  const [newOverrideCat, setNewOverrideCat] = useState('');
  const [newOverridePct, setNewOverridePct] = useState('100');

  const saveSettingsTimerRef = useRef(null);
  const calcSectionRef = useRef(null);
  const autoRefreshTriggeredRef = useRef(false);

  const hydrateFromPayload = (payload) => {
    setData(payload);
    if (payload?.settings) {
      setMarketFeePct(Number(payload.settings.market_fee_pct) === 15 ? 15 : 5);
      setDefaultTradePctInput(String(payload.settings.default_trade_pct ?? 98));
      setCategoryOverrides(
        payload.settings.category_trade_pcts && typeof payload.settings.category_trade_pcts === 'object'
          ? payload.settings.category_trade_pcts
          : {}
      );
    }
    // Prune or clamp selected quantities against updated sellable quantities
    if (Array.isArray(payload?.items)) {
      const byId = new Map(payload.items.map((it) => [it.item_id, it]));
      setSelectedMap((prev) => {
        const next = {};
        let changed = false;
        for (const [idStr, qty] of Object.entries(prev)) {
          const item = byId.get(Number(idStr));
          if (!item || item.sellable_qty <= 0) {
            changed = true;
            continue;
          }
          const clamped = Math.min(Math.max(0, Number(qty) || 0), item.sellable_qty);
          next[item.item_id] = clamped;
          if (clamped !== qty) changed = true;
        }
        return changed ? next : prev;
      });
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const payload = await api.getInventory();
        if (active) hydrateFromPayload(payload);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load inventory.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      if (saveSettingsTimerRef.current) clearTimeout(saveSettingsTimerRef.current);
    };
  }, []);

  const persistSettings = (patch, immediate = false) => {
    if (saveSettingsTimerRef.current) clearTimeout(saveSettingsTimerRef.current);
    const run = async () => {
      try {
        await api.updateInventorySettings(patch);
      } catch (err) {
        console.error('Failed to save calculator settings:', err.message);
      }
    };
    if (immediate) {
      run();
    } else {
      saveSettingsTimerRef.current = setTimeout(run, 500);
    }
  };

  const handleRefreshInventory = async () => {
    setError('');
    setRefreshing(true);
    try {
      const payload = await api.refreshInventory();
      hydrateFromPayload(payload);
    } catch (err) {
      setError(err.message || 'Failed to refresh inventory from Torn API.');
    } finally {
      setRefreshing(false);
    }
  };

  // Auto-refresh once on page open if cached snapshot is missing or older than 15 minutes
  useEffect(() => {
    if (loading || !data || !keyStatus?.is_configured || autoRefreshTriggeredRef.current) return;
    const nowSec = Math.floor(Date.now() / 1000);
    const fetchedAt = Number(data.inventory_meta?.fetched_at) || 0;
    const isStale = !data.inventory_meta?.has_snapshot || !fetchedAt || (nowSec - fetchedAt) >= AUTO_REFRESH_STALE_SECONDS;
    if (isStale) {
      autoRefreshTriggeredRef.current = true;
      handleRefreshInventory();
    }
  }, [loading, data, keyStatus?.is_configured]);

  const openLockEditor = (item) => {
    if (!item.is_tradeable) return;
    setEditingLockItemId(item.item_id);
    setLockDraftQty(String(item.effective_locked_qty || item.held_qty));
  };

  const cancelLockEditor = () => {
    setEditingLockItemId(null);
    setLockDraftQty('');
  };

  const saveLockQty = async (itemId, rawQty) => {
    const qty = Math.max(0, Math.floor(Number(rawQty) || 0));
    setError('');
    setSavingLockId(itemId);
    try {
      const payload = await api.updateInventoryLock(itemId, qty);
      hydrateFromPayload(payload);
      setEditingLockItemId(null);
      setLockDraftQty('');
    } catch (err) {
      setError(err.message || 'Failed to update item lock.');
    } finally {
      setSavingLockId(null);
    }
  };

  const items = data?.items || [];
  const categories = data?.categories || [];
  const summary = data?.summary || {
    total_value: 0,
    locked_value: 0,
    liquidatable_value: 0,
    total_unique: 0,
    total_qty: 0,
    locked_unique: 0,
    locked_qty: 0,
    sellable_unique: 0,
    sellable_qty: 0,
    untradeable_count: 0,
  };
  const mvMeta = data?.mv_meta || {};
  const invMeta = data?.inventory_meta || {};

  const itemsById = useMemo(() => {
    const map = new Map();
    for (const it of items) map.set(it.item_id, it);
    return map;
  }, [items]);

  const visibleCategories = useMemo(() => {
    if (!sellableOnly) return categories;
    const map = new Map();
    for (const item of items) {
      if (item.sellable_qty <= 0) continue;
      const prev = map.get(item.category) || {
        category: item.category,
        count: 0,
        held_qty: 0,
        total_value: 0,
        liquidatable_value: 0,
        locked_value: 0,
      };
      prev.count += 1;
      prev.held_qty += item.sellable_qty;
      prev.total_value += item.total_value;
      prev.liquidatable_value += item.liquidatable_value;
      prev.locked_value += item.locked_value;
      map.set(item.category, prev);
    }
    return Array.from(map.values()).sort(
      (a, b) => b.liquidatable_value - a.liquidatable_value || a.category.localeCompare(b.category)
    );
  }, [sellableOnly, categories, items]);

  const handleToggleSellableOnly = () => {
    const next = !sellableOnly;
    setSellableOnly(next);
    if (next) {
      if (statusFilter === 'locked') setStatusFilter('all');
      if (categoryFilter !== 'all') {
        const hasSellableInCat = items.some((it) => it.category === categoryFilter && it.sellable_qty > 0);
        if (!hasSellableInCat) setCategoryFilter('all');
      }
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (sellableOnly && item.sellable_qty <= 0) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!sellableOnly && statusFilter === 'sellable' && item.sellable_qty <= 0) return false;
      if (!sellableOnly && statusFilter === 'locked' && item.effective_locked_qty <= 0) return false;
      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchCat = item.category.toLowerCase().includes(q);
        if (!matchName && !matchCat) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const aVal = sellableOnly ? a.liquidatable_value : a.total_value;
      const bVal = sellableOnly ? b.liquidatable_value : b.total_value;
      const aQty = sellableOnly ? a.sellable_qty : a.held_qty;
      const bQty = sellableOnly ? b.sellable_qty : b.held_qty;
      switch (sortBy) {
        case 'total_asc':
          return aVal - bVal || a.name.localeCompare(b.name);
        case 'mv_desc':
          return b.market_value - a.market_value || a.name.localeCompare(b.name);
        case 'qty_desc':
          return bQty - aQty || a.name.localeCompare(b.name);
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'total_desc':
        default:
          return bVal - aVal || a.name.localeCompare(b.name);
      }
    });
    return list;
  }, [items, sellableOnly, categoryFilter, statusFilter, searchQuery, sortBy]);

  const filteredSellableItems = useMemo(
    () => filteredItems.filter((it) => it.sellable_qty > 0),
    [filteredItems]
  );

  const isFiltered = Boolean(searchQuery.trim() || categoryFilter !== 'all' || (!sellableOnly && statusFilter !== 'all'));

  const toggleSelectItem = (item) => {
    if (item.sellable_qty <= 0) return;
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[item.item_id] !== undefined) {
        delete next[item.item_id];
      } else {
        next[item.item_id] = item.sellable_qty;
      }
      return next;
    });
  };

  const handleAddFilteredSellable = () => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      for (const it of filteredSellableItems) {
        next[it.item_id] = it.sellable_qty;
      }
      return next;
    });
  };

  const handleUpdateSellQty = (itemId, rawVal) => {
    if (rawVal === '') {
      setSelectedMap((prev) => ({ ...prev, [itemId]: '' }));
      return;
    }
    const parsed = Math.max(0, Math.floor(Number(rawVal) || 0));
    setSelectedMap((prev) => ({ ...prev, [itemId]: parsed }));
  };

  const handleRemoveSelected = (itemId) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    setCustomPricesMap((prev) => {
      if (prev[itemId] === undefined) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const handleClearSelection = () => {
    setSelectedMap({});
    setCustomPricesMap({});
    setLumpSumOfferInput('');
  };

  const handleUpdateCustomPrice = (itemId, rawVal) => {
    if (rawVal === '') {
      setCustomPricesMap((prev) => {
        if (prev[itemId] === undefined) return prev;
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      return;
    }
    const cleaned = rawVal.replace(/[^0-9.]/g, '');
    setCustomPricesMap((prev) => ({ ...prev, [itemId]: cleaned }));
  };

  const handleMarketFeeChange = (feePct) => {
    setMarketFeePct(feePct);
    persistSettings({ market_fee_pct: feePct }, true);
  };

  const handleDefaultTradePctChange = (val, immediate = false) => {
    setDefaultTradePctInput(val);
    const num = Number(val);
    if (Number.isFinite(num) && num >= 1 && num <= 200) {
      persistSettings({ default_trade_pct: num }, immediate);
    }
  };

  const handleAddCategoryOverride = () => {
    const cat = newOverrideCat.trim();
    const num = Number(newOverridePct);
    if (!cat || !Number.isFinite(num) || num < 1 || num > 200) return;
    const rounded = Math.round(num * 100) / 100;
    const next = { ...categoryOverrides, [cat]: rounded };
    setCategoryOverrides(next);
    setNewOverrideCat('');
    persistSettings({ category_trade_pcts: next }, true);
  };

  const handleUpdateCategoryOverride = (cat, val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return;
    const clamped = Math.min(200, Math.max(1, Math.round(num * 100) / 100));
    const next = { ...categoryOverrides, [cat]: clamped };
    setCategoryOverrides(next);
    persistSettings({ category_trade_pcts: next }, false);
  };

  const handleDeleteCategoryOverride = (cat) => {
    const next = { ...categoryOverrides };
    delete next[cat];
    setCategoryOverrides(next);
    persistSettings({ category_trade_pcts: next }, true);
  };

  const defaultTradePct = useMemo(() => {
    const n = Number(defaultTradePctInput);
    if (!Number.isFinite(n)) return 98;
    return Math.min(200, Math.max(1, n));
  }, [defaultTradePctInput]);

  // Compute Payout Calculator breakdown
  const calc = useMemo(() => {
    const rows = [];
    let totalMv = 0;
    let totalTradePayout = 0;
    let totalUnits = 0;
    let usedOverrideCount = 0;
    let usedCustomPriceCount = 0;
    let hasExceededWarning = false;

    for (const [idStr, rawQty] of Object.entries(selectedMap)) {
      const item = itemsById.get(Number(idStr));
      if (!item) continue;

      const qty = rawQty === '' ? 0 : Math.max(0, Math.floor(Number(rawQty) || 0));
      const exceeds = qty > item.sellable_qty;
      if (exceeds) hasExceededWarning = true;

      const hasOverride = Object.prototype.hasOwnProperty.call(categoryOverrides, item.category);
      const fallbackPct = hasOverride ? Number(categoryOverrides[item.category]) : defaultTradePct;

      const rawOffer = customPricesMap[item.item_id];
      const parsedOffer = rawOffer !== undefined && rawOffer !== '' ? Number(rawOffer) : NaN;
      const hasCustomPrice = tradePricingMode === 'price' && Number.isFinite(parsedOffer) && parsedOffer > 0;

      const lineMv = qty * item.market_value;
      const lineTrade = hasCustomPrice ? qty * parsedOffer : lineMv * (fallbackPct / 100);
      const customPctOfMv = hasCustomPrice && item.market_value > 0
        ? (parsedOffer / item.market_value) * 100
        : null;

      if (hasCustomPrice) {
        usedCustomPriceCount++;
      } else if (hasOverride) {
        usedOverrideCount++;
      }

      totalMv += lineMv;
      totalTradePayout += lineTrade;
      totalUnits += qty;

      rows.push({
        item,
        qty,
        exceeds,
        hasOverride,
        fallbackPct,
        appliedPct: customPctOfMv !== null ? customPctOfMv : fallbackPct,
        hasCustomPrice,
        customUnitPrice: hasCustomPrice ? parsedOffer : null,
        customPctOfMv,
        lineMv: roundMoney(lineMv),
        lineTrade: roundMoney(lineTrade),
      });
    }

    rows.sort((a, b) => b.lineMv - a.lineMv || a.item.name.localeCompare(b.item.name));

    const roundedMv = roundMoney(totalMv);
    const marketFeeAmount = roundMoney(totalMv * (marketFeePct / 100));
    const marketNet = Math.max(0, roundedMv - marketFeeAmount);
    const tradeNet = roundMoney(totalTradePayout);
    const diffTradeVsMarket = tradeNet - marketNet;
    const tradeVsMv = tradeNet - roundedMv;
    const effectiveTradePct = totalMv > 0 ? (totalTradePayout / totalMv) * 100 : defaultTradePct;

    // Optional lump-sum batch offer comparison check
    const rawLump = lumpSumOfferInput.replace(/,/g, '').trim();
    const lumpNum = rawLump !== '' ? Number(rawLump) : NaN;
    const hasLumpSum = Number.isFinite(lumpNum) && lumpNum > 0;
    const lumpSum = hasLumpSum ? roundMoney(lumpNum) : null;
    const lumpSumPctOfMv = hasLumpSum && totalMv > 0 ? (lumpNum / totalMv) * 100 : null;
    const lumpSumVsMv = hasLumpSum ? roundMoney(lumpNum) - roundedMv : null;
    const lumpSumVsMarket = hasLumpSum ? roundMoney(lumpNum) - marketNet : null;

    return {
      rows,
      totalUnits,
      totalMv: roundedMv,
      marketFeeAmount,
      marketNet,
      tradeNet,
      diffTradeVsMarket,
      tradeVsMv,
      effectiveTradePct,
      usedOverrideCount,
      usedCustomPriceCount,
      hasExceededWarning,
      hasLumpSum,
      lumpSum,
      lumpSumPctOfMv,
      lumpSumVsMv,
      lumpSumVsMarket,
    };
  }, [selectedMap, itemsById, categoryOverrides, defaultTradePct, marketFeePct, tradePricingMode, customPricesMap, lumpSumOfferInput]);

  const overrideEntries = Object.entries(categoryOverrides).sort(([a], [b]) => a.localeCompare(b));
  const availableOverrideCategories = categories
    .map((c) => c.category)
    .filter((cat) => !Object.prototype.hasOwnProperty.call(categoryOverrides, cat));

  const liquidatablePct = summary.total_value > 0
    ? Math.round((summary.liquidatable_value / summary.total_value) * 100)
    : 0;
  const lockedPct = summary.total_value > 0
    ? Math.round((summary.locked_value / summary.total_value) * 100)
    : 0;

  const lastInvSyncText = invMeta.fetched_at
    ? formatTornTimestamp(invMeta.fetched_at).local
    : null;

  return (
    <div className="space-y-4 sm:space-y-5 pb-20 xl:pb-4">
      {/* Header Panel */}
      <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl relative overflow-hidden border-emerald-200/70 dark:border-emerald-500/20">
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-emerald-500/[0.07] dark:bg-emerald-500/[0.10] rounded-full blur-3xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 shadow-[0_0_16px_rgba(16,185,129,0.16)]">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white tracking-tight">
                Inventory &amp; Payouts
              </h1>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Live holdings valued at Torn&apos;s once-daily Market Value (MV). Lock items you keep to isolate your liquidatable total.
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-zinc-300">
                  <Coins className="w-3 h-3 text-emerald-500" />
                  MV: {mvMeta.mv_date ? `${mvMeta.mv_date} (daily)` : 'Fallback catalog'}
                </span>
                {lastInvSyncText && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-zinc-400">
                    Inventory synced: {lastInvSyncText}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefreshInventory}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white shadow-sm shadow-emerald-600/20 transition-all shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Inventory'}</span>
          </button>
        </div>

        {error && (
          <div className="relative mt-4 flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError('')}
              className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-200"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* 3 Summary Cards: Total / Liquidatable / Locked */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div
          className={`glass-panel rounded-2xl p-4 sm:p-5 border-slate-200/80 dark:border-white/[0.08] transition-opacity ${
            sellableOnly ? 'opacity-45' : ''
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-slate-400" />
              Total Inventory
            </span>
            <span>{summary.total_unique} items</span>
          </div>
          <div className="mt-2 text-2xl sm:text-[26px] font-bold font-mono tracking-tight text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(summary.total_value)}
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            {summary.total_qty.toLocaleString()} total units held
          </p>
        </div>

        <div
          className={`glass-panel rounded-2xl p-4 sm:p-5 relative overflow-hidden transition-all ${
            sellableOnly
              ? 'border-emerald-400 dark:border-emerald-400/60 ring-2 ring-emerald-500/20 shadow-lg shadow-emerald-500/10'
              : 'border-emerald-200/90 dark:border-emerald-500/25'
          }`}
        >
          <div className="absolute -bottom-8 -right-8 w-28 h-28 bg-emerald-500/[0.08] rounded-full blur-2xl pointer-events-none" />
          <div className="relative flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Available to Liquidate
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-[10px]">
              {liquidatablePct}%
            </span>
          </div>
          <div className="relative mt-2 text-2xl sm:text-[26px] font-bold font-mono tracking-tight text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatCurrency(summary.liquidatable_value)}
          </div>
          <p className="relative mt-1 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            {summary.sellable_unique} sellable items · {summary.sellable_qty.toLocaleString()} units
          </p>
        </div>

        <div
          className={`glass-panel rounded-2xl p-4 sm:p-5 border-amber-200/90 dark:border-amber-500/25 relative overflow-hidden transition-opacity ${
            sellableOnly ? 'opacity-45' : ''
          }`}
        >
          <div className="absolute -bottom-8 -right-8 w-28 h-28 bg-amber-500/[0.08] rounded-full blur-2xl pointer-events-none" />
          <div className="relative flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Locked / Non-Sellable
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 text-[10px]">
              {lockedPct}%
            </span>
          </div>
          <div className="relative mt-2 text-2xl sm:text-[26px] font-bold font-mono tracking-tight text-amber-700 dark:text-amber-400 tabular-nums">
            {formatCurrency(summary.locked_value)}
          </div>
          <p className="relative mt-1 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            {summary.locked_qty.toLocaleString()} units locked
            {summary.untradeable_count > 0 ? ` · ${summary.untradeable_count} untradeable` : ''}
          </p>
        </div>
      </div>

      {/* Loading / Empty State */}
      {loading ? (
        <div className="glass-panel rounded-2xl p-12 text-center border-slate-200/80 dark:border-white/[0.08]">
          <RefreshCw className="w-6 h-6 text-emerald-500 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-mono">Loading inventory...</p>
        </div>
      ) : !invMeta.has_snapshot ? (
        <div className="glass-panel rounded-2xl sm:rounded-3xl p-8 sm:p-12 text-center border-slate-200/80 dark:border-white/[0.08]">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto mb-4">
            <Package className="w-6 h-6" />
          </div>
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            No live inventory snapshot yet
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md mx-auto mt-1.5 leading-relaxed">
            Click <span className="font-semibold text-slate-700 dark:text-zinc-200">Refresh Inventory</span> to fetch your current Torn inventory (requires a Torn API key with Minimal or higher access). Item values come from Torn&apos;s global once-daily MV table, and untradeable items are locked automatically.
          </p>
          <button
            type="button"
            onClick={handleRefreshInventory}
            disabled={refreshing}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white shadow-sm transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Fetching from Torn...' : 'Fetch Live Inventory'}</span>
          </button>
        </div>
      ) : (
        /* Main Two-Zone Workspace: Left Inventory Table + Right Sticky Sell Calculator */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* LEFT: Held Inventory Table */}
          <div className="xl:col-span-8 glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xl border-slate-200/80 dark:border-white/[0.08] min-w-0">
            {/* Filter Toolbar */}
            <div className="flex flex-col gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.07]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2 self-start">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={sellableOnly}
                    onClick={handleToggleSellableOnly}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                      sellableOnly
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-600/25'
                        : 'bg-slate-100 dark:bg-[#090d16]/90 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-white/[0.10] hover:border-emerald-400/60 dark:hover:border-emerald-500/40'
                    }`}
                    title="Toggle to view only sellable items, categories, quantities, and values"
                  >
                    <span
                      className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                        sellableOnly ? 'bg-white/30' : 'bg-slate-300 dark:bg-white/[0.14]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                          sellableOnly ? 'translate-x-3.5' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                    <span>Sellable Only</span>
                  </button>

                  {sellableOnly ? (
                    <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 px-2.5 py-1 rounded-xl whitespace-nowrap">
                      {summary.sellable_unique} items · {formatCompactCurrency(summary.liquidatable_value)}
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] p-1 rounded-xl text-xs font-mono">
                      {[
                        { key: 'all', label: `All (${summary.total_unique})` },
                        { key: 'sellable', label: `Sellable (${summary.sellable_unique})` },
                        { key: 'locked', label: `Locked (${summary.locked_unique})` },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setStatusFilter(tab.key)}
                          className={`px-3 py-1 rounded-lg transition-all whitespace-nowrap ${
                            statusFilter === tab.key
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-500/30 shadow-sm'
                              : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 border border-transparent'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleAddFilteredSellable}
                  disabled={filteredSellableItems.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isFiltered
                    ? `Add Filtered Sellable (${filteredSellableItems.length})`
                    : `Add All Sellable (${filteredSellableItems.length})`}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="relative sm:col-span-5">
                  <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search item or category..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] text-base sm:text-xs font-mono text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div className="relative sm:col-span-4">
                  <Filter className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] text-base sm:text-xs font-mono text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                  >
                    <option value="all">
                      {sellableOnly
                        ? `All Sellable (${summary.sellable_unique}) — ${formatCompactCurrency(summary.liquidatable_value)}`
                        : `All Categories (${items.length})`}
                    </option>
                    {visibleCategories.map((cat) => (
                      <option key={cat.category} value={cat.category}>
                        {cat.category} ({cat.count}) — {formatCompactCurrency(sellableOnly ? cat.liquidatable_value : cat.total_value)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-[#090d16]/90 border border-slate-200 dark:border-white/[0.08] text-base sm:text-xs font-mono text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                  >
                    <option value="total_desc">{sellableOnly ? 'Sellable Val: High → Low' : 'Value: High → Low'}</option>
                    <option value="total_asc">{sellableOnly ? 'Sellable Val: Low → High' : 'Value: Low → High'}</option>
                    <option value="mv_desc">Unit MV: High → Low</option>
                    <option value="qty_desc">{sellableOnly ? 'Qty Sellable: High → Low' : 'Qty Held: High → Low'}</option>
                    <option value="name_asc">Name: A → Z</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto mt-3 -mx-2 px-2">
              <table className="w-full min-w-[660px] text-left border-collapse">
                <thead>
                  <tr className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500 border-b border-slate-200/80 dark:border-white/[0.06]">
                    <th className="py-2.5 pl-2 pr-2 w-10 text-center">Sell</th>
                    <th className="py-2.5 px-2">Item</th>
                    <th className="py-2.5 px-2 text-right">Held</th>
                    <th className="py-2.5 px-2 text-center">Locked</th>
                    <th className="py-2.5 px-2 text-right">Sellable</th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => setTrendWindow((w) => (w === '7d' ? '30d' : '7d'))}
                        className="inline-flex items-center gap-1 hover:text-teal-600 dark:hover:text-teal-400 transition-colors uppercase"
                        title="Toggle MV % change period between 7d and 30d"
                      >
                        <span>Unit MV</span>
                        <span className="px-1 py-0.5 rounded bg-slate-200/80 dark:bg-white/[0.08] text-[9px] text-slate-600 dark:text-zinc-300 lowercase">
                          {trendWindow}
                        </span>
                      </button>
                    </th>
                    <th className="py-2.5 pl-2 pr-2 text-right">
                      {sellableOnly ? 'Sellable Value' : 'Total Value'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.04] text-xs">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-xs font-mono text-slate-400 dark:text-zinc-500">
                        No inventory items match the current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const isSelected = selectedMap[item.item_id] !== undefined;
                      const isEditingLock = editingLockItemId === item.item_id;
                      const isZeroMv = item.market_value === 0;
                      const partiallyLocked = item.is_tradeable && item.effective_locked_qty > 0 && item.sellable_qty > 0;

                      return (
                        <tr
                          key={item.item_id}
                          className={`transition-colors ${
                            isSelected
                              ? 'bg-emerald-50/70 dark:bg-emerald-500/[0.07]'
                              : 'hover:bg-slate-50/90 dark:hover:bg-white/[0.025]'
                          }`}
                        >
                          {/* Select Checkbox */}
                          <td className="py-2.5 pl-2 pr-2 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={item.sellable_qty <= 0}
                              onChange={() => toggleSelectItem(item)}
                              title={
                                item.sellable_qty <= 0
                                  ? (item.is_tradeable ? 'Fully locked' : 'Untradeable item')
                                  : (isSelected ? 'Remove from calculator' : 'Add to payout calculator')
                              }
                              className="w-4 h-4 rounded accent-emerald-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
                            />
                          </td>

                          {/* Item Name + Meta Badges */}
                          <td className="py-2.5 px-2 min-w-[200px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setChartItem(item)}
                                className="group/item inline-flex items-center gap-1 text-left font-medium text-slate-900 dark:text-zinc-100 hover:text-teal-600 dark:hover:text-teal-400 transition-colors cursor-pointer"
                                title={`View ${item.name} daily MV chart`}
                              >
                                <span className="group-hover/item:underline">{item.name}</span>
                                <LineChart className="w-3 h-3 text-slate-400 opacity-0 group-hover/item:opacity-100 group-hover/item:text-teal-500 transition-opacity shrink-0" />
                              </button>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-zinc-400">
                                {item.category}
                              </span>
                              {!item.is_tradeable && (
                                <span
                                  className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/25"
                                  title="Torn marks this item as untradeable (auto-locked)"
                                >
                                  <ShieldAlert className="w-2.5 h-2.5" />
                                  Untradeable
                                </span>
                              )}
                              {item.equipped_qty > 0 && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300">
                                  Equipped: {item.equipped_qty}
                                </span>
                              )}
                              {item.faction_owned_qty > 0 && (
                                <span
                                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/25"
                                  title="Borrowed from faction armory (auto-locked)"
                                >
                                  Faction ({item.faction_owned_qty})
                                </span>
                              )}
                            </div>
                            {isZeroMv && item.zero_mv_since && (
                              <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 mt-0.5">
                                $0 MV since {item.zero_mv_since}
                              </div>
                            )}
                          </td>

                          {/* Held Qty */}
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                            {item.held_qty.toLocaleString()}
                          </td>

                          {/* Lock Control */}
                          <td className="py-2.5 px-2 text-center">
                            {!item.is_tradeable ? (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 text-[10px] font-mono text-amber-700 dark:text-amber-300"
                                title="Automatically locked because item is untradeable in Torn"
                              >
                                <Lock className="w-2.5 h-2.5" />
                                Auto ({item.held_qty})
                              </span>
                            ) : item.faction_owned_qty >= item.held_qty ? (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 text-[10px] font-mono text-amber-700 dark:text-amber-300"
                                title="Automatically locked because item is faction-owned"
                              >
                                <Lock className="w-2.5 h-2.5" />
                                Faction ({item.held_qty})
                              </span>
                            ) : isEditingLock ? (
                              <div className="inline-flex items-center gap-1 bg-white dark:bg-[#090d16] border border-amber-300 dark:border-amber-500/40 rounded-lg p-0.5 shadow-sm">
                                <input
                                  type="number"
                                  min={0}
                                  max={item.held_qty}
                                  value={lockDraftQty}
                                  onChange={(e) => setLockDraftQty(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveLockQty(item.item_id, lockDraftQty);
                                    if (e.key === 'Escape') cancelLockEditor();
                                  }}
                                  autoFocus
                                  className="w-14 px-1.5 py-0.5 text-xs font-mono text-right bg-transparent text-slate-900 dark:text-white focus:outline-none tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => setLockDraftQty(String(item.held_qty))}
                                  className="px-1 py-0.5 rounded text-[10px] font-mono text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20"
                                  title="Lock entire stack"
                                >
                                  All
                                </button>
                                <button
                                  type="button"
                                  disabled={savingLockId === item.item_id}
                                  onClick={() => saveLockQty(item.item_id, lockDraftQty)}
                                  className="p-0.5 rounded text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 disabled:opacity-50"
                                  title="Save lock"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelLockEditor}
                                  className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
                                  title="Cancel"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openLockEditor(item)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-mono transition-colors ${
                                  item.effective_locked_qty > 0
                                    ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 font-semibold'
                                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-white/[0.06] border border-transparent'
                                }`}
                                title={
                                  item.effective_locked_qty > 0
                                    ? 'Click to change or clear locked quantity'
                                    : 'Click to lock quantity you want to keep'
                                }
                              >
                                {item.effective_locked_qty > 0 ? (
                                  <>
                                    <Lock className="w-3 h-3" />
                                    {item.effective_locked_qty.toLocaleString()}
                                  </>
                                ) : (
                                  <Unlock className="w-3 h-3" />
                                )}
                              </button>
                            )}
                          </td>

                          {/* Sellable Qty */}
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                            <span
                              className={
                                item.sellable_qty > 0
                                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                  : 'text-slate-400 dark:text-zinc-600'
                              }
                            >
                              {item.sellable_qty.toLocaleString()}
                            </span>
                          </td>

                          {/* Unit MV + compact 7d/30d % change badge */}
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                            {isZeroMv ? (
                              <span className="text-slate-400 dark:text-zinc-600">$0</span>
                            ) : (
                              (() => {
                                const pct = trendWindow === '30d' ? item.mv_change_30d_pct : item.mv_change_7d_pct;
                                const refDate = trendWindow === '30d' ? item.mv_30d_date : item.mv_7d_date;
                                const refMv = trendWindow === '30d' ? item.mv_30d_ago : item.mv_7d_ago;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => setChartItem(item)}
                                    className="inline-flex flex-col items-end hover:text-teal-600 dark:hover:text-teal-400 transition-colors cursor-pointer"
                                    title={
                                      refMv !== null && refMv !== undefined
                                        ? `${trendWindow} ago (${refDate}): ${formatCurrency(refMv)} — click to open chart`
                                        : 'Click to open MV price history chart'
                                    }
                                  >
                                    <span>{formatCurrency(item.market_value)}</span>
                                    {pct !== null && pct !== undefined && (
                                      <span
                                        className={`text-[10px] font-semibold leading-tight ${
                                          pct > 0
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : pct < 0
                                              ? 'text-rose-600 dark:text-rose-400'
                                              : 'text-slate-400 dark:text-zinc-500'
                                        }`}
                                      >
                                        {pct > 0 ? '+' : ''}{pct.toFixed(1)}%
                                      </span>
                                    )}
                                  </button>
                                );
                              })()
                            )}
                          </td>

                          {/* Total Value or Sellable Value */}
                          <td className="py-2.5 pl-2 pr-2 text-right font-mono tabular-nums">
                            {sellableOnly ? (
                              <>
                                <div className={isZeroMv ? 'text-slate-400 dark:text-zinc-600' : 'text-emerald-700 dark:text-emerald-400 font-semibold'}>
                                  {formatCurrency(item.liquidatable_value)}
                                </div>
                                {partiallyLocked && (
                                  <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                                    of {formatCompactCurrency(item.total_value)} held
                                  </div>
                                )}
                              </>
                            ) : (
                              <>
                                <div className={isZeroMv ? 'text-slate-400 dark:text-zinc-600' : 'text-slate-900 dark:text-white font-semibold'}>
                                  {formatCurrency(item.total_value)}
                                </div>
                                {partiallyLocked && (
                                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                                    Sellable: {formatCompactCurrency(item.liquidatable_value)}
                                  </div>
                                )}
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* RIGHT: Sticky Payout Calculator */}
          <div
            ref={calcSectionRef}
            className="xl:col-span-4 xl:sticky xl:top-20 glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xl border-teal-200/80 dark:border-teal-500/20 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/[0.07]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/30 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                    Payout Calculator
                  </h2>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                    {calc.rows.length} item{calc.rows.length === 1 ? '' : 's'} · {calc.totalUnits.toLocaleString()} units
                  </p>
                </div>
              </div>
              {calc.rows.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="text-[11px] font-mono text-slate-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Selected Items List */}
            {calc.rows.length === 0 ? (
              <div className="py-7 px-3 rounded-2xl border border-dashed border-slate-200 dark:border-white/[0.10] text-center bg-slate-50/50 dark:bg-white/[0.015]">
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Check items on the left or click <span className="font-semibold text-slate-800 dark:text-zinc-200">Add All Sellable</span> to compare Item Market vs. Player Trade payouts.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                {calc.rows.map(({ item, qty, exceeds, hasOverride, fallbackPct, hasCustomPrice, customPctOfMv, lineMv, lineTrade }) => (
                  <div
                    key={item.item_id}
                    className={`p-2.5 rounded-xl border transition-colors ${
                      exceeds
                        ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/35'
                        : 'bg-slate-50/90 dark:bg-[#090d16]/75 border-slate-200/80 dark:border-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 dark:text-zinc-100 truncate">
                          {item.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] font-mono text-slate-500 dark:text-zinc-400">
                          <span>MV: {formatCurrency(item.market_value)}</span>
                          {hasCustomPrice ? (
                            <span
                              className={`px-1.5 py-0.2 rounded font-semibold ${
                                customPctOfMv === null
                                  ? 'bg-slate-200 dark:bg-white/[0.08] text-slate-600 dark:text-zinc-300'
                                  : customPctOfMv >= 100
                                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                    : customPctOfMv >= 100 - marketFeePct
                                      ? 'bg-teal-100 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                                      : 'bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {customPctOfMv !== null ? `${formatPct(customPctOfMv)} MV` : 'Custom $'}
                            </span>
                          ) : hasOverride ? (
                            <span className="px-1 py-0.2 rounded bg-teal-100 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300">
                              {formatPct(fallbackPct)} trade
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSelected(item.item_id)}
                        className="text-slate-400 hover:text-rose-500 dark:text-zinc-500 dark:hover:text-rose-400 p-0.5 shrink-0"
                        aria-label={`Remove ${item.name}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400">Qty</span>
                        <input
                          type="number"
                          min={0}
                          value={selectedMap[item.item_id]}
                          onChange={(e) => handleUpdateSellQty(item.item_id, e.target.value)}
                          className="w-20 px-2 py-1 rounded-lg bg-white dark:bg-[#0d121f] border border-slate-200 dark:border-white/[0.10] text-xs font-mono text-right text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-teal-500/60"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateSellQty(item.item_id, item.sellable_qty)}
                          className="px-1.5 py-1 rounded-lg text-[10px] font-mono bg-slate-200/70 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-600 dark:text-zinc-300"
                        >
                          Max ({item.sellable_qty})
                        </button>
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-800 dark:text-zinc-200 tabular-nums">
                        {formatCurrency(hasCustomPrice ? lineTrade : lineMv)}
                      </span>
                    </div>

                    {/* Optional per-item offer input (only shown in Offer $ mode to keep default view calm) */}
                    {tradePricingMode === 'price' && (
                      <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-white/[0.05] flex items-center justify-between gap-2">
                        <label className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                          Offer $/ea
                        </label>
                        <div className="flex items-center gap-1 min-w-0">
                          <div className="relative">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400">
                              $
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={customPricesMap[item.item_id] ?? ''}
                              onChange={(e) => handleUpdateCustomPrice(item.item_id, e.target.value)}
                              placeholder={`Auto (${formatPct(fallbackPct)})`}
                              className="w-32 pl-4 pr-2 py-1 rounded-lg bg-white dark:bg-[#0d121f] border border-slate-200 dark:border-white/[0.10] text-xs font-mono text-right text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 placeholder:text-[10px] tabular-nums focus:outline-none focus:border-emerald-500/60"
                            />
                          </div>
                          {customPricesMap[item.item_id] !== undefined && (
                            <button
                              type="button"
                              onClick={() => handleUpdateCustomPrice(item.item_id, '')}
                              className="p-1 text-slate-400 hover:text-rose-500 dark:text-zinc-500 dark:hover:text-rose-400"
                              title="Reset to auto %"
                              aria-label={`Reset custom price for ${item.name}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {exceeds && (
                      <p className="mt-1 text-[10px] font-mono text-amber-700 dark:text-amber-300">
                        Exceeds sellable qty ({item.sellable_qty}).
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Simple Selling Controls */}
            <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-white/[0.07]">
              {/* Item Market Fee Toggle */}
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-sky-500" />
                  Item Market Fee
                </label>
                <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#090d16] border border-slate-200 dark:border-white/[0.08]">
                  {MARKET_FEE_OPTIONS.map((fee) => (
                    <button
                      key={fee}
                      type="button"
                      onClick={() => handleMarketFeeChange(fee)}
                      className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold transition-all ${
                        marketFeePct === fee
                          ? 'bg-sky-50 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/35 shadow-sm'
                          : 'text-slate-500 dark:text-zinc-400 border border-transparent hover:text-slate-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      {fee}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Player Trade Mode + % Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <Handshake className="w-3.5 h-3.5 text-emerald-500" />
                    Player Trade
                  </span>
                  <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#090d16] border border-slate-200 dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setTradePricingMode('percent')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                        tradePricingMode === 'percent'
                          ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35 shadow-sm'
                          : 'text-slate-500 dark:text-zinc-400 border border-transparent hover:text-slate-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      By %
                    </button>
                    <button
                      type="button"
                      onClick={() => setTradePricingMode('price')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                        tradePricingMode === 'price'
                          ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35 shadow-sm'
                          : 'text-slate-500 dark:text-zinc-400 border border-transparent hover:text-slate-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      Offer $
                      {calc.usedCustomPriceCount > 0 ? ` (${calc.usedCustomPriceCount})` : ''}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                    {tradePricingMode === 'price' ? 'Fallback % (blank rows)' : 'Default trade %'}
                  </label>
                  <div className="relative w-24">
                    <input
                      type="number"
                      min={1}
                      max={200}
                      step="0.1"
                      value={defaultTradePctInput}
                      onChange={(e) => handleDefaultTradePctChange(e.target.value, false)}
                      className="w-full pl-2.5 pr-6 py-1 rounded-xl bg-slate-100/90 dark:bg-[#090d16] border border-slate-200 dark:border-white/[0.10] text-xs font-mono font-semibold text-right text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-emerald-500/60"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-mono text-slate-400">
                      %
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  {TRADE_PCT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleDefaultTradePctChange(String(preset), true)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-mono border transition-colors ${
                        Number(defaultTradePctInput) === preset
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-semibold'
                          : 'bg-slate-100/80 dark:bg-white/[0.04] border-slate-200/70 dark:border-white/[0.07] text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Collapsible Category Overrides */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowOverrides((s) => !s)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100/70 hover:bg-slate-100 dark:bg-white/[0.03] dark:hover:bg-white/[0.06] border border-slate-200/70 dark:border-white/[0.06] text-[11px] font-medium text-slate-600 dark:text-zinc-300 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    Category % overrides
                    {overrideEntries.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 text-[10px] font-mono">
                        {overrideEntries.length}
                      </span>
                    )}
                  </span>
                  {showOverrides ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showOverrides && (
                  <div className="mt-2 p-2.5 rounded-xl bg-slate-50/90 dark:bg-[#090d16]/80 border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                    <p className="text-[10px] text-slate-500 dark:text-zinc-400 leading-snug">
                      Optional: override the main {formatPct(defaultTradePct)} trade rate for specific categories (e.g., Plushie → 98%, Drug → 101%).
                    </p>

                    {overrideEntries.map(([cat, pct]) => (
                      <div key={cat} className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-700 dark:text-zinc-200 truncate">{cat}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="relative">
                            <input
                              type="number"
                              min={1}
                              max={200}
                              step="0.1"
                              value={pct}
                              onChange={(e) => handleUpdateCategoryOverride(cat, e.target.value)}
                              className="w-16 pl-2 pr-5 py-0.5 rounded-lg bg-white dark:bg-[#0d121f] border border-slate-200 dark:border-white/[0.10] text-[11px] font-mono text-right text-slate-900 dark:text-white"
                            />
                            <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400">
                              %
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategoryOverride(cat)}
                            className="p-1 text-slate-400 hover:text-rose-500 dark:text-zinc-500 dark:hover:text-rose-400"
                            aria-label={`Remove ${cat} override`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {availableOverrideCategories.length > 0 && (
                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200/70 dark:border-white/[0.06]">
                        <select
                          value={newOverrideCat}
                          onChange={(e) => setNewOverrideCat(e.target.value)}
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white dark:bg-[#0d121f] border border-slate-200 dark:border-white/[0.10] text-[11px] font-mono text-slate-800 dark:text-zinc-200"
                        >
                          <option value="">Select category...</option>
                          {availableOverrideCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          step="0.1"
                          value={newOverridePct}
                          onChange={(e) => setNewOverridePct(e.target.value)}
                          className="w-16 px-2 py-1 rounded-lg bg-white dark:bg-[#0d121f] border border-slate-200 dark:border-white/[0.10] text-[11px] font-mono text-right text-slate-900 dark:text-white"
                          placeholder="%"
                        />
                        <button
                          type="button"
                          onClick={handleAddCategoryOverride}
                          disabled={!newOverrideCat}
                          className="px-2 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white text-[11px] font-semibold"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Payout Comparison Cards */}
            <div className="space-y-2 pt-3 border-t border-slate-200/80 dark:border-white/[0.07]">
              {/* Baseline MV */}
              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.06]">
                <span className="text-xs font-mono text-slate-600 dark:text-zinc-400">
                  Total MV (Baseline)
                </span>
                <span className="text-sm font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(calc.totalMv)}
                </span>
              </div>

              {/* Item Market */}
              <div className="px-3 py-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-500/[0.07] border border-sky-200/80 dark:border-sky-500/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5" />
                    Item Market ({marketFeePct}% fee)
                  </span>
                  <span className="text-sm font-mono font-bold text-sky-900 dark:text-sky-200 tabular-nums">
                    {formatCurrency(calc.marketNet)}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] font-mono text-sky-700/80 dark:text-sky-400/80 text-right tabular-nums">
                  Fee deducted: -{formatCurrency(calc.marketFeeAmount)}
                </div>
              </div>

              {/* Player Trade */}
              <div className="px-3 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/[0.07] border border-emerald-200/80 dark:border-emerald-500/25">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <Handshake className="w-3.5 h-3.5" />
                    Player Trade (
                    {calc.usedCustomPriceCount > 0
                      ? `~${formatPct(calc.effectiveTradePct)} custom`
                      : calc.usedOverrideCount > 0
                        ? `~${formatPct(calc.effectiveTradePct)} mixed`
                        : formatPct(defaultTradePct)}
                    )
                  </span>
                  <span className="text-sm font-mono font-bold text-emerald-900 dark:text-emerald-200 tabular-nums">
                    {formatCurrency(calc.tradeNet)}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] font-mono text-emerald-700/80 dark:text-emerald-400/80 text-right tabular-nums">
                  vs MV: {calc.tradeVsMv >= 0 ? '+' : ''}{formatCurrency(calc.tradeVsMv)}
                </div>
              </div>

              {/* Recommendation Callout */}
              {calc.totalMv > 0 && (
                <div
                  className={`px-3 py-2 rounded-xl text-[11px] font-mono text-center border ${
                    calc.diffTradeVsMarket > 0
                      ? 'bg-emerald-100/70 dark:bg-emerald-500/15 border-emerald-300/80 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                      : calc.diffTradeVsMarket < 0
                        ? 'bg-sky-100/70 dark:bg-sky-500/15 border-sky-300/80 dark:border-sky-500/30 text-sky-800 dark:text-sky-200'
                        : 'bg-slate-100 dark:bg-white/[0.05] border-slate-200 dark:border-white/[0.10] text-slate-600 dark:text-zinc-300'
                  }`}
                >
                  {calc.diffTradeVsMarket > 0
                    ? `Player Trade pays +${formatCurrency(calc.diffTradeVsMarket)} more than Item Market (${marketFeePct}%)`
                    : calc.diffTradeVsMarket < 0
                      ? `Item Market (${marketFeePct}%) pays +${formatCurrency(Math.abs(calc.diffTradeVsMarket))} more than Player Trade`
                      : `Item Market and Player Trade pay the exact same amount`}
                </div>
              )}

              {/* Optional Collapsible Lump-Sum Offer Check */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowLumpSum((s) => !s)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100/70 hover:bg-slate-100 dark:bg-white/[0.03] dark:hover:bg-white/[0.06] border border-slate-200/70 dark:border-white/[0.06] text-[11px] font-medium text-slate-600 dark:text-zinc-300 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    Check a lump-sum offer
                    {calc.hasLumpSum && calc.lumpSumPctOfMv !== null && (
                      <span className="px-1.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 text-[10px] font-mono">
                        {formatPct(calc.lumpSumPctOfMv)}
                      </span>
                    )}
                  </span>
                  {showLumpSum ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showLumpSum && (
                  <div className="mt-2 p-2.5 rounded-xl bg-slate-50/90 dark:bg-[#090d16]/80 border border-slate-200/80 dark:border-white/[0.07] space-y-2">
                    <p className="text-[10px] text-slate-500 dark:text-zinc-400 leading-snug">
                      Quoted one total price for the whole batch? Enter it below to see what % of MV you&apos;re getting.
                    </p>
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1 min-w-0">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                          $
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={lumpSumOfferInput}
                          onChange={(e) => setLumpSumOfferInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                          placeholder="e.g. 16800000"
                          className="w-full pl-6 pr-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0d121f] border border-slate-200 dark:border-white/[0.10] text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 tabular-nums focus:outline-none focus:border-teal-500/60"
                        />
                      </div>
                      {lumpSumOfferInput && (
                        <button
                          type="button"
                          onClick={() => setLumpSumOfferInput('')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-200/60 dark:text-zinc-500 dark:hover:text-rose-400 dark:hover:bg-white/[0.06]"
                          title="Clear offer"
                          aria-label="Clear lump-sum offer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {calc.hasLumpSum && (
                      calc.totalMv <= 0 ? (
                        <p className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                          Select items with MV &gt; $0 to calculate %.
                        </p>
                      ) : (
                        <div className="pt-1.5 border-t border-slate-200/60 dark:border-white/[0.06] space-y-1 text-[11px] font-mono">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 dark:text-zinc-400">% of MV</span>
                            <span
                              className={`font-bold tabular-nums ${
                                calc.lumpSumPctOfMv >= 100
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : calc.lumpSumPctOfMv >= 100 - marketFeePct
                                    ? 'text-teal-600 dark:text-teal-400'
                                    : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {formatPct(calc.lumpSumPctOfMv)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 dark:text-zinc-400">vs MV</span>
                            <span className="text-slate-800 dark:text-zinc-200 tabular-nums">
                              {calc.lumpSumVsMv >= 0 ? '+' : ''}{formatCurrency(calc.lumpSumVsMv)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 dark:text-zinc-400">vs Market ({marketFeePct}%)</span>
                            <span
                              className={`font-semibold tabular-nums ${
                                calc.lumpSumVsMarket >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-sky-600 dark:text-sky-400'
                              }`}
                            >
                              {calc.lumpSumVsMarket >= 0 ? '+' : ''}{formatCurrency(calc.lumpSumVsMarket)}
                            </span>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              {calc.hasExceededWarning && (
                <p className="text-[10px] font-mono text-center text-amber-600 dark:text-amber-400">
                  Note: one or more selected quantities exceed your unlocked sellable quantity.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Quick-Jump Pill to Payout Calculator */}
      {calc.rows.length > 0 && (
        <div className="xl:hidden fixed bottom-4 left-4 right-4 z-30 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={() => calcSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold shadow-2xl border border-white/10"
          >
            <Calculator className="w-4 h-4" />
            <span>
              Payouts: {calc.rows.length} items · MV {formatCompactCurrency(calc.totalMv)}
            </span>
          </button>
        </div>
      )}

      {/* Daily MV Price History Chart Modal */}
      {chartItem && (
        <ItemPriceHistoryModal item={chartItem} onClose={() => setChartItem(null)} />
      )}
    </div>
  );
}
