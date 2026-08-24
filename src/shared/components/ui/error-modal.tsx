import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { motion, AnimatePresence } from "framer-motion"
import { X, AlertCircle, Copy, Check, ChevronDown } from "lucide-react"
import type { AppError } from "../../../lib/errorReporter"
import { formatCopyText, copyTextRobust } from "../../../lib/errorReporter"
import { useError } from "../../../context/ErrorContext"

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === undefined || value === null || value === "") return null
  return (
    <div className="flex gap-2 text-[11px] font-mono leading-relaxed">
      <span className="shrink-0 text-[#5A5A5A] min-w-[84px]">{label}</span>
      <span className="text-[#9A9A9A] break-all select-text">{String(value)}</span>
    </div>
  )
}

export function ErrorModal({ error, queueCount, onClose }: { error: AppError | null; queueCount?: number; onClose: () => void }) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle")
  const [showRaw, setShowRaw] = useState(false)
  const [showStack, setShowStack] = useState(true)
  const prevFocus = useRef<HTMLElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!error) return
    prevFocus.current = document.activeElement as HTMLElement | null
    // focus close button for a11y
    const t = setTimeout(() => closeBtnRef.current?.focus(), 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key === "Tab") {
        // simple focus trap: keep within modal
        const modal = document.getElementById("tl-error-modal")
        if (!modal) return
        const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        if (focusables.length === 0) return
        const first = focusables[0], last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); (last as HTMLElement).focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); (first as HTMLElement).focus() }
      }
    }
    document.addEventListener("keydown", onKey)
    // prevent background scroll
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      clearTimeout(t)
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prevOverflow
      try { prevFocus.current?.focus() } catch {}
    }
  }, [error, onClose])

  useEffect(() => { if (error) { setCopied("idle"); setShowRaw(false); setShowStack(!!error.stack) } }, [error?.id])

  if (!error) return null
  const copyText = formatCopyText(error)

  const handleCopy = async () => {
    const ok = await copyTextRobust(copyText)
    if (ok) {
      setCopied("copied")
      setTimeout(() => setCopied("idle"), 1800)
    } else {
      setCopied("failed")
      // fallback: select the pre block so user can Ctrl+C manually
      try {
        const el = document.getElementById("tl-error-copy-source")
        if (el) {
          const range = document.createRange()
          range.selectNodeContents(el)
          const sel = window.getSelection()
          sel?.removeAllRanges()
          sel?.addRange(range)
        }
      } catch {}
      setTimeout(() => setCopied("idle"), 2500)
    }
  }

  const content = (
    <AnimatePresence>
      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-2xl p-4"
          onClick={onClose}
          aria-hidden={false}
        >
          <motion.div
            id="tl-error-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tl-error-title"
            initial={{ y: 14, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 10, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            onClick={e => e.stopPropagation()}
            className="relative w-full max-w-[640px] max-h-[88vh] overflow-hidden rounded-[20px] border border-[#2A1A1A] bg-[#121212] shadow-[0_24px_80px_rgba(0,0,0,0.7)] flex flex-col"
          >
            {/* hairline */}
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#E08A8A]/90 via-[#E08A8A]/30 to-transparent" />

            {/* header */}
            <div className="shrink-0 px-6 pt-6 pb-4 pr-12 border-b border-[#1E1E1E] bg-[#121212]">
              <div className="flex items-center gap-2">
                <span className="h-7 w-7 grid place-items-center rounded-full bg-[#1A1212] border border-[#2A1A1A] text-[#E08A8A]"><AlertCircle size={14} /></span>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#7A7A7A]">Critical error</span>
                {error.code && <span className="ml-1 inline-flex items-center rounded-full border border-[#2A1A1A] bg-[#1A1212] px-2 py-0.5 text-[10px] font-mono text-[#E08A8A]">{error.code}</span>}
                {error.status !== undefined && <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono ${error.status >= 500 ? "bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]" : "bg-[#1A1508] border-[#332A10] text-[#E8C85A]"}`}>{error.status}</span>}
                {error.count && error.count > 1 && <span className="inline-flex items-center rounded-full bg-[#1A1A1A] border border-[#262626] px-2 py-0.5 text-[10px] font-mono text-[#9A9A9A]">×{error.count}</span>}
                {queueCount !== undefined && queueCount > 0 && <span className="ml-auto text-[11px] font-mono text-[#6A6A6A]">+{queueCount} queued</span>}
              </div>
              <h2 id="tl-error-title" className="mt-3 text-[16px] font-semibold tracking-tight text-[#EDEDED] leading-snug select-text">{error.title || "Something went wrong"}</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#B0B0B0] select-text break-words">{error.message}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-mono">
                <span className="inline-flex items-center rounded-full border border-[#1E1E1E] bg-[#0F0F0F] px-2.5 py-1 text-[#6A6A6A]">{new Date(error.at).toLocaleString()}</span>
                {error.endpoint && <span className="inline-flex items-center rounded-full border border-[#1E1E1E] bg-[#0F0F0F] px-2.5 py-1 text-[#8A8A8A]">{error.endpoint}</span>}
                {error.route && <span className="inline-flex items-center rounded-full border border-[#1E1E1E] bg-[#0F0F0F] px-2.5 py-1 text-[#5A5A5A] truncate max-w-[220px]">{error.route}</span>}
              </div>
            </div>

            {/* body — full detail, selectable */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-[#0F0F0F]/40">
              {/* quick meta */}
              <div className="rounded-[12px] border border-[#1E1E1E] bg-[#141414] p-4 space-y-1.5">
                <DetailRow label="Message" value={error.message} />
                <DetailRow label="Code" value={error.code} />
                <DetailRow label="Status" value={error.status} />
                <DetailRow label="Endpoint" value={error.endpoint} />
                <DetailRow label="Route" value={error.route} />
                <DetailRow label="ID" value={error.id} />
              </div>

              {/* context */}
              {error.context && Object.keys(error.context).length > 0 && (
                <div className="rounded-[12px] border border-[#1E1E1E] bg-[#141414] overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-[#1E1E1E] flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Context</span>
                    <span className="text-[10px] font-mono text-[#3A3A3A]">sanitized · secrets redacted</span>
                  </div>
                  <pre id="tl-error-copy-source" className="p-4 text-[11px] font-mono leading-relaxed text-[#9A9A9A] whitespace-pre-wrap break-all max-h-[160px] overflow-y-auto select-text">{(() => { try { return JSON.stringify(error.context, null, 2) } catch { return String(error.context) } })()}</pre>
                </div>
              )}

              {/* raw */}
              {error.raw !== undefined && (
                <div className="rounded-[12px] border border-[#1E1E1E] bg-[#141414] overflow-hidden">
                  <button onClick={() => setShowRaw(v => !v)} className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[#1A1A1A] transition-colors">
                    <span className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Raw server response</span>
                    <span className="flex items-center gap-1 text-[11px] font-mono text-[#5A5A5A]">{showRaw ? "Hide" : "Show"} <ChevronDown size={12} className={`transition-transform ${showRaw ? "rotate-180" : ""}`} /></span>
                  </button>
                  {showRaw && (
                    <pre className="border-t border-[#1E1E1E] p-4 text-[11px] font-mono leading-relaxed text-[#8A8A8A] whitespace-pre-wrap break-all max-h-[180px] overflow-y-auto select-text">{typeof error.raw === "string" ? error.raw : (() => { try { return JSON.stringify(error.raw, null, 2) } catch { return String(error.raw) } })()}</pre>
                  )}
                </div>
              )}

              {/* stack */}
              {error.stack && (
                <div className="rounded-[12px] border border-[#1E1E1E] bg-[#141414] overflow-hidden">
                  <button onClick={() => setShowStack(v => !v)} className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[#1A1A1A] transition-colors">
                    <span className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Stack trace</span>
                    <span className="flex items-center gap-1 text-[11px] font-mono text-[#5A5A5A]">{showStack ? "Hide" : "Show"} <ChevronDown size={12} className={`transition-transform ${showStack ? "rotate-180" : ""}`} /></span>
                  </button>
                  {showStack && (
                    <pre className="border-t border-[#1E1E1E] p-4 text-[10px] font-mono leading-relaxed text-[#6A6A6A] whitespace-pre-wrap break-all max-h-[200px] overflow-y-auto select-text">{error.stack}</pre>
                  )}
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-[#5A5A5A]">Copy includes ID, time, route, and sanitized context — share it to trace the bug. Secrets are redacted before copy.</p>
            </div>

            {/* footer */}
            <div className="shrink-0 border-t border-[#1E1E1E] bg-[#0F0F0F]/80 backdrop-blur-xl p-4 flex gap-2">
              <button onClick={onClose} className="flex-1 rounded-[12px] border border-[#1E1E1E] bg-[#141414] py-3 text-[13px] font-medium text-[#9A9A9A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E08A8A]/30">Dismiss</button>
              <button
                onClick={handleCopy}
                className={`flex-1 rounded-[12px] py-3 text-[13px] font-medium transition-colors flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EDEDED]/30 ${copied === "copied" ? "bg-[#122A12] border border-[#1E3A1E] text-[#A8D8A0]" : copied === "failed" ? "bg-[#1A1212] border border-[#2A1A1A] text-[#E08A8A]" : "bg-[#EDEDED] text-[#0A0A0A] hover:bg-white"}`}
              >
                {copied === "copied" ? <><Check size={14} /> Copied</> : copied === "failed" ? <><AlertCircle size={14} /> Copy failed — select manually</> : <><Copy size={14} /> Copy error</>}
              </button>
            </div>

            <button ref={closeBtnRef} onClick={onClose} aria-label="Close" className="absolute top-4 right-4 h-7 w-7 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#262626] text-[#5A5A5A] hover:text-[#EDEDED] hover:border-[#2E2E2E] transition-colors">
              <X size={13} />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )

  if (typeof document === "undefined") return null
  return createPortal(content, document.body)
}

export function GlobalErrorModal() {
  const { current, queue, dismiss } = useError()
  return <ErrorModal error={current} queueCount={queue.length} onClose={dismiss} />
}
