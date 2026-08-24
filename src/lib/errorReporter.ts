// ============================================================
// Error Reporter — sanitization + formatting for global modal
// Detailed bug payload for founder tracing, secrets redacted
// ============================================================
import { ApiError } from "./api"

export type ErrorSeverity = "critical" | "warning"

export interface AppError {
  id: string
  at: string // ISO timestamp
  title: string
  message: string
  code?: string
  status?: number
  endpoint?: string // e.g. "PUT /api/guardrails/daily_loss_limit"
  method?: string
  route?: string // frontend route at time of error
  stack?: string
  context?: Record<string, unknown>
  raw?: unknown // server JSON (capped)
  cause?: unknown
  count?: number // deduped repetitions
}

const SECRET_RE = /(api[_-]?secret|private[_-]?pem|private[_-]?key|authorization|supabase[_-]?service|lemon[_-]?squeezy|encryption[_-]?key|password|token)/i
const MAX_RAW_LEN = 20_000
const MAX_STACK_LEN = 8_000
const MAX_MSG_LEN = 4_000

function sanitizeValue(key: string, value: unknown): unknown {
  if (SECRET_RE.test(key)) return "[redacted]"
  if (typeof value === "string" && value.length > 2_000) return value.slice(0, 2_000) + " …[truncated]"
  return value
}

export function sanitizeContext(input: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!input) return undefined
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(input)) {
    if (SECRET_RE.test(k)) out[k] = "[redacted]"
    else if (v && typeof v === "object" && !Array.isArray(v)) out[k] = sanitizeContext(v as Record<string, unknown>)
    else out[k] = sanitizeValue(k, v)
  }
  return out
}

function cap(str: string | undefined, max: number): string | undefined {
  if (!str) return str
  return str.length > max ? str.slice(0, max) + " …[truncated]" : str
}

function genId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return (crypto as any).randomUUID()
  } catch {}
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

function currentRoute(): string | undefined {
  try { return window.location.pathname + window.location.search } catch { return undefined }
}

export interface ToAppErrorOpts {
  title?: string
  endpoint?: string
  method?: string
  code?: string
  status?: number
  severity?: ErrorSeverity
  context?: Record<string, unknown>
  raw?: unknown
}

export function toAppError(err: unknown, opts: ToAppErrorOpts = {}): AppError {
  const at = new Date().toISOString()
  const id = genId()
  const route = currentRoute()

  // ApiError path
  if (err instanceof ApiError) {
    const rawStr = (() => {
      try { return JSON.stringify((err as any).raw ?? { error: err.message, code: err.code }, null, 2) } catch { return String(err.message) }
    })()
    return {
      id, at, route,
      title: opts.title || `Request failed (${err.status})`,
      message: cap(err.message, MAX_MSG_LEN) || `Request failed (${err.status})`,
      code: opts.code ?? err.code,
      status: opts.status ?? err.status,
      endpoint: opts.endpoint,
      method: opts.method,
      stack: cap(err.stack, MAX_STACK_LEN),
      context: sanitizeContext(opts.context),
      raw: rawStr.length > MAX_RAW_LEN ? rawStr.slice(0, MAX_RAW_LEN) + " …[truncated]" : (()=>{ try{ return JSON.parse(rawStr)}catch{ return rawStr }})(),
      cause: undefined,
    }
  }

  // Error with status/code shape (fetch/network)
  if (err instanceof Error) {
    const anyErr = err as any
    const status: number | undefined = opts.status ?? (typeof anyErr.status === "number" ? anyErr.status : undefined)
    return {
      id, at, route,
      title: opts.title || anyErr.title || (status ? `Error ${status}` : "Unexpected error"),
      message: cap(anyErr.message || String(err), MAX_MSG_LEN) || "Unknown error",
      code: opts.code ?? anyErr.code,
      status,
      endpoint: opts.endpoint ?? anyErr.endpoint,
      method: opts.method ?? anyErr.method,
      stack: cap(anyErr.stack, MAX_STACK_LEN),
      context: sanitizeContext(opts.context ?? anyErr.context),
      raw: opts.raw !== undefined ? cap(typeof opts.raw === "string" ? opts.raw : (()=>{ try{ return JSON.stringify(opts.raw,null,2)}catch{ return String(opts.raw)}})(), MAX_RAW_LEN) : undefined,
      cause: anyErr.cause ? cap(String(anyErr.cause), 2_000) : undefined,
    }
  }

  // plain string / unknown
  const str = typeof err === "string" ? err : (()=>{ try{ return JSON.stringify(err)}catch{ return String(err)}})()
  return {
    id, at, route,
    title: opts.title || "Unexpected error",
    message: cap(str, MAX_MSG_LEN) || "Unknown error",
    code: opts.code,
    status: opts.status,
    endpoint: opts.endpoint,
    method: opts.method,
    stack: undefined,
    context: sanitizeContext(opts.context),
    raw: opts.raw ? cap(typeof opts.raw==="string"?opts.raw:JSON.stringify(opts.raw,null,2), MAX_RAW_LEN) : undefined,
  }
}

export function formatCopyText(e: AppError): string {
  const lines: string[] = []
  lines.push(`[TradenceLab Error] ${e.at} · id: ${e.id}`)
  lines.push(`Route: ${e.route ?? "—"}`)
  if (e.title) lines.push(`Title: ${e.title}`)
  if (e.message) lines.push(`Message: ${e.message}`)
  if (e.status !== undefined) {
    const statusHint = e.status === 0 ? " (Network/CORS — is backend on http://localhost:3001 running and CORS allows this origin?)" : ""
    lines.push(`Status: ${e.status}${e.code ? ` (${e.code})` : ""}${statusHint}`)
  } else if (e.code) lines.push(`Code: ${e.code}`)
  if (e.endpoint) lines.push(`Endpoint: ${e.endpoint}`)
  if (e.method) lines.push(`Method: ${e.method}`)
  if (e.count && e.count > 1) lines.push(`Count: x${e.count} (deduped)`)
  if (e.context && Object.keys(e.context).length) {
    try { lines.push(`Context: ${JSON.stringify(e.context, null, 2)}`) }
    catch { lines.push(`Context: ${String(e.context)}`) }
  }
  if (e.raw !== undefined) {
    const rawStr = typeof e.raw === "string" ? e.raw : (()=>{ try{ return JSON.stringify(e.raw,null,2)}catch{ return String(e.raw)}})()
    lines.push(`Raw: ${rawStr}`)
  }
  if (e.stack) lines.push(`Stack:\n${e.stack}`)
  if (e.cause) lines.push(`Cause: ${String(e.cause)}`)
  if (e.status === 0) {
    lines.push(`Hint: Status 0 = browser blocked the request (backend down, wrong VITE_API_URL, or CORS). Check backend logs and that http://localhost:3001/health returns ok.`)
  }
  return lines.join("\n")
}

export async function copyTextRobust(text: string): Promise<boolean> {
  // Primary: navigator.clipboard (requires secure context + user gesture)
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {}
  // Fallback: hidden textarea + execCommand
  try {
    const ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.top = "-9999px"
    ta.style.left = "-9999px"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    // iOS needs setSelectionRange
    try { (ta as any).setSelectionRange(0, ta.value.length) } catch {}
    const ok = document.execCommand("copy")
    ta.remove()
    if (ok) return true
  } catch {}
  return false
}

export function dispatchAppError(detail: AppError | ReturnType<typeof toAppError>) {
  try {
    window.dispatchEvent(new CustomEvent("tradencelab:app-error", { detail }))
  } catch {}
}
