// ============================================================
// Format helpers — timezone & currency aware, Intl-based
// ============================================================

export const SUPPORTED_CURRENCIES = ['USD','EUR','GBP','JPY','IDR','USDT','CAD','AUD','CHF','CNY','INR','BRL','SGD','MYR','KWD','HKD','KRW','TRY','ZAR','AED','MXN','PLN','SEK','NOK','DKK','NZD','THB','PHP','VND'] as const
export type SupportedCurrency = typeof SUPPORTED_CURRENCIES[number]

export const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Moscow',
  'Africa/Lagos',
  'Asia/Dubai',
  'Asia/Karachi',
  'Asia/Kolkata',
  'Asia/Bangkok',
  'Asia/Jakarta',
  'Asia/Singapore',
  'Asia/Hong_Kong',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Shanghai',
  'Australia/Sydney',
  'Pacific/Auckland',
]

export function detectUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

export function detectUserLocale(): string {
  try {
    const nav = (typeof navigator !== 'undefined' ? navigator.language : '') || 'en-US'
    // Keep it short — BCP-47 tag, max 20 chars to fit DB column guard
    return String(nav).slice(0, 20) || 'en-US'
  } catch {
    return 'en-US'
  }
}

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export function normalizeCurrency(c: string): string {
  const up = c?.toUpperCase?.() || 'USD'
  // USDT is not ISO 4217 but we treat as USD symbol $ for display
  if (up === 'USDT') return 'USD'
  if (SUPPORTED_CURRENCIES.includes(up as any)) return up
  try {
    Intl.NumberFormat(undefined, { style: 'currency', currency: up } as any)
    return up
  } catch {
    return 'USD'
  }
}

export function getLocalDateInTz(iso: string | number | Date, tz: string): string {
  const d = typeof iso === 'string' || typeof iso === 'number' ? new Date(iso) : iso
  const zone = isValidTimezone(tz) ? tz : 'UTC'
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
    return fmt.format(d)
  } catch {
    return d.toISOString().slice(0, 10)
  }
}

export function formatMoney(n: number, currency: string = 'USD', locale: string = 'en-US'): string {
  const cur = normalizeCurrency(currency)
  const sign = n > 0 ? '+' : n < 0 ? '-' : ''
  const abs = Math.abs(n)
  try {
    // For n === 0, no sign per spec
    if (n === 0) {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: cur, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(0)
    }
    const formatted = new Intl.NumberFormat(locale, { style: 'currency', currency: cur, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(abs)
    return `${sign}${formatted}`
  } catch {
    return `${sign}$${abs.toFixed(2)}`
  }
}

export function formatShort(n: number, currency: string = 'USD', locale: string = 'en-US'): string {
  const cur = normalizeCurrency(currency)
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  try {
    const formatted = new Intl.NumberFormat(locale, { style: 'currency', currency: cur, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(abs)
    return `${sign}${formatted}`
  } catch {
    return `${sign}$${abs.toFixed(0)}`
  }
}

export function formatMoneyRaw(n: number, currency: string = 'USD', locale: string = 'en-US'): string {
  // Like formatMoney but includes sign for positive as +
  return formatMoney(n, currency, locale)
}

export function formatDateTime(iso: string, tz: string = 'UTC', locale: string = 'en-US'): string {
  const d = new Date(iso)
  const zone = isValidTimezone(tz) ? tz : 'UTC'
  try {
    return new Intl.DateTimeFormat(locale, { timeZone: zone, month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d)
  } catch {
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  }
}

export function formatTime(iso: string, tz: string = 'UTC', locale: string = 'en-US'): string {
  const d = new Date(iso)
  const zone = isValidTimezone(tz) ? tz : 'UTC'
  try {
    return new Intl.DateTimeFormat(locale, { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(d)
  } catch {
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }
}

export function formatTick(t: number, range: '1D' | '7D' | '1M' | 'All', tz: string = 'UTC', locale: string = 'en-US'): string {
  const d = new Date(t)
  const zone = isValidTimezone(tz) ? tz : 'UTC'
  try {
    if (range === '1D') return new Intl.DateTimeFormat(locale, { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(d)
    if (range === '7D') return new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: 'short' }).format(d)
    if (range === '1M') return new Intl.DateTimeFormat(locale, { timeZone: zone, month: 'short', day: 'numeric' }).format(d)
    return new Intl.DateTimeFormat(locale, { timeZone: zone, month: 'short', year: '2-digit' }).format(d)
  } catch {
    if (range === '1D') return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    if (range === '7D') return d.toLocaleDateString([], { weekday: 'short' })
    if (range === '1M') return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
    return d.toLocaleDateString([], { month: 'short', year: '2-digit' })
  }
}
