'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export function useDebouncedValue(value, delayMs = 250) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    if (value === debounced) return undefined;
    const timer = setTimeout(() => {
      setDebounced(value);
    }, value === '' ? 0 : delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs, debounced]);

  return debounced;
}

export function usePaginatedQuery({
  initialData = null,
  fetcher,
  params,
  defaultParams,
  refreshKey = null,
}) {
  const [localData, setLocalData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const hasQueriedRef = useRef(false);
  const requestIdRef = useRef(0);

  const paramsKey = JSON.stringify(params);
  const defaultKey = JSON.stringify(defaultParams);
  const isDefault = paramsKey === defaultKey;

  const runFetch = useCallback(async (queryObj) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetcher(queryObj);
      if (reqId === requestIdRef.current) {
        setLocalData(res);
      }
      return res;
    } catch (err) {
      if (reqId === requestIdRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      }
      return null;
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [fetcher]);

  useEffect(() => {
    if (!isDefault) {
      hasQueriedRef.current = true;
    }
    if (!hasQueriedRef.current) {
      return;
    }
    runFetch(JSON.parse(paramsKey));
  }, [paramsKey, isDefault, refreshKey, runFetch]);

  const refetch = useCallback(() => {
    hasQueriedRef.current = true;
    return runFetch(JSON.parse(paramsKey));
  }, [paramsKey, runFetch]);

  const data = hasQueriedRef.current ? (localData ?? initialData) : initialData;

  return {
    data,
    setData: setLocalData,
    loading,
    error,
    refetch,
  };
}
