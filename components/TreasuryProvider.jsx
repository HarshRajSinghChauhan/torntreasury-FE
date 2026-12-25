'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, clearAuthToken, getAuthToken, setAuthToken } from '../lib/api';

const TreasuryContext = createContext(null);

export function TreasuryProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [wealth, setWealth] = useState(null);
  const [wealthHistory, setWealthHistory] = useState([]);
  const [bank, setBank] = useState(null);
  const [muggings, setMuggings] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [vault, setVault] = useState(null);
  const [cayman, setCayman] = useState(null);
  const [dashboardAnalytics, setDashboardAnalytics] = useState(null);
  const [expenses, setExpenses] = useState(null);
  const [budget, setBudget] = useState(null);
  const [properties, setProperties] = useState(null);
  const [transfers, setTransfers] = useState(null);
  const [war, setWar] = useState(null);
  const [addiction, setAddiction] = useState(null);
  const [selectedWarId, setSelectedWarId] = useState(null);
  const selectedWarIdRef = useRef(null);
  const [logs, setLogs] = useState(null);
  const [keyStatus, setKeyStatus] = useState(null);
  const [rateLimit, setRateLimit] = useState(null);

  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);
  const [syncNotice, setSyncNotice] = useState(null);

  const resetUserData = useCallback(() => {
    setWealth(null);
    setWealthHistory([]);
    setBank(null);
    setMuggings(null);
    setLedger(null);
    setVault(null);
    setCayman(null);
    setDashboardAnalytics(null);
    setExpenses(null);
    setBudget(null);
    setProperties(null);
    setTransfers(null);
    setWar(null);
    setAddiction(null);
    setSelectedWarId(null);
    selectedWarIdRef.current = null;
    setLogs(null);
    setKeyStatus(null);
    setRateLimit(null);
    setLastSynced(null);
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
    setUser(null);
    resetUserData();
    setBackendOnline(false);
  }, [resetUserData]);

  // Verify existing JWT token on initial load
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setAuthReady(true);
      setLoading(false);
      return;
    }

    api.getMe()
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          if (res.rate_limit) setRateLimit(res.rate_limit);
        } else {
          clearAuthToken();
        }
      })
      .catch(() => {
        clearAuthToken();
      })
      .finally(() => {
        setAuthReady(true);
      });
  }, []);

  // Listen for 401 unauthorized events from api.js
  useEffect(() => {
    const handleUnauth = () => {
      logout();
    };
    window.addEventListener('tt:unauthorized', handleUnauth);
    return () => window.removeEventListener('tt:unauthorized', handleUnauth);
  }, [logout]);

  const loadAllData = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const [
        wealthRes,
        wealthHistoryRes,
        bankRes,
        muggingsRes,
        ledgerRes,
        vaultRes,
        caymanRes,
        analyticsRes,
        expensesRes,
        budgetRes,
        propertiesRes,
        transfersRes,
        warRes,
        addictionRes,
        logsRes,
        statusRes
      ] = await Promise.all([
        api.getWealthOverview().catch(e => { console.error('Wealth err:', e); return null; }),
        api.getWealthHistory(15).catch(() => []),
        api.getActiveBank().catch(e => { console.error('Bank err:', e); return null; }),
        api.getMuggings({ page: 1, limit: 10 }).catch(e => { console.error('Muggings err:', e); return null; }),
        api.getLedger({ page: 1, limit: 10 }).catch(e => { console.error('Ledger err:', e); return null; }),
        api.getVault({ page: 1, limit: 10 }).catch(e => { console.error('Vault err:', e); return null; }),
        api.getCayman({ page: 1, limit: 10 }).catch(() => null),
        api.getDashboardAnalytics().catch(() => null),
        api.getExpenses({ page: 1, limit: 10, view: 'grouped', channel: 'all' }).catch(e => { console.error('Expenses err:', e); return null; }),
        api.getBudget().catch(e => { console.error('Budget err:', e); return null; }),
        api.getProperties({ page: 1, limit: 10, view: 'overview', filter: 'all' }).catch(e => { console.error('Properties err:', e); return null; }),
        api.getTransfers({ page: 1, limit: 10, view: 'transfers', filter: 'all' }).catch(e => { console.error('Transfers err:', e); return null; }),
        api.getWarOverview({ warId: selectedWarIdRef.current, page: 1, limit: 10, view: 'hits', filter: 'all', warsPage: 1, warsLimit: 10 }).catch(e => { console.error('War err:', e); return null; }),
        api.getAddiction({ page: 1, limit: 10, filter: 'all' }).catch(() => null),
        api.getLogs({ page: 1, limit: 10 }).catch(e => { console.error('Logs err:', e); return null; }),
        api.getKeyStatus().catch(() => null)
      ]);

      const isOnline = !!(wealthRes || statusRes || bankRes || muggingsRes);
      setBackendOnline(isOnline);

      if (wealthRes) setWealth(wealthRes);
      if (Array.isArray(wealthHistoryRes)) setWealthHistory(wealthHistoryRes);
      if (bankRes) setBank(bankRes);
      if (muggingsRes) setMuggings(muggingsRes);
      if (ledgerRes) setLedger(ledgerRes);
      if (vaultRes) setVault(vaultRes);
      if (caymanRes) setCayman(caymanRes);
      if (analyticsRes) setDashboardAnalytics(analyticsRes);
      if (expensesRes) setExpenses(expensesRes);
      if (budgetRes) setBudget(budgetRes);
      if (propertiesRes) setProperties(propertiesRes);
      if (transfersRes) setTransfers(transfersRes);
      if (warRes) setWar(warRes);
      if (addictionRes) setAddiction(addictionRes);
      if (logsRes) setLogs(logsRes);
      if (statusRes) {
        setKeyStatus(statusRes);
        if (statusRes.rate_limit) setRateLimit(statusRes.rate_limit);
      }

      if (wealthRes?.timestamp) {
        setLastSynced(wealthRes.timestamp);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAuthenticated = useCallback((token, authUser) => {
    setAuthToken(token);
    setUser(authUser);
    setLoading(true);
    loadAllData();
  }, [loadAllData]);

  useEffect(() => {
    if (!authReady || !user) return;
    loadAllData();
    // Poll every 5 minutes only when the tab is visible (manual Sync refreshes immediately)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadAllData();
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [authReady, user, loadAllData]);

  const handleSync = useCallback(async () => {
    if (!user) return;
    setIsSyncing(true);
    setSyncNotice(null);
    try {
      const res = await api.triggerSync();
      setLastSynced(res.synced_at);
      if (res.rate_limit) {
        setRateLimit(res.rate_limit);
      }
      if (res.message) {
        setSyncNotice(res.message);
      } else {
        setSyncNotice('Sync completed successfully!');
      }
      await loadAllData();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Sync failed';
      setSyncNotice(`Sync Error: ${errorMsg}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncNotice(null), 7000);
    }
  }, [user, loadAllData]);

  const selectWar = useCallback(async (warId, { syncOnly = false } = {}) => {
    selectedWarIdRef.current = warId;
    setSelectedWarId(warId);
    if (syncOnly || !getAuthToken()) return;
    try {
      const res = await api.getWarOverview({ warId, page: 1, limit: 10, view: 'hits', filter: 'all', warsPage: 1, warsLimit: 10 });
      if (res) setWar(res);
    } catch (err) {
      console.error('War selection err:', err);
    }
  }, []);

  const updateAddictionSettings = useCallback(async (settings) => {
    if (!getAuthToken()) return null;
    const res = await api.updateAddictionSettings(settings);
    if (res) setAddiction(res);
    return res;
  }, []);

  const updateAddictionMitigation = useCallback(async (customPct) => {
    return updateAddictionSettings({ custom_mitigation_pct: customPct });
  }, [updateAddictionSettings]);

  const updateBudgetSettings = useCallback(async (settings) => {
    if (!getAuthToken()) return null;
    const res = await api.updateBudgetSettings(settings);
    if (res) setBudget(res);
    return res;
  }, []);

  const addBudgetItem = useCallback(async (item) => {
    if (!getAuthToken()) return null;
    const res = await api.addBudgetItem(item);
    if (res) setBudget(res);
    return res;
  }, []);

  const updateBudgetItem = useCallback(async (id, item) => {
    if (!getAuthToken()) return null;
    const res = await api.updateBudgetItem(id, item);
    if (res) setBudget(res);
    return res;
  }, []);

  const deleteBudgetItem = useCallback(async (id) => {
    if (!getAuthToken()) return null;
    const res = await api.deleteBudgetItem(id);
    if (res) setBudget(res);
    return res;
  }, []);

  const refreshBudgetBankRates = useCallback(async () => {
    if (!getAuthToken()) return null;
    const res = await api.refreshBudgetBankRates();
    if (res?.overview) setBudget(res.overview);
    return res;
  }, []);

  const updateTransferComment = useCallback(async (logId, comment) => {
    if (!getAuthToken()) return null;
    const saved = await api.updateTransferComment(logId, comment);
    if (saved) {
      setTransfers((prev) => {
        if (!prev) return prev;
        const patchRow = (t) =>
          t.log_id === logId
            ? { ...t, comment: saved.comment || '', comment_updated_at: saved.updated_at || null }
            : t;

        const existingItems = prev.items || prev.transfers || [];
        const previousRow = existingItems.find((t) => t.log_id === logId);
        const hadComment = Boolean(previousRow?.comment);
        const hasCommentNow = Boolean(saved.comment);
        const delta = (hasCommentNow ? 1 : 0) - (hadComment ? 1 : 0);

        return {
          ...prev,
          summary: {
            ...(prev.summary || {}),
            commented_count: Math.max(0, (prev.summary?.commented_count || 0) + delta)
          },
          ...(prev.items ? { items: prev.items.map(patchRow) } : {}),
          ...(prev.transfers ? { transfers: prev.transfers.map(patchRow) } : {})
        };
      });
    }
    return saved;
  }, []);

  return (
    <TreasuryContext.Provider
      value={{
        user,
        authReady,
        handleAuthenticated,
        logout,
        wealth,
        wealthHistory,
        bank,
        muggings,
        ledger,
        vault,
        cayman,
        dashboardAnalytics,
        expenses,
        budget,
        updateBudgetSettings,
        addBudgetItem,
        updateBudgetItem,
        deleteBudgetItem,
        refreshBudgetBankRates,
        properties,
        transfers,
        updateTransferComment,
        war,
        addiction,
        updateAddictionSettings,
        updateAddictionMitigation,
        selectedWarId,
        selectWar,
        logs,
        keyStatus,
        rateLimit,
        loading,
        isSyncing,
        backendOnline,
        lastSynced,
        syncNotice,
        loadAllData,
        handleSync,
      }}
    >
      {children}
    </TreasuryContext.Provider>
  );
}

export function useTreasury() {
  const ctx = useContext(TreasuryContext);
  if (!ctx) {
    throw new Error('useTreasury must be used within a TreasuryProvider');
  }
  return ctx;
}
