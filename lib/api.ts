const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';
const APP_SECRET = process.env.NEXT_PUBLIC_APP_SECRET || 'torntreasury_secret_key_2025';

async function fetchFromBackend<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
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

export interface RateLimitInfo {
  used: number;
  limit: number;
  remaining: number;
  reset_in_seconds: number;
}

export interface KeyStatus {
  is_configured: boolean;
  mode: 'live' | 'demo';
  masked_key: string | null;
  rate_limit?: RateLimitInfo;
}

export interface WealthOverview {
  latest: {
    id: number;
    timestamp: number;
    recorded_at: string;
    pocket_money: number;
    city_bank: number;
    cayman_bank: number;
    faction_vault: number;
    points_value: number;
    casino_chips: number;
    stock_value: number;
    items_value: number;
    total_net_worth: number;
  };
  breakdown: Array<{
    name: string;
    amount: number;
    color: string;
    percent: string;
  }>;
  recorded_at: string;
  timestamp: number;
}

export interface BankInvestment {
  id: number;
  started_timestamp: number;
  maturity_timestamp: number;
  duration_days: number;
  principal: number;
  interest_rate: number;
  expected_profit: number;
  status: string;
  accrued_profit: number;
  total_at_maturity: number;
  current_estimated_total: number;
  progress_percent: number;
  remaining_seconds: number;
  remaining_formatted: string;
  is_matured: boolean;
}

export interface MuggingItem {
  id: number;
  log_id: string;
  timestamp: number;
  is_incoming: boolean;
  target_id: number;
  target_name: string;
  amount: number;
  is_stealth: boolean;
  created_at: string;
}

export interface MuggingsData {
  summary: {
    total_lost: number;
    total_won: number;
    net_pl: number;
    count_incoming: number;
    count_outgoing: number;
    total_count: number;
  };
  casualties: MuggingItem[];
}

export interface InventoryItem {
  id: number;
  item_id: number;
  item_name: string;
  country: string;
  qty_bought: number;
  total_buy_cost: number;
  avg_buy_cost: number;
  qty_sold: number;
  total_revenue: number;
  avg_sell_price: number;
  fees_paid: number;
  cogs: number;
  realized_profit: number;
  roi_percent: number;
  in_stock_qty: number;
  in_stock_valuation: number;
}

export interface LedgerData {
  summary: {
    total_revenue: number;
    total_cogs: number;
    total_realized_profit: number;
    total_in_stock_valuation: number;
    total_fees_paid: number;
    overall_roi: number;
    item_count: number;
  };
  items: InventoryItem[];
}

export interface VaultLog {
  id: number;
  log_id: string;
  timestamp: number;
  action_type: 'deposit' | 'withdrawal';
  amount: number;
  balance_after: number | null;
  created_at: string;
}

export interface VaultData {
  summary: {
    current_balance: number;
    total_deposited: number;
    total_withdrawn: number;
    net_vault_flow: number;
  };
  transactions: VaultLog[];
}

export interface ActivityLog {
  id: number;
  log_id: string;
  timestamp: number;
  log_code: number;
  category: string;
  title: string;
  data_payload: Record<string, unknown>;
  created_at: string;
}

export const api = {
  getKeyStatus: () => fetchFromBackend<KeyStatus>('/api/settings/key-status'),
  getRateLimit: () => fetchFromBackend<RateLimitInfo>('/api/settings/rate-limit'),
  updateKey: (apiKey: string, clearDemo: boolean) => fetchFromBackend<{ message: string; rate_limit?: RateLimitInfo }>('/api/settings/key', {
    method: 'POST',
    body: JSON.stringify({ apiKey, clearDemo })
  }),
  clearDemoData: () => fetchFromBackend<{ message: string; rate_limit?: RateLimitInfo }>('/api/settings/clear-demo', {
    method: 'POST'
  }),
  getWealthOverview: () => fetchFromBackend<WealthOverview>('/api/wealth/overview'),
  getActiveBank: () => fetchFromBackend<BankInvestment | null>('/api/bank/active'),
  getMuggings: (limit = 50) => fetchFromBackend<MuggingsData>(`/api/muggings?limit=${limit}`),
  getLedger: () => fetchFromBackend<LedgerData>('/api/ledger'),
  getVault: () => fetchFromBackend<VaultData>('/api/vault'),
  setVaultBalance: (balance: number) => fetchFromBackend<{ message: string; summary: VaultData['summary'] }>('/api/vault/balance', {
    method: 'POST',
    body: JSON.stringify({ balance })
  }),
  getLogs: (limit = 30) => fetchFromBackend<ActivityLog[]>(`/api/logs?limit=${limit}`),
  triggerSync: () => fetchFromBackend<{ status: string; mode: string; message?: string; synced_at: number; rate_limit?: RateLimitInfo }>('/api/sync', { method: 'POST' }),
  checkHealth: async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/health`);
      return res.ok;
    } catch {
      return false;
    }
  }
};
