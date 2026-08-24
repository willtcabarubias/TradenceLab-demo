import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { Check, X } from "lucide-react"
import { SegmentedProgress } from "./progress-bar"

export interface ToastAction { label: string; onClick: () => void; primary?: boolean }

export interface ToastItem {
  id: string
  title: string
  detail?: ReactNode
  progress?: number
  segments?: number
  accent?: "amber" | "green" | "red" | "neutral"
  icon?: ReactNode
  actions?: ToastAction[]
  persistent?: boolean
  autoCloseMs?: number
  onClose?: () => void
}

interface ToastContextValue {
  toasts: ToastItem[]
  push: (t: ToastItem) => void
  update: (id: string, patch: Partial<ToastItem>) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const ACCENTS: Record<NonNullable<ToastItem["accent"]>, { badge: string; bar: string; hairline: string }> = {
  amber: { badge: "bg-[#1A1508] border-[#332A10] text-[#ffb000]", bar: "bg-[#ffb000]", hairline: "from-[#ffb000]/80 via-[#ffb000]/35 to-transparent" },
  green: { badge: "bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]", bar: "bg-[#A8D8A0]", hairline: "from-[#A8D8A0]/80 via-[#A8D8A0]/35 to-transparent" },
  red: { badge: "bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]", bar: "bg-[#E08A8A]", hairline: "from-[#E08A8A]/80 via-[#E08A8A]/35 to-transparent" },
  neutral: { badge: "bg-[#151515] border-[#1E1E1E] text-[#9A9A9A]", bar: "bg-[#EDEDED]", hairline: "from-[#3A3A3A] via-[#262626] to-transparent" },
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const a = ACCENTS[toast.accent || "neutral"]
  return (
    <div className="pointer-events-auto relative overflow-hidden rounded-2xl border border-[#1E1E1E] bg-[#141414]/95 backdrop-blur-xl p-4 pr-10 shadow-[0_16px_48px_rgba(0,0,0,0.55)] animate-toast-in">
      <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${a.hairline}`} />
      <div className="flex items-start gap-3">
        <div className={`h-9 w-9 shrink-0 grid place-items-center rounded-[10px] border ${a.badge}`}>
          {toast.icon ?? <Check size={16} strokeWidth={2.25} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] font-medium tracking-tight text-[#EDEDED] leading-snug">{toast.title}</div>
          {toast.detail && <div className="mt-1 text-[12px] leading-relaxed text-[#8A8A8A]">{toast.detail}</div>}
          {typeof toast.progress === "number" && (
            <div className="mt-3">
              <SegmentedProgress value={toast.progress} segments={toast.segments || 12} showPercentage={false} showDemo={false} filledClassName={a.bar} className="gap-1.5" />
            </div>
          )}
          {toast.actions && toast.actions.length > 0 && (
            <div className="mt-3.5 flex gap-2">
              {toast.actions.map((act, i) =>
                act.primary ? (
                  <button
                    key={i}
                    onClick={() => { act.onClick(); onDismiss(toast.id) }}
                    className="flex-1 rounded-[10px] bg-[#EDEDED] py-2.5 text-[12.5px] font-medium text-[#0A0A0A] transition-colors hover:bg-white"
                  >
                    {act.label}
                  </button>
                ) : (
                  <button
                    key={i}
                    onClick={() => { act.onClick(); onDismiss(toast.id) }}
                    className="rounded-[10px] border border-[#1E1E1E] bg-[#0F0F0F] px-3.5 py-2.5 text-[12.5px] font-medium text-[#9A9A9A] transition-colors hover:text-[#EDEDED]"
                  >
                    {act.label}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss"
        className="absolute top-3 right-3 h-6 w-6 grid place-items-center rounded-full text-[#5A5A5A] transition-colors hover:bg-[#1E1E1E] hover:text-[#EDEDED]"
      >
        <X size={13} />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toastsRef = useRef<ToastItem[]>([])
  const timersRef = useRef<Record<string, number>>({})
  toastsRef.current = toasts

  const clearTimer = (id: string) => {
    const tm = timersRef.current[id]
    if (tm) { clearTimeout(tm); delete timersRef.current[id] }
  }

  const push = useCallback((t: ToastItem) => {
    clearTimer(t.id)
    setToasts(prev => (prev.some(x => x.id === t.id) ? prev.map(x => (x.id === t.id ? t : x)) : [...prev, t]))
  }, [])

  const update = useCallback((id: string, patch: Partial<ToastItem>) => {
    setToasts(prev => (prev.some(t => t.id === id) ? prev.map(t => (t.id === id ? { ...t, ...patch } : t)) : prev))
  }, [])

  const dismiss = useCallback((id: string) => {
    const item = toastsRef.current.find(t => t.id === id)
    if (item) item.onClose?.()
    setToasts(prev => prev.filter(t => t.id !== id))
    clearTimer(id)
  }, [])

  useEffect(() => {
    toasts.forEach(t => {
      if (t.persistent || timersRef.current[t.id]) return
      timersRef.current[t.id] = window.setTimeout(() => dismiss(t.id), t.autoCloseMs ?? 5000)
    })
    return () => { Object.values(timersRef.current).forEach(clearTimeout); timersRef.current = {} }
  }, [toasts, dismiss])

  const value: ToastContextValue = { toasts, push, update, dismiss }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed top-4 right-4 left-4 z-[100] flex flex-col gap-3 sm:left-auto sm:right-5 sm:w-[360px]">
        {toasts.map(t => <ToastCard key={t.id} toast={t} onDismiss={dismiss} />)}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error("useToast must be used within a ToastProvider")
  return ctx
}