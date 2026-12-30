const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const TOKEN_STORAGE_KEY = 'tt_auth_token';

export function getAuthToken() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

async function fetchFromBackend(endpoint, options = {}) {
  const url = `${BACKEND_URL}${endpoint}`;
  const token = getAuthToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store'
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    if (
      response.status === 401 &&
      !endpoint.startsWith('/api/auth/login') &&
      !endpoint.startsWith('/api/auth/signup')
    ) {
      clearAuthToken();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('tt:unauthorized'));
      }
    }
    throw new Error(errorBody.error || `HTTP error ${response.status}: ${response.statusText}`);
  }

  const json = await response.json();
  return json.data;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const api = {
  // Multi-user Auth & Torn API Key Management
  login: (email, password) => fetchFromBackend('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  }),
  signup: (email, password, tornApiKey) => fetchFromBackend('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, ...(tornApiKey ? { tornApiKey } : {}) })
  }),
  getMe: () => fetchFromBackend('/api/auth/me'),
  updateTornKey: (apiKey, clearDemo = false) => fetchFromBackend('/api/auth/torn-key', {
    method: 'PUT',
    body: JSON.stringify({ apiKey, clearDemo })
  }),

  // Settings & Status
  getKeyStatus: () => fetchFromBackend('/api/settings/key-status'),
  getRateLimit: () => fetchFromBackend('/api/settings/rate-limit'),
  updateKey: (apiKey, clearDemo) => fetchFromBackend('/api/auth/torn-key', {
    method: 'PUT',
    body: JSON.stringify({ apiKey, clearDemo })
  }),
  clearDemoData: () => fetchFromBackend('/api/settings/clear-demo', {
    method: 'POST'
  }),

  // Protected Multi-User Financial Telemetry
  getWealthOverview: () => fetchFromBackend('/api/wealth/overview'),
  getWealthHistory: (limit = 30) => fetchFromBackend(`/api/wealth/history?limit=${limit}`),
  getActiveBank: () => fetchFromBackend('/api/bank/active'),
  getBankHistory: (params = {}) => fetchFromBackend(`/api/bank/history${buildQuery({ page: 1, limit: 10, ...params })}`),
  getMuggings: (params = {}) => {
    const query = typeof params === 'number' ? { page: 1, limit: params } : { page: 1, limit: 10, ...params };
    return fetchFromBackend(`/api/muggings${buildQuery(query)}`);
  },
  getLedger: (params = {}) => fetchFromBackend(`/api/ledger${buildQuery({ page: 1, limit: 10, ...params })}`),
  getVault: (params = {}) => fetchFromBackend(`/api/vault${buildQuery({ page: 1, limit: 10, ...params })}`),
  getCayman: (params = {}) => fetchFromBackend(`/api/cayman${buildQuery({ page: 1, limit: 10, ...params })}`),
  getDashboardAnalytics: () => fetchFromBackend('/api/analytics/dashboard'),
  getSalesLedger: (params = {}) => fetchFromBackend(`/api/analytics/sales-ledger${buildQuery({ playersPage: 1, playersLimit: 10, itemsPage: 1, itemsLimit: 10, ...params })}`),
  getSalesLedgerPlayerTrades: (playerKey, params = {}) =>
    fetchFromBackend(`/api/analytics/sales-ledger/players/${encodeURIComponent(playerKey)}/trades${buildQuery({ page: 1, limit: 10, ...params })}`),
  getExpenses: (params = {}) => fetchFromBackend(`/api/expenses${buildQuery({ page: 1, limit: 10, ...params })}`),
  getBudget: () => fetchFromBackend('/api/budget'),
  updateBudgetSettings: (settings) => fetchFromBackend('/api/budget/settings', {
    method: 'PUT',
    body: JSON.stringify(settings)
  }),
  addBudgetItem: (item) => fetchFromBackend('/api/budget/items', {
    method: 'POST',
    body: JSON.stringify(item)
  }),
  updateBudgetItem: (id, item) => fetchFromBackend(`/api/budget/items/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(item)
  }),
  deleteBudgetItem: (id) => fetchFromBackend(`/api/budget/items/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  }),
  refreshBudgetBankRates: () => fetchFromBackend('/api/budget/refresh-rates', {
    method: 'POST'
  }),
  getInventory: () => fetchFromBackend('/api/inventory'),
  refreshInventory: () => fetchFromBackend('/api/inventory/refresh', {
    method: 'POST'
  }),
  updateInventoryLock: (itemId, lockedQty) => fetchFromBackend(`/api/inventory/locks/${encodeURIComponent(itemId)}`, {
    method: 'PUT',
    body: JSON.stringify({ locked_qty: lockedQty })
  }),
  updateInventorySettings: (settings) => fetchFromBackend('/api/inventory/settings', {
    method: 'PUT',
    body: JSON.stringify(settings)
  }),
  getItemPriceHistory: (itemId, days = 30) =>
    fetchFromBackend(`/api/inventory/catalog/${encodeURIComponent(itemId)}/history${buildQuery({ days })}`),
  getProperties: (params = {}) => fetchFromBackend(`/api/properties${buildQuery({ page: 1, limit: 10, ...params })}`),
  getTransfers: (params = {}) => fetchFromBackend(`/api/transfers${buildQuery({ page: 1, limit: 10, ...params })}`),
  updateTransferComment: (logId, comment) => fetchFromBackend(`/api/transfers/${encodeURIComponent(logId)}/comment`, {
    method: 'PUT',
    body: JSON.stringify({ comment })
  }),
  getWarOverview: (warIdOrParams = null) => {
    const query = warIdOrParams && typeof warIdOrParams === 'object'
      ? { page: 1, limit: 10, warsPage: 1, warsLimit: 10, ...warIdOrParams }
      : { page: 1, limit: 10, warsPage: 1, warsLimit: 10, ...(warIdOrParams ? { warId: warIdOrParams } : {}) };
    return fetchFromBackend(`/api/war${buildQuery(query)}`);
  },
  getAddiction: (params = {}) => fetchFromBackend(`/api/addiction${buildQuery({ page: 1, limit: 10, ...params })}`),
  updateAddictionSettings: (settings) => fetchFromBackend('/api/addiction/settings', {
    method: 'PATCH',
    body: JSON.stringify(settings)
  }),
  updateAddictionMitigation: (custom_mitigation_pct) => fetchFromBackend('/api/addiction/settings', {
    method: 'PATCH',
    body: JSON.stringify({ custom_mitigation_pct })
  }),
  setVaultBalance: (balance) => fetchFromBackend('/api/vault/balance', {
    method: 'POST',
    body: JSON.stringify({ balance })
  }),
  getLogs: (params = {}) => {
    const query = typeof params === 'number' ? { page: 1, limit: params } : { page: 1, limit: 10, ...params };
    return fetchFromBackend(`/api/logs${buildQuery(query)}`);
  },
  triggerSync: () => fetchFromBackend('/api/sync', { method: 'POST' }),
  checkHealth: async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/health`);
      return res.ok;
    } catch {
      return false;
    }
  }
};
