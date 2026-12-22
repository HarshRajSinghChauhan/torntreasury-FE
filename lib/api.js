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
  getMuggings: (limit = 50) => fetchFromBackend(`/api/muggings?limit=${limit}`),
  getLedger: () => fetchFromBackend('/api/ledger'),
  getVault: () => fetchFromBackend('/api/vault'),
  getCayman: () => fetchFromBackend('/api/cayman'),
  getDashboardAnalytics: () => fetchFromBackend('/api/analytics/dashboard'),
  getSalesLedger: () => fetchFromBackend('/api/analytics/sales-ledger'),
  getExpenses: () => fetchFromBackend('/api/expenses'),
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
  getProperties: () => fetchFromBackend('/api/properties'),
  getTransfers: () => fetchFromBackend('/api/transfers'),
  updateTransferComment: (logId, comment) => fetchFromBackend(`/api/transfers/${encodeURIComponent(logId)}/comment`, {
    method: 'PUT',
    body: JSON.stringify({ comment })
  }),
  getWarOverview: (warId = null) => fetchFromBackend(warId ? `/api/war?warId=${encodeURIComponent(warId)}` : '/api/war'),
  getAddiction: () => fetchFromBackend('/api/addiction'),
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
  getLogs: (limit = 30) => fetchFromBackend(`/api/logs?limit=${limit}`),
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
