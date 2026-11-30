'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  const [logs, setLogs] = useState([]);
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
    setLogs([]);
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
        logsRes,
        statusRes,
        rateRes
      ] = await Promise.all([
        api.getWealthOverview().catch(e => { console.error('Wealth err:', e); return null; }),
        api.getWealthHistory(15).catch(() => []),
        api.getActiveBank().catch(e => { console.error('Bank err:', e); return null; }),
        api.getMuggings().catch(e => { console.error('Muggings err:', e); return null; }),
        api.getLedger().catch(e => { console.error('Ledger err:', e); return null; }),
        api.getVault().catch(e => { console.error('Vault err:', e); return null; }),
        api.getCayman().catch(() => null),
        api.getDashboardAnalytics().catch(() => null),
        api.getExpenses().catch(e => { console.error('Expenses err:', e); return null; }),
        api.getLogs().catch(e => { console.error('Logs err:', e); return []; }),
        api.getKeyStatus().catch(() => null),
        api.getRateLimit().catch(() => null)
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
      if (logsRes) setLogs(logsRes);
      if (statusRes) {
        setKeyStatus(statusRes);
        if (statusRes.rate_limit) setRateLimit(statusRes.rate_limit);
      }
      if (rateRes) setRateLimit(rateRes);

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
    const interval = setInterval(loadAllData, 30000);
    return () => clearInterval(interval);
  }, [authReady, user, loadAllData]);

  useEffect(() => {
    if (!backendOnline || !user) return;
    const rateInterval = setInterval(async () => {
      try {
        const rate = await api.getRateLimit();
        if (rate) setRateLimit(rate);
      } catch {
        // silent
      }
    }, 10000);
    return () => clearInterval(rateInterval);
  }, [backendOnline, user]);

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
