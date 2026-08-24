import React from "react"
import { dispatchAppError, toAppError } from "../lib/errorReporter"

interface Props { children: React.ReactNode }
interface State { hasError: boolean; error: unknown }

export class GlobalErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    try {
      const appErr = toAppError(error, {
        title: "Render error — page crashed",
        context: { componentStack: info.componentStack?.slice(0, 2_000) },
      })
      // include componentStack in stack for tracing
      if (info.componentStack) appErr.stack = `${appErr.stack ?? ""}\n\nComponent stack:${info.componentStack.slice(0, 4_000)}`
      dispatchAppError(appErr)
    } catch {}
    // also log for dev
    console.error("[GlobalErrorBoundary]", error, info)
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null })
    // soft reload to recover, but try without full reload first
    try { window.location.reload() } catch {}
  }

  render() {
    if (this.state.hasError) {
      // Minimal fallback — modal will also be shown via dispatch, but render this in case provider is broken
      return (
        <div className="min-h-screen grid place-items-center bg-[#0A0A0A] p-6 text-center">
          <div className="max-w-[520px] rounded-[20px] border border-[#2A1A1A] bg-[#121212] p-8 shadow-2xl">
            <div className="mx-auto h-12 w-12 grid place-items-center rounded-full bg-[#1A1212] border border-[#2A1A1A] text-[#E08A8A]">!</div>
            <h1 className="mt-4 text-[18px] font-semibold tracking-tight text-[#EDEDED]">Page crashed</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#8A8A8A]">{this.state.error instanceof Error ? this.state.error.message : "An unexpected render error occurred. Your work is safe — reload to recover."}</p>
            <p className="mt-2 text-[11px] font-mono text-[#5A5A5A]">A detailed error popup should also appear — use Copy to grab it for debugging. If not, check the console.</p>
            <div className="mt-6 flex gap-2 justify-center">
              <button onClick={this.handleReset} className="rounded-[12px] bg-[#EDEDED] px-5 py-2.5 text-[13px] font-medium text-[#0A0A0A] hover:bg-white transition-colors">Reload</button>
              <button onClick={() => this.setState({ hasError: false, error: null })} className="rounded-[12px] border border-[#1E1E1E] bg-[#141414] px-5 py-2.5 text-[13px] font-medium text-[#9A9A9A] hover:text-[#EDEDED]">Try again</button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
