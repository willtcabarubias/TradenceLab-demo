// ============================================================
// API client — talks to the TradenceLab backend (real data only)
// Hybrid-smart: typed errors + global 401 → AuthContext clears ghost sessions
// ============================================================

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001"

export class ApiError extends Error {
  status: number
  code?: string
  raw?: unknown
  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

function dispatchUnauthorized() {
  try {
    window.dispatchEvent(new CustomEvent('tradencelab:unauthorized', { detail: { at: Date.now() } }))
  } catch {}
}

function dispatchCriticalError(err: unknown, endpoint?: string, method?: string, raw?: unknown) {
  // Skip 401 — handled by AuthContext logout (not critical)
  const status = (err as any)?.status
  if (status === 401) return
  try {
    // Lazy import to avoid circular dep issues; use dynamic require via window event
    const title = status ? `Request failed (${status})` : "Network error"
    // Build AppError shape without importing reporter at top (keeps api.ts standalone)
    // Use dynamic import if reporter available
    import("./errorReporter").then(({ toAppError, dispatchAppError }) => {
      try {
        const appErr = toAppError(err, { title, endpoint, method, raw, status, code: (err as any)?.code })
        dispatchAppError(appErr)
      } catch {}
    }).catch(() => {
      // Fallback: direct CustomEvent with raw error
      try {
        window.dispatchEvent(new CustomEvent("tradencelab:app-error", { detail: err }))
      } catch {}
    })
  } catch {}
}

export interface ApiNotification {
  id: string
  template_id: string
  severity: string
  title: string
  body: string
  violations: any[]
  trade_event: any
  buttons: any[]
  sent_at: string
  created_at: string
}

export interface ApiPosition {
  id: string
  symbol: string
  side: string
  notional: number
  leverage: number
  margin_used: number
  entry_price: number
  open_timestamp: string
}

export interface ApiTrade {
  id: string
  symbol: string
  side: "LONG" | "SHORT"
  notional: number
  leverage: number
  realized_pnl: number
  entry_price: number
  exit_price: number | null
  open_timestamp: string
  close_timestamp: string | null
  is_open: boolean
  is_close: boolean
  close_reason: string | null
}

export interface ApiDashboard {
  equity: number | null
  dailyRealizedPnl: number
  weeklyRealizedPnl: number
  dailyTradeCount: number
  consecutiveLosses: number
  consecutiveWins: number
  totalMarginUsed: number
  openPositions: ApiPosition[]
  notifications: ApiNotification[]
  recentTrades: ApiTrade[]
  armedGuardrailCount: number
  binanceConnected: boolean
  binanceMode?: 'live' | 'demo' | string | null
  lastMessageAt: number | null
}

export interface ApiGuardrailConfig {
  id: string
  guardrail_id: string
  enabled: boolean
  value: number | string
  value2?: number | string
  escalation_level: number
  approaching_fired_today: boolean
}

export interface ApiMe {
  tier: "free" | "pro"
  isTrial?: boolean
  trialEndsAt?: string | null
  onboarding: {
    completed: boolean
    step: number
  }
  timezone?: string
  currency?: string
  locale?: string
}

export interface ApiPreferences {
  timezone: string
  currency: string
  locale: string
}

export type EquityRange = "1D" | "7D" | "1M" | "All"

export interface ApiEquityPoint {
  t: number
  v: number
}

export interface ApiEquityHistory {
  series: ApiEquityPoint[]
  range: EquityRange
  intervalMs: number
  synthetic: boolean
  generatedAt: number
}

async function request(token: string | undefined, path: string, init: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init.headers as Record<string, string> | undefined),
  }
  // Smart retry: no auto-retry on 401 — surface immediately to AuthContext
  return fetch(`${API_URL}${path}`, { ...init, headers })
}

function toApiError(data: any, status: number): ApiError {
  const msg = data?.error || data?.message || `Request failed (${status})`
  const code = data?.code || data?.error_code
  const e = new ApiError(msg, status, code)
  ;(e as any).raw = data
  return e
}

export async function apiGet<T>(token: string | undefined, path: string, opts?: { silent?: boolean }): Promise<T> {
  let res: Response
  try {
    res = await request(token, path)
  } catch (e: any) {
    const msg = e?.message || "Failed to fetch — backend unreachable or CORS blocked"
    const netErr = new ApiError(msg.includes("Failed to fetch") ? "Failed to fetch — is backend at http://localhost:3001 running? (CORS/network)" : msg, 0)
    if (!opts?.silent) dispatchCriticalError(netErr, path, "GET", e)
    throw netErr
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    if (res.status === 401) dispatchUnauthorized()
    const err = toApiError(data, res.status)
    if (res.status !== 401 && !opts?.silent) dispatchCriticalError(err, path, "GET", data)
    throw err
  }
  return res.json() as Promise<T>
}

export async function apiPost<T>(token: string | undefined, path: string, body?: unknown, opts?: { silent?: boolean }): Promise<T> {
  let res: Response
  try {
    res = await request(token, path, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (e: any) {
    const netErr = new ApiError(e?.message || "Network error — check your connection", 0)
    if (!opts?.silent) dispatchCriticalError(netErr, path, "POST", e)
    throw netErr
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    if (res.status === 401) dispatchUnauthorized()
    const err = toApiError(data, res.status)
    if (res.status !== 401 && !opts?.silent) dispatchCriticalError(err, path, "POST", data)
    throw err
  }
  return res.json() as Promise<T>
}

export async function apiPut<T>(token: string | undefined, path: string, body?: unknown, opts?: { silent?: boolean }): Promise<T> {
  let res: Response
  try {
    res = await request(token, path, {
      method: "PUT",
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (e: any) {
    const netErr = new ApiError(e?.message || "Network error — check your connection", 0)
    if (!opts?.silent) dispatchCriticalError(netErr, path, "PUT", e)
    throw netErr
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    if (res.status === 401) dispatchUnauthorized()
    const err = toApiError(data, res.status)
    if (res.status !== 401 && !opts?.silent) dispatchCriticalError(err, path, "PUT", data)
    throw err
  }
  return res.json() as Promise<T>
}

export function isUnauthorized(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401
}

export async function apiDelete<T>(token: string | undefined, path: string, opts?: { silent?: boolean }): Promise<T> {
  let res: Response
  try {
    res = await request(token, path, { method: "DELETE" })
  } catch (e: any) {
    const netErr = new ApiError(e?.message || "Network error — check your connection", 0)
    if (!opts?.silent) dispatchCriticalError(netErr, path, "DELETE", e)
    throw netErr
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    if (res.status === 401) dispatchUnauthorized()
    const err = toApiError(data, res.status)
    if (res.status !== 401 && !opts?.silent) dispatchCriticalError(err, path, "DELETE", data)
    throw err
  }
  return res.json() as Promise<T>
}


const isDemoToken = (token?: string) => token === "demo-token" || token === undefined || token === null;

export const api = {
  dashboard: async (token?: string, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) {
      const { mockDashboard } = await import("@/mocks/mockData");
      return { dashboard: mockDashboard } as any;
    }
    return apiGet<{ dashboard: ApiDashboard }>(token, "/api/dashboard", opts);
  },
  equityHistory: async (token: string | undefined, range: EquityRange, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) {
      const { mockEquityHistory } = await import("@/mocks/mockData");
      return mockEquityHistory(range) as any;
    }
    return apiGet<ApiEquityHistory>(token, `/api/dashboard/equity?range=${range}`, opts);
  },
  notifications: async (token?: string, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) {
      const { mockDashboard } = await import("@/mocks/mockData");
      return { notifications: mockDashboard.notifications } as any;
    }
    return apiGet<{ notifications: ApiNotification[] }>(token, "/api/notifications", opts);
  },
  guardrails: async (token?: string, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) {
      const { mockGuardrails } = await import("@/mocks/mockData");
      return { guardrails: mockGuardrails } as any;
    }
    return apiGet<{ guardrails: ApiGuardrailConfig[] }>(token, "/api/guardrails", opts);
  },
  updateGuardrail: async (token: string | undefined, guardrailId: string, body: { enabled: boolean; value: number | string; value2?: number | string }) => {
    if (isDemoToken(token)) {
      return { success: true, guardrail: { id: guardrailId, guardrail_id: guardrailId, enabled: body.enabled, value: body.value, value2: body.value2, escalation_level: 0, approaching_fired_today: false } } as any;
    }
    return apiPut<{ success: boolean; guardrail: ApiGuardrailConfig }>(token, `/api/guardrails/${guardrailId}`, body);
  },
  bulkGuardrails: async (token: string | undefined, configs: Array<{ guardrail_id: string; enabled: boolean; value: number | string; value2?: number | string }>, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) return { success: true, updated: configs.length } as any;
    return apiPost<{ success: boolean; updated: number }>(token, "/api/guardrails/bulk", { configs }, opts);
  },
  connectBinance: async (token: string | undefined, body: { apiKey: string; apiSecret: string; name?: string }) => {
    if (isDemoToken(token)) return { success: true, account: { id: "demo", exchange: "binance", name: body.name || "Demo" } } as any;
    return apiPost<{ success: boolean; account: any }>(token, "/api/binance/connect", body);
  },
  transferBinance: async (token: string | undefined, body: { apiKey: string; apiSecret: string; name?: string }) => {
    if (isDemoToken(token)) return { success: true, account: { id: "demo" }, transferred: true } as any;
    return apiPost<{ success: boolean; account: any; transferred?: boolean }>(token, "/api/binance/transfer", body);
  },
  trades: async (token?: string, limit: number | { limit: number } = 300, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) {
      const { mockTrades } = await import("@/mocks/mockData");
      const n = typeof limit === 'number' ? limit : (limit as { limit: number }).limit ?? 300;
      return { trades: mockTrades.slice(0, n) } as any;
    }
    const n = typeof limit === 'number' ? limit : (limit as { limit: number }).limit ?? 300;
    return apiGet<{ trades: ApiTrade[] }>(token, `/api/trades?limit=${n}`, opts);
  },
  importTrades: async (token?: string, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) return { success: true, imported: 0 } as any;
    return apiPost<{ success: boolean; imported: number }>(token, "/api/trades/import", undefined, opts);
  },
  me: async (token?: string, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) {
      return { tier: "pro", isTrial: false, trialEndsAt: null, onboarding: { completed: true, step: 3 }, timezone: "Asia/Manila", currency: "USD", locale: "en-US" } as any;
    }
    return apiGet<ApiMe>(token, "/api/me", opts);
  },
  setOnboarding: async (token: string | undefined, body: { completed: boolean; step?: number }, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) return { onboarding: { completed: body.completed, step: body.step ?? 3 } } as any;
    return apiPut<{ onboarding: { completed: boolean; step: number } }>(token, "/api/me/onboarding", body, opts);
  },
  updatePreferences: async (token: string | undefined, body: { timezone?: string; currency?: string; locale?: string }, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) return { preferences: { timezone: body.timezone || "Asia/Manila", currency: body.currency || "USD", locale: body.locale || "en-US" } } as any;
    return apiPut<{ preferences: ApiPreferences }>(token, "/api/me/preferences", body, opts);
  },
  deleteAccount: async (token: string | undefined) => {
    if (isDemoToken(token)) return { success: true } as any;
    return apiDelete<{ success: boolean }>(token, "/api/me");
  },
  billingStatus: async (token?: string, opts?: { silent?: boolean }) => {
    if (isDemoToken(token)) return { tier: "pro", isTrial: false, trialEndsAt: null } as any;
    return apiGet<{ tier: "free" | "pro"; isTrial?: boolean; trialEndsAt?: string | null }>(token, "/api/billing/status", opts);
  },
  checkout: async (token: string | undefined, plan: "pro") => {
    if (isDemoToken(token)) return { url: null, alreadyPro: true } as any;
    return apiPost<{ url: string | null; alreadyPro: boolean }>(token, "/api/billing/checkout", { plan });
  },
  portal: async (token: string | undefined) => {
    if (isDemoToken(token)) return { url: "" } as any;
    return apiPost<{ url: string }>(token, "/api/billing/portal");
  },
}