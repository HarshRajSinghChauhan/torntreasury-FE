const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';
const APP_SECRET = process.env.NEXT_PUBLIC_APP_SECRET || 'torntreasury_secret_key_2025';

async function fetchFromBackend(endpoint, options = {}) {
  const url = `${BACKEND_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    'x-api-secret': APP_SECRET,
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store'
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || `HTTP error ${response.status}: ${response.statusText}`);
  }

  const json = await response.json();
  return json.data;
}

export const api = {
  getKeyStatus: () => fetchFromBackend('/api/settings/key-status'),
  getRateLimit: () => fetchFromBackend('/api/settings/rate-limit'),
  updateKey: (apiKey, clearDemo) => fetchFromBackend('/api/settings/key', {
    method: 'POST',
    body: JSON.stringify({ apiKey, clearDemo })
  }),
  clearDemoData: () => fetchFromBackend('/api/settings/clear-demo', {
    method: 'POST'
  }),
  getWealthOverview: () => fetchFromBackend('/api/wealth/overview'),
  getWealthHistory: (limit = 30) => fetchFromBackend(`/api/wealth/history?limit=${limit}`),
  getActiveBank: () => fetchFromBackend('/api/bank/active'),
  getMuggings: (limit = 50) => fetchFromBackend(`/api/muggings?limit=${limit}`),
  getLedger: () => fetchFromBackend('/api/ledger'),
  getVault: () => fetchFromBackend('/api/vault'),
  getCayman: () => fetchFromBackend('/api/cayman'),
  getDashboardAnalytics: () => fetchFromBackend('/api/analytics/dashboard'),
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
