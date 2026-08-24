import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import type { AppError } from "../lib/errorReporter"
import { toAppError } from "../lib/errorReporter"

interface ErrorContextValue {
  current: AppError | null
  queue: AppError[]
  report: (err: unknown, opts?: { title?: string; endpoint?: string; method?: string; code?: string; status?: number; context?: Record<string, unknown>; raw?: unknown; severity?: "critical" | "warning" }) => void
  reportAppError: (e: AppError) => void
  dismiss: () => void
  clearQueue: () => void
}

const ErrorContext = createContext<ErrorContextValue | null>(null)

const DEDUPE_WINDOW_MS = 2_000
const THROTTLE_MS = 800
const STORAGE_KEY = "tl_error_log"
const MAX_QUEUE = 8
const MAX_STORED = 20

function persist(e: AppError) {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    const arr: AppError[] = raw ? JSON.parse(raw) : []
    arr.unshift({ ...e, raw: typeof e.raw === "string" ? (e.raw as string).slice(0, 2_000) : e.raw })
    const trimmed = arr.slice(0, MAX_STORED)
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
  } catch {}
}

export function ErrorProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<AppError | null>(null)
  const [queue, setQueue] = useState<AppError[]>([])
  const lastRef = useRef<{ key: string; at: number; id: string } | null>(null)
  const lastOpenAt = useRef<number>(0)
  const currentRef = useRef<AppError | null>(null)
  currentRef.current = current

  const enqueue = useCallback((e: AppError) => {
    persist(e)
    const key = `${e.status ?? ""}:${e.code ?? ""}:${e.message}:${e.endpoint ?? ""}`
    const now = Date.now()

    // Dedupe within window: bump count on current or last
    if (lastRef.current && lastRef.current.key === key && now - lastRef.current.at < DEDUPE_WINDOW_MS) {
      const targetId = lastRef.current.id
      if (currentRef.current && currentRef.current.id === targetId) {
        setCurrent(prev => prev ? { ...prev, count: (prev.count ?? 1) + 1 } : prev)
      } else {
        setQueue(prev => prev.map(x => x.id === targetId ? { ...x, count: (x.count ?? 1) + 1 } : x))
      }
      lastRef.current.at = now
      return
    }
    lastRef.current = { key, at: now, id: e.id }

    // Throttle: if modal open and opened recently, queue
    if (currentRef.current && now - lastOpenAt.current < THROTTLE_MS) {
      setQueue(prev => {
        const next = [...prev, e]
        return next.length > MAX_QUEUE ? next.slice(next.length - MAX_QUEUE) : next
      })
      return
    }

    // If no modal open, open immediately
    if (!currentRef.current) {
      setCurrent(e)
      lastOpenAt.current = now
    } else {
      setQueue(prev => {
        const next = [...prev, e]
        return next.length > MAX_QUEUE ? next.slice(next.length - MAX_QUEUE) : next
      })
    }
  }, [])

  const reportAppError = useCallback((e: AppError) => {
    enqueue(e)
  }, [enqueue])

  const report = useCallback((err: unknown, opts?: { title?: string; endpoint?: string; method?: string; code?: string; status?: number; context?: Record<string, unknown>; raw?: unknown; severity?: "critical" | "warning" }) => {
    // Skip 401 — handled by AuthContext logout flow, not critical
    const status = (opts?.status ?? (err as any)?.status)
    if (status === 401) return
    const appErr = toAppError(err, {
      title: opts?.title,
      endpoint: opts?.endpoint,
      method: opts?.method,
      code: opts?.code,
      status: opts?.status,
      context: opts?.context,
      raw: opts?.raw,
    })
    enqueue(appErr)
  }, [enqueue])

  const dismiss = useCallback(() => {
    setCurrent(null)
    // Dequeue next after animation tick
    setTimeout(() => {
      setQueue(prev => {
        if (prev.length === 0) return prev
        const [next, ...rest] = prev
        setCurrent(next)
        lastOpenAt.current = Date.now()
        return rest
      })
    }, 180)
  }, [])

  const clearQueue = useCallback(() => setQueue([]), [])

  // Listen to global CustomEvent dispatched from api.ts and other non-React contexts
  useEffect(() => {
    const h = (ev: Event) => {
      const detail: any = (ev as CustomEvent).detail
      if (!detail) return
      if (typeof detail === "object" && "id" in detail && "message" in detail && "at" in detail) {
        // Already an AppError (has id/at)
        reportAppError(detail as AppError)
      } else {
        // Raw Error / ApiError fallback — normalize via report
        const anyDetail: any = detail
        report(detail, {
          title: anyDetail?.title,
          endpoint: anyDetail?.endpoint,
          method: anyDetail?.method,
          code: anyDetail?.code,
          status: anyDetail?.status,
          raw: anyDetail?.raw,
          context: anyDetail?.context,
        })
      }
    }
    window.addEventListener("tradencelab:app-error" as any, h)
    return () => window.removeEventListener("tradencelab:app-error" as any, h)
  }, [report, reportAppError])

  // Window globals: js errors + unhandled rejections + offline
  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      // Ignore ResizeObserver loop etc.
      if (typeof e.message === "string" && e.message.includes("ResizeObserver")) return
      const err = e.error || new Error(e.message || "Window error")
      report(err, { title: "Unexpected error", endpoint: window.location.pathname, context: { colno: e.colno, lineno: e.lineno, filename: e.filename } })
    }
    const onRejection = (e: PromiseRejectionEvent) => {
      const reason: any = e.reason
      // Ignore abort/cancel
      if (reason && typeof reason.message === "string" && /aborted|cancelled/i.test(reason.message)) return
      // If it's an ApiError 401, skip (handled)
      if (reason && reason.status === 401) return
      report(reason ?? new Error("Unhandled rejection"), { title: "Unhandled rejection" })
    }
    const onOffline = () => {
      report(new Error("You are offline — check your connection"), { title: "Network offline", status: 0 })
    }
    window.addEventListener("error", onError)
    window.addEventListener("unhandledrejection", onRejection)
    window.addEventListener("offline", onOffline)
    return () => {
      window.removeEventListener("error", onError)
      window.removeEventListener("unhandledrejection", onRejection)
      window.removeEventListener("offline", onOffline)
    }
  }, [report])

  return (
    <ErrorContext.Provider value={{ current, queue, report, reportAppError, dismiss, clearQueue }}>
      {children}
    </ErrorContext.Provider>
  )
}

export function useError(): ErrorContextValue {
  const ctx = useContext(ErrorContext)
  if (!ctx) throw new Error("useError must be used within ErrorProvider")
  return ctx
}

export function useReportError() {
  const { report } = useError()
  return report
}
