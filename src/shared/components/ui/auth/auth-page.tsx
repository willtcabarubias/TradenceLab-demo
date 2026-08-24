import React, { useState } from "react";
import { AlertCircle, ChevronLeft, Mail, X, Loader } from "lucide-react";
import { DottedSurface } from "../dotted-surface";
import { GoogleButton } from "./google-button";
import { XButton } from "./x-button";
import { Web3Button } from "./web3-button";
import { PasskeyButton } from "./passkey-button";
import { Web3Modal } from "./web3-modal";
import { TermsNotice } from "./terms-notice";
import { cn } from "@/lib/utils";
import { dispatchAppError, toAppError } from "@/lib/errorReporter";

interface AuthPageProps {
  logo?: React.ReactNode;
  onGoogle?: () => Promise<void>;
  onX?: () => Promise<void>;
  onEmail?: (email: string, password: string) => Promise<void>;
  onWeb3Ethereum?: () => Promise<void>;
  onWeb3Solana?: () => Promise<void>;
  onPasskey?: () => Promise<void>;
  onBackToHome?: () => void;
  devSlot?: React.ReactNode;
}

export function AuthPage({ logo, onGoogle, onX, onEmail, onWeb3Ethereum, onWeb3Solana, onPasskey, onBackToHome, devSlot }: AuthPageProps) {
  const [googleBusy, setGoogleBusy] = useState(false);
  const [xBusy, setXBusy] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailInput, setEmailInput] = useState("demo@tradencelab.com");
  const [emailPassword, setEmailPassword] = useState("demo123");
  const [web3Open, setWeb3Open] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn: (() => Promise<void>) | undefined, setBusy: (b: boolean) => void, fallback: string) => {
    if (!fn) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err: any) {
      const msg = err?.message || fallback;
      setError(msg);
      // Surface full details in global ErrorModal for debugging (secrets redacted)
      try {
        const appErr = toAppError(err, {
          title: fallback,
          endpoint: "auth.oauth",
          method: "POST",
          raw: (err as any)?.raw ?? err,
          context: { hint: fallback },
        });
        dispatchAppError(appErr);
      } catch {}
      // also log raw to console for dev
      try { console.error("[AuthPage.run]", err) } catch {}
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !emailPassword || !onEmail) return;
    setEmailBusy(true);
    setError("");
    try {
      await onEmail(emailInput.trim(), emailPassword);
      setEmailModalOpen(false);
      setEmailInput("");
      setEmailPassword("");
    } catch (err: any) {
      const msg = err?.message || "Email sign-in failed. Please try again.";
      setError(msg);
      // Keep inline error but ALSO open global ErrorModal with full raw payload
      try {
        // Preserve Supabase's raw error (status/code/details) for tracing "Database error saving new user"
        const raw = (err as any)?.raw ?? (err as any) ?? { message: msg };
        const status = (err as any)?.status;
        const code = (err as any)?.code;
        const appErr = toAppError(err, {
          title: "Email sign-up failed — database error",
          endpoint: "auth.signUp / auth.signInWithPassword",
          method: "POST",
          status,
          code,
          raw,
          context: {
            email: emailInput.trim().toLowerCase(),
            // hint for founder: check Supabase logs for handle_new_user_trial
            hint: "If message is 'Database error saving new user', check Supabase → Logs → Postgres and run migration 015_fix_user_trigger.sql",
          },
        });
        dispatchAppError(appErr);
      } catch {}
      try { console.error("[AuthPage.handleEmailSubmit]", err, (err as any)?.raw) } catch {}
    } finally {
      setEmailBusy(false);
    }
  };

  return (
    <div className="bg-background h-screen supports-[height:100dvh]:h-dvh w-screen flex flex-col relative overflow-hidden">
      <style>{`
        @property --angle-1 { syntax: "<angle>"; inherits: false; initial-value: -75deg; }
        .glass-button-wrap { position: relative; z-index: 2; border-radius: 9999px; }
        .glass-button { -webkit-tap-highlight-color: transparent; backdrop-filter: blur(clamp(1px, 0.125em, 4px)); transition: all var(--anim-time, 400ms) var(--anim-ease, cubic-bezier(0.25, 1, 0.5, 1)); background: linear-gradient(-75deg, oklch(from var(--background) l c h / 5%), oklch(from var(--background) l c h / 20%), oklch(from var(--background) l c h / 5%)); box-shadow: inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%), inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%), 0 0.25em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%), 0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%); } .glass-button:hover { transform: scale(0.975); } .glass-button:disabled { opacity: 0.5; transform: none; }
        .glass-button-text { position: relative; z-index: 1; color: oklch(from var(--foreground) l c h / 90%); transition: all var(--anim-time, 400ms) var(--anim-ease, cubic-bezier(0.25, 1, 0.5, 1)); }
        .glass-button-wrap:has(.glass-button)::after { content: ""; position: absolute; inset: 0; border-radius: 9999px; width: calc(100% + clamp(1px, 0.0625em, 4px)); height: calc(100% + clamp(1px, 0.0625em, 4px)); top: calc(0% - clamp(1px, 0.0625em, 4px) / 2); left: calc(0% - clamp(1px, 0.0625em, 4px) / 2); padding: clamp(1px, 0.0625em, 4px); box-sizing: border-box; background: conic-gradient(from var(--angle-1) at 50% 50%, oklch(from var(--foreground) l c h / 50%) 0%, transparent 5% 40%, oklch(from var(--foreground) l c h / 50%) 50%, transparent 60% 95%, oklch(from var(--foreground) l c h / 50%) 100%), linear-gradient(180deg, oklch(from var(--background) l c h / 50%), oklch(from var(--background) l c h / 50%)); mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; pointer-events: none; }
        .glass-button-wrap:has(.glass-button:hover)::after { --angle-1: -125deg; }
      `}</style>

      <div className="absolute inset-0">
        <DottedSurface />
      </div>

      {onBackToHome && (
        <button onClick={onBackToHome} className="fixed top-8 left-4 z-20 p-2 rounded-full bg-card/60 border border-white/10 backdrop-blur-sm text-foreground/70 hover:text-foreground hover:bg-card/80 transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}

      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col items-center px-4 pt-16 pb-4">
        <div className="w-full max-w-[360px] flex flex-col items-center gap-3">
          <div className="flex items-center justify-center">{logo}</div>

          <div className="w-full flex items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            <span>🎭</span> Demo Mode — mock data, no real DB. Email is prefilled, click Continue.
          </div>
          <div className="text-center">
            <h1 className="font-riosark text-5xl sm:text-6xl tracking-tight text-foreground">Welcome</h1>
            <p className="text-sm font-medium text-muted-foreground mt-15">Choose how you'd like to sign in</p>
          </div>

          <div className="w-full flex flex-col gap-2">
            <GoogleButton busy={googleBusy} onClick={() => run(onGoogle, setGoogleBusy, "Google sign-in failed. Please try again.")} />
            <p className="text-center text-[11px] text-muted-foreground">One tap with your Google account</p>
          </div>

          <div className="w-full">
            <PasskeyButton busy={passkeyBusy} onClick={() => run(onPasskey, setPasskeyBusy, "Passkey sign-in failed. Please try again.")} />
          </div>

          <div className="flex items-center w-full gap-2 py-0.5">
            <hr className="w-full border-border" />
            <span className="text-xs font-semibold text-muted-foreground">OR</span>
            <hr className="w-full border-border" />
          </div>

          <div className="w-full grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <XButton busy={xBusy} onClick={() => run(onX, setXBusy, "X sign-in failed. Please try again.")} />
              <p className="text-center text-[10px] leading-snug text-muted-foreground">Sign in with X</p>
            </div>
            <div className="flex flex-col gap-2">
              <Web3Button busy={false} onClick={() => setWeb3Open(true)} />
              <p className="text-center text-[10px] leading-snug text-muted-foreground">Ethereum & Solana wallets</p>
            </div>
          </div>

          {onEmail && (
            <div className="w-full mt-2">
              <button
                type="button"
                onClick={() => setEmailModalOpen(true)}
                disabled={emailBusy}
                className="cursor-pointer w-full glass-button-wrap rounded-full"
              >
                <span className="glass-button relative z-10 block w-full rounded-full px-5 py-3 text-sm font-medium">
                  <span className="glass-button-text flex items-center justify-center gap-2">
                    {emailBusy ? <Loader className="w-4 h-4 animate-spin" /> : <> <Mail className="w-5 h-5" /> <span className="font-semibold">Continue with Email</span> </>}
                  </span>
                </span>
              </button>
              <p className="text-center text-[10px] leading-snug text-muted-foreground">Sign in with email</p>
            </div>
          )}

          {error && (
            <div className="w-full bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-xs text-destructive leading-relaxed">{error}</p>
              </div>
            </div>
          )}
          {devSlot}
        </div>
      </div>

      <TermsNotice />

      <Web3Modal
        open={web3Open}
        onClose={() => setWeb3Open(false)}
        onEthereum={onWeb3Ethereum}
        onSolana={onWeb3Solana}
      />

      {emailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => { setEmailModalOpen(false); setEmailInput(""); }}>
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Sign in with Email</h2>
              <button onClick={() => { setEmailModalOpen(false); setEmailInput(""); }} className="p-1 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@example.com"
                    className={cn(
                      "w-full pl-10 pr-4 py-3 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground",
                      "focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent",
                      "disabled:opacity-50 disabled:cursor-not-allowed"
                    )}
                    disabled={emailBusy}
                    autoFocus
                  />
                </div>
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">Password</label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  placeholder="Your password"
                  className={cn(
                    "w-full px-4 py-3 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground",
                    "focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                  disabled={emailBusy}
                />
              </div>
              <button
                type="submit"
                disabled={emailBusy || !emailInput.trim() || !emailPassword}
                className={cn(
                  "w-full py-3 rounded-lg text-sm font-medium transition-colors",
                  "bg-primary text-primary-foreground hover:bg-primary/90",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
                )}
              >
                {emailBusy ? <Loader className="w-4 h-4 animate-spin mx-auto" /> : "Sign in"}
              </button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">We'll sign you in, or create an account if this email is new.</p>
          </div>
        </div>
      )}
    </div>
  );
}