import { useState, useEffect, useRef, useMemo, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  ChevronRight,
  ChevronLeft,
  Search,
  Bell,
  Download,
  Shield,
  Calendar as CalIcon,
  History as HistIcon,
  Settings as SettingsIcon,
  LayoutDashboard,
  Check,
  X,
  Info,
  TrendingUp,
  TrendingDown,
  LogOut,
  AlertCircle,
  User,
  Menu,
  CreditCard,
  FileText,
  Timer,
  Flame,
  Send,
  KeyRound,
  Infinity as InfinityIcon,
  Copy,
  Eye,
  EyeOff } from "lucide-react"
import { useAuth } from "./context/AuthContext"
import { Logo, LogoIcon } from "./shared/components/Logo"
import { SegmentedProgress } from "./shared/components/ui/progress-bar"
import { LoaderMorphing } from "./shared/components/ui/loaders-morphing"
import { useToast } from "./shared/components/ui/toast"
import { GUARDRAILS, getGuardrailById, type GuardrailDef } from "./data/guardrailLibrary"
import { GUARDS, type GuardDef } from "./data/guardDefs"
import {
  getLocalDateInTz,
  formatMoney,
  formatShort,
  formatDateTime,
  formatTime as formatTimeTz,
  formatTick as formatTickTz,
  detectUserTimezone,
  COMMON_TIMEZONES,
  SUPPORTED_CURRENCIES } from "./lib/format"
import { api, isUnauthorized, type ApiDashboard, type ApiTrade, type ApiNotification, type ApiGuardrailConfig, type ApiEquityHistory, type ApiEquityPoint, type EquityRange } from "./lib/api"
import { supabase } from "./services/supabase"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001"
const COOLDOWN_TOTAL_DEFAULT = 16 * 60
const STEP_LABELS = ["Habits", "Binance", "Telegram"]
const STEP_ICONS = [Flame, TrendingUp, Send]
void STEP_ICONS
const STEP_HINTS = [
  "Pick your most dangerous habit",
  "Read-only API key, revocable anytime",
  "Instant alerts when you break a rule",
]
const STEP_TITLES = [
  "What's your most dangerous habit?",
  "Connect Binance Futures",
  "Connect Telegram",
]
const STEP_SUBTITLES = [
  "Pick the one that costs you the most.",
  "Read-only. Monitoring starts the moment your key is validated.",
  "Get instant alerts in Telegram when you break a rule.",
]
void STEP_HINTS;

void Download
// --- Sidebar — single source nav (hybrid, expanded by default on desktop) ---
const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "guardrails", label: "Guardrails", icon: Shield },
  { id: "calendar", label: "Calendar", icon: CalIcon },
  { id: "analytics", label: "Analytics", icon: HistIcon },
  { id: "settings", label: "Settings", icon: SettingsIcon },
] as const

function friendlyBinanceError(raw: string): string {
  const m = (raw || "").toLowerCase()
  if (m.includes("already registered")) return raw
  if (m.includes("invalid api-key") || m.includes("api key invalid") || m.includes("invalid api key") || (m.includes("api key") && m.includes("permission"))) {
    return "This API key looks invalid or lacks Futures permission. In Binance, create a new key with 'Enable Futures' and read-only access, then paste it again."
  }
  if (m.includes("secret")) return "The API secret doesn't match the key. Double-check both values and paste them again."
  if (m.includes("network") || m.includes("econnrefused") || m.includes("fetch failed") || m.includes("failed to fetch")) return "Couldn't reach the validation service. Check your internet connection and try again."
  return raw || "Validation failed. Check your API key and secret and try again."
}

function toBase64Pem(label: string, bytes: Uint8Array): string {
  let b64 = ""
  for (let i = 0; i < bytes.length; i += 0x8000) {
    b64 += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  const encoded = btoa(b64).replace(/(.{64})/g, "$1\n").trim()
  return `-----BEGIN ${label}-----\n${encoded}\n-----END ${label}-----`
}

async function generateEd25519Pair(): Promise<{ publicPem: string; privatePem: string }> {
  const kp = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"])
  const pub = new Uint8Array(await crypto.subtle.exportKey("spki", kp.publicKey))
  const priv = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kp.privateKey))
  return {
    publicPem: toBase64Pem("PUBLIC KEY", pub),
    privatePem: toBase64Pem("PRIVATE KEY", priv) }
}

type Tier = "free" | "pro"
type TimeRange = "1D" | "7D" | "1M" | "All"

// Billing disabled by default — set VITE_BILLING_ENABLED=true to re-enable paywall
const BILLING_ENABLED = import.meta.env.VITE_BILLING_ENABLED === "true"

interface GuardrailConfig { id: string; armed: boolean; value: number | string; value2?: number | string; triggered: boolean; triggeredCount: number }

const HABITS = [
  { id:"a", label:"I chase losses after a red day", desc:"Revenge trading" },
  { id:"b", label:"I overtrade and stack positions", desc:"High frequency" },
  { id:"c", label:"I use too much leverage", desc:"Leverage creep" },
  { id:"d", label:"I give back my winnings", desc:"Profit giveback" },
]

// Module-level user preferences — hydrated from /api/me, read by formatters on every render
const userPrefs = { timezone: "UTC", currency: "USD", locale: "en-US" }
function setUserPrefs(p: Partial<typeof userPrefs>) {
  if (p.timezone) userPrefs.timezone = p.timezone
  if (p.currency) userPrefs.currency = p.currency
  if (p.locale) userPrefs.locale = p.locale
  try { localStorage.setItem("tl_prefs", JSON.stringify(userPrefs)) } catch {}
}
function loadUserPrefsFromCache() {
  try {
    const raw = localStorage.getItem("tl_prefs")
    if (raw) { const p = JSON.parse(raw); Object.assign(userPrefs, p) }
  } catch {}
}
loadUserPrefsFromCache()
// Default timezone to browser's until server value arrives
if (userPrefs.timezone === "UTC") setUserPrefs({ timezone: detectUserTimezone() })

const fmtMoney=(n:number)=>formatMoney(n, userPrefs.currency, userPrefs.locale)
const fmtShort=(n:number)=>formatShort(n, userPrefs.currency, userPrefs.locale)
const fmtDateTime=(iso:string)=>formatDateTime(iso, userPrefs.timezone, userPrefs.locale)
const fmtTime=(iso:string)=>formatTimeTz(iso, userPrefs.timezone, userPrefs.locale)
const currencySymbol=(currency?:string)=>{
  const cur=(currency||userPrefs.currency).toUpperCase()==="USDT"?"USD":(currency||userPrefs.currency)
  try{
    const parts=new Intl.NumberFormat(userPrefs.locale,{style:"currency",currency:cur}).formatToParts(1)
    return parts.find(p=>p.type==="currency")?.value||"$"
  }catch{ return "$" }
}

function GuardrailValueInput({g,cfg,onChange}:{g:GuardrailDef; cfg:GuardrailConfig; onChange:(id:string, value:number|string, value2?:number|string)=>void}){
  const nv=typeof cfg.value==="number"?cfg.value:Number(cfg.value)||0
  return <input type="number" value={nv} onChange={e=>onChange(g.id, Number(e.target.value)||0)} className="w-[84px] rounded-[8px] border border-[#222] bg-[#0F0F0F] px-2.5 py-1.5 text-[13px] font-mono text-[#EDEDED] outline-none" />
}

function Skeleton({className=""}:{className?:string}){
  return <div className={`relative overflow-hidden bg-[#1C1C1C] ${className}`}><div className="absolute inset-0 -translate-x-full animate-[shimmer_1.8s_infinite] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" /></div>
}
function smoothPath(points:{x:number,y:number}[]){
  if(points.length<2) return ""
  let d=`M ${points[0].x} ${points[0].y}`
  for(let i=0;i<points.length-1;i++){
    const p0=points[i-1]||points[0], p1=points[i], p2=points[i+1], p3=points[i+2]||p2
    const cp1x=p1.x + (p2.x-p0.x)/6, cp1y=p1.y + (p2.y-p0.y)/6
    const cp2x=p2.x - (p3.x-p1.x)/6, cp2y=p2.y - (p3.y-p1.y)/6
    d+=` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`
  }
  return d
}

const EQUITY_RANGE_CONFIG: Record<TimeRange, { windowMs:number; bucketMs:number; intervalLabel:string }> = {
  "1D": { windowMs: 86_400_000, bucketMs: 3_600_000, intervalLabel: "1 hour" },
  "7D": { windowMs: 604_800_000, bucketMs: 86_400_000, intervalLabel: "1 day" },
  "1M": { windowMs: 2_592_000_000, bucketMs: 86_400_000, intervalLabel: "1 day" },
  "All": { windowMs: 31_536_000_000, bucketMs: 2_592_000_000, intervalLabel: "1 month" } }

function formatTick(t: number, range: TimeRange): string {
  return formatTickTz(t, range, userPrefs.timezone, userPrefs.locale)
}

function EquityChart({ data, range, onRangeChange, synthetic, loading, breachMap }:{ data:ApiEquityPoint[], range:TimeRange, onRangeChange:(r:TimeRange)=>void, synthetic?:boolean, loading?:boolean, breachMap?: Record<string,number> }){
  const svgRef=useRef<SVGSVGElement>(null)
  const [hoverIdx,setHoverIdx]=useState<number|null>(null)
  const [hoverPos,setHoverPos]=useState<{x:number,y:number}|null>(null)
  const W=860, H=320
  const pad={l:12,r:56,t:16,b:30}
  const n=data.length
  const hasData = n > 1
  const vals = data.map(d=>d.v)
  const rawMin = hasData ? Math.min(...vals) : 0
  const rawMax = hasData ? Math.max(...vals) : 0
  const minV= hasData && rawMin===rawMax ? rawMin*0.999 : hasData ? rawMin*0.998 : 0
  const maxV= hasData && rawMin===rawMax ? rawMax*1.001 : hasData ? rawMax*1.002 : 1
  const span= hasData ? (maxV-minV || 1) : 1
  const xScale=(i:number)=> pad.l + (n<=1 ? 0 : (i/(n-1))*(W-pad.l-pad.r))
  const yScale=(v:number)=> pad.t + (1-(v-minV)/span)*(H-pad.t-pad.b)
  const pts=data.map((d,i)=>({x:xScale(i), y:yScale(d.v)}))
  const lineD=n>1 ? smoothPath(pts) : ""
  const areaD=n>1 ? lineD + ` L ${xScale(Math.max(0,n-1))} ${H-pad.b} L ${xScale(0)} ${H-pad.b} Z` : ""
  const getIdxFromClientX=(clientX:number)=>{
    if(!svgRef.current || n<=1) return 0
    const rect=svgRef.current.getBoundingClientRect()
    const xSvg = (clientX - rect.left) * (W / rect.width)
    const pct = (xSvg - pad.l) / (W - pad.l - pad.r)
    const clampedPct = Math.max(0, Math.min(1, pct))
    const idxFloat = clampedPct * (n - 1)
    return Math.max(0, Math.min(n-1, Math.round(idxFloat)))
  }
  const handleMove=(e:React.MouseEvent)=>{
    if(!svgRef.current || n<=1) return
    const idx=getIdxFromClientX(e.clientX)
    setHoverIdx(idx)
    setHoverPos({x:xScale(idx), y:yScale(data[idx].v)})
  }
  const handleTouchMove=(e:React.TouchEvent)=>{
    if(!svgRef.current || n<=1) return
    const t=e.touches[0]
    if(!t) return
    const idx=getIdxFromClientX(t.clientX)
    setHoverIdx(idx)
    setHoverPos({x:xScale(idx), y:yScale(data[idx].v)})
  }
  const hover=data[hoverIdx ?? -1]
  const first=vals[0] ?? 1
  const lastV=vals[n-1] ?? 1
  const cur=hover?.v ?? lastV
  const change=((cur-first)/first*100)
  const cfg=EQUITY_RANGE_CONFIG[range]
  const rangeHelp=`Last ${range === "1D" ? "24 hours" : range === "7D" ? "7 days" : range === "1M" ? "30 days" : "12 months"} • ${cfg.intervalLabel} intervals`
  const xLabels=[0,1,2,3].map(k=>{
    const idx=Math.round((k/3)*(n-1))
    return data[idx] ? formatTick(data[idx].t, range) : ""
  })
  // breach overlay — subtle hybrid: shade bands where guardrail breached that day
  const breachBands = (()=>{
    if(!breachMap || n<=1 || loading) return null
    const bandW = (W - pad.l - pad.r) / Math.max(1, n)
    return data.map((d,i)=>{
      const iso=new Date(d.t).toISOString().slice(0,10)
      // breachMap is local ISO via toLocalIso, but equity t is UTC bucket end — use local for overlay
      const localIso=(()=>{ const dt=new Date(d.t); return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}` })()
      const b = breachMap[localIso] ?? breachMap[iso] ?? 0
      if(!b) return null
      const x=xScale(i) - bandW/2
      return <rect key={i} x={x} y={pad.t} width={bandW} height={H-pad.t-pad.b} fill={b>=2 ? "#E08A8A" : "#E8C85A"} opacity={b>=2 ? 0.07 : 0.05} rx={2} />
    }).filter(Boolean)
  })()
  return (
    <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#1E1E1E]">
        <div className="flex items-center gap-3"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#EDEDED] animate-pulse" /><span className="text-[13px] font-medium tracking-tight text-[#EDEDED]">Equity</span></div><span className="hidden md:inline-flex text-[11px] font-mono text-[#6A6A6A]">{rangeHelp}</span></div>
        <div className="flex items-center gap-2">
          {synthetic && !loading && n>1 && <span className="hidden sm:inline-flex text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#2A2A2E] text-[#6A6A6A]">estimated</span>}
          <div className="flex rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] p-1">{(["1D","7D","1M","All"] as TimeRange[]).map(r=><button key={r} onClick={()=>onRangeChange(r)} className={`min-w-[46px] h-7 rounded-[8px] text-[11px] font-mono font-medium cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40 ${range===r?"bg-[#EDEDED] text-[#0A0A0A]":"text-[#6A6A6A] hover:text-[#9A9A9A]"}`}>{r}</button>)}</div>
        </div>
      </div>
      <div className="relative bg-[#0E0E0E]">
        {loading ? (
          <div className="h-[300px] md:h-[360px] grid place-items-center"><span className="text-[11px] font-mono text-[#4A4A4A] animate-pulse">Loading equity…</span></div>
        ) : n<=1 ? (
          <div className="h-[300px] md:h-[360px] grid place-items-center px-6 text-center"><div><div className="text-[13px] text-[#8A8A8A]">Not enough equity history yet</div><div className="text-[12px] text-[#5A5A5A] mt-1">Trade a bit — your curve appears after 2 points.</div></div></div>
        ) : (
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" onMouseMove={handleMove} onMouseLeave={()=>{setHoverIdx(null); setHoverPos(null)}} onTouchMove={handleTouchMove} onTouchStart={handleTouchMove} onTouchEnd={()=>{setHoverIdx(null); setHoverPos(null)}} className="w-full h-[300px] md:h-[360px] block select-none touch-manipulation">
          {[0,1,2,3].map(i=>{
            const y=pad.t + i*(H-pad.t-pad.b)/3
            const val=maxV - i*(maxV-minV)/3
            return <g key={i}><line x1={pad.l} x2={W-pad.r} y1={y} y2={y} stroke="#161616" strokeWidth={1}/><text x={W-pad.r+10} y={y+3} fill="#5A5A5A" fontSize="10.5" fontFamily="JetBrains Mono">{val.toFixed(0)}</text></g>
          })}
          {breachBands}
          <defs><linearGradient id="eqG" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.14}/><stop offset="100%" stopColor="#FFFFFF" stopOpacity={0}/></linearGradient></defs>
          <path d={areaD} fill="url(#eqG)" />
          <path key={range} d={lineD} fill="none" stroke="#EDEDED" strokeWidth={1.5} strokeLinecap="round" strokeDasharray="2000" strokeDashoffset="0" className="animate-[draw_1.2s_ease-out]" />
          {hoverPos && <g><line x1={hoverPos.x} x2={hoverPos.x} y1={pad.t} y2={H-pad.b} stroke="#2A2A2A" strokeWidth={1} strokeDasharray="5 7"/><circle cx={hoverPos.x} cy={hoverPos.y} r={12} fill="#FFFFFF" opacity={0.06}/><circle cx={hoverPos.x} cy={hoverPos.y} r={5} fill="#0A0A0A" stroke="#FFFFFF" strokeWidth={1.8}/></g>}
        </svg>
        )}
        <AnimatePresence>
          {hoverPos && hover && !loading && n>1 && (
            <motion.div initial={{opacity:0, y:6}} animate={{opacity:1, y:0}} exit={{opacity:0}} className="pointer-events-none absolute z-20 -translate-x-1/2 rounded-[12px] border border-[#2A2A2A] bg-[#1A1A1A]/95 px-3.5 py-2.5 backdrop-blur-xl" style={{ left:`${(hoverPos.x/W)*100}%`, top:`${Math.max(12, hoverPos.y-64)}px` }}>
              <div className="flex items-center gap-2.5"><span className="text-[13px] font-mono font-medium text-[#EDEDED]">${hover.v.toFixed(2)}</span><span className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${change>=0?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#2A1212] border-[#3A2222] text-[#E08A8A]"}`}>{change>=0?"+":""}{change.toFixed(2)}%</span></div>
              <div className="mt-1 text-[11px] font-mono text-[#6A6A6A]">{fmtDateTime(new Date(hover.t).toISOString())}</div>
            </motion.div>
          )}
        </AnimatePresence>
        {!loading && n>1 && <div className="flex justify-between px-5 pb-3 text-[11px] font-mono text-[#4A4A4A]">{xLabels.map((l,i)=><span key={i}>{l}</span>)}</div>}
      </div>
    </div>
  )
}
function fmtCd(s:number){ const m=Math.floor(s/60), r=s%60; return `${String(m).padStart(2,"0")}:${String(r).padStart(2,"0")}` }
function CooldownBlock({ active, sec, total, onEnd }:{ active:boolean, sec:number, total:number, onEnd:()=>void }){
  const pct=active? Math.max(0, Math.min(100, Math.round((sec/total)*100))) : 0
  return (
    <div className="pt-3 mt-3 border-t border-[#1E1E1E]">
      <div className="flex items-center justify-between"><span className="text-[11px] font-mono uppercase tracking-wide text-[#7A7A7A]">Cooldown</span><span className={`text-[11px] font-mono ${active?"text-[#ffb000]":"text-[#3A3A3A]"}`}>Active: {active?fmtCd(sec):"off"}</span></div>
      <SegmentedProgress value={pct} segments={12} showPercentage={false} showDemo={false} filledClassName={active?"bg-[#ffb000]":"bg-[#2A2A2A]"} className="gap-1.5 mt-1" />
      {active && <button onClick={onEnd} className="mt-1.5 text-[10px] font-mono text-[#ffb000]/80 hover:text-[#ffb000] transition-colors">End early — I'm calm</button>}
    </div>
  )
}
function StatusCard({ balance, active, sec, total, onEnd }:{ balance:number, active:boolean, sec:number, total:number, onEnd:()=>void }){
  return (
    <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] p-4"><div className="flex items-center justify-between"><span className="text-[11px] font-mono uppercase tracking-wide text-[#7A7A7A]">Status</span><span className={`flex items-center gap-1.5 text-[11px] font-mono font-medium ${active?"text-[#ffb000]":"text-[#A8D8A0]"}`}><span className={`h-2 w-2 rounded-full animate-pulse ${active?"bg-[#ffb000]":"bg-[#A8D8A0]"}`} />{active?"Paused":"Live"}</span></div><div className="mt-4 space-y-3 text-[11px] font-mono"><div className="flex justify-between"><span className="text-[#6A6A6A]">Balance</span><span className="text-[#EDEDED]">${balance.toFixed(2)}</span></div></div><CooldownBlock active={active} sec={sec} total={total} onEnd={onEnd} /></div>
  )
}
void StatusCard;
function AvatarIcon({ className }:{ className?:string }){
  return (
    <div className={`grid place-items-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#262626,#141414_65%)] border border-[#262626] text-[#ffb000] ${className||"h-9 w-9"}`}>
      <User size={15} />
    </div>
  )
}
function UserMenu({ email: _email, name, active, onEnd, onProfile, onBilling, onSignOut }:{ email:string, name?:string, active:boolean, onEnd:()=>void, onProfile:()=>void, onBilling:()=>void, onSignOut:()=>void }){
  const [open,setOpen]=useState(false)
  return (
    <div className="relative">
      <button onClick={()=>setOpen(o=>!o)} aria-label="Account menu" className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50"><AvatarIcon /></button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={()=>setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-[240px] rounded-[16px] border border-[#262626] bg-[#121212] p-2 shadow-[0_16px_48px_rgba(0,0,0,0.6)] z-40">
            <div className="px-3 py-2.5"><div className="text-[13px] font-medium text-[#EDEDED] truncate">{name || "Account"}</div><div className="text-[11px] font-mono text-[#6A6A6A] truncate">{_email}</div></div>
            <div className="h-px bg-[#1E1E1E] my-1" />
            <button onClick={()=>{ setOpen(false); onProfile() }} className="w-full flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 min-h-[44px] text-[13px] text-[#D0D0D0] hover:bg-[#1A1A1A] hover:text-[#EDEDED] transition-colors cursor-pointer text-left"><User size={15} className="text-[#6A6A6A]" /><span>Profile</span></button>
            {BILLING_ENABLED && <button onClick={()=>{ setOpen(false); onBilling() }} className="w-full flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 min-h-[44px] text-[13px] text-[#D0D0D0] hover:bg-[#1A1A1A] hover:text-[#EDEDED] transition-colors cursor-pointer text-left"><CreditCard size={15} className="text-[#6A6A6A]" /><span>Billing</span></button>}
            {active && <button onClick={()=>{ setOpen(false); onEnd() }} className="w-full flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 min-h-[44px] text-[13px] text-[#ffb000] hover:bg-[#1A1508] transition-colors cursor-pointer text-left"><Timer size={15} /><span>End cooldown</span></button>}
            <div className="h-px bg-[#1E1E1E] my-1" />
            <a href="/terms" onClick={()=>setOpen(false)} className="w-full flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 min-h-[44px] text-[13px] text-[#D0D0D0] hover:bg-[#1A1A1A] hover:text-[#EDEDED] transition-colors"><FileText size={15} className="text-[#6A6A6A]" /><span>Terms & Privacy</span></a>
            <button onClick={()=>{ setOpen(false); onSignOut() }} className="w-full flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 min-h-[44px] text-[13px] text-[#E08A8A] hover:bg-[#1A1212] transition-colors cursor-pointer text-left"><LogOut size={15} /><span>Sign out</span></button>
          </div>
        </>
      )}
    </div>
  )
}
function StepButton({ onClick, disabled, className, children, busyMs }:{ onClick?:()=>void, disabled?:boolean, className?:string, children:ReactNode, busyMs?:number }){
  const [loading,setLoading]=useState(false)
  return (
    <button disabled={disabled||loading} onClick={()=>{ if(loading||disabled) return; setLoading(true); setTimeout(()=>{ onClick?.(); setLoading(false) },busyMs||700) }} className={`flex items-center justify-center gap-2 ${className||""}`}>
      <span>{children}</span>
      {loading ? <LoaderMorphing size={12} color="#0A0A0A" /> : <ChevronRight size={16} />}
    </button>
  )
}

export default function MainApp(){
  const { user, session, logout } = useAuth()
  const navigate = useNavigate()
  const [onboardingDone,setOnboardingDone]=useState(false)
  const [onboardingStep,setOnboardingStep]=useState(1)
  const [meReady,setMeReady]=useState(false)
  const [tier,setTier]=useState<Tier>("free")
  const [isTrial,setIsTrial]=useState(false)
  const [trialEndsAt,setTrialEndsAt]=useState<string|null>(null)
  const [route,setRoute]=useState("dashboard")
  useEffect(()=>{ if(route==="history") setRoute("analytics") }, [route])
  const [showUpgrade,setShowUpgrade]=useState(false)
  
  const [isLoading,setIsLoading]=useState(true)
  const [range,setRange]=useState<TimeRange>("1M")
  const [searchQ,setSearchQ]=useState("")
  // Analytics — hybrid smart: one filter drives charts + table
  const [analyticsRange,setAnalyticsRange]=useState<"All"|"1W"|"1M">("All")
  const [analyticsSide,setAnalyticsSide]=useState<"all"|"LONG"|"SHORT">("all")
  const [analyticsResult,setAnalyticsResult]=useState<"all"|"win"|"loss">("all")
  const [analyticsSortKey,setAnalyticsSortKey]=useState<"time"|"pnl"|"notional"|"lev">("time")
  const [analyticsSortDir,setAnalyticsSortDir]=useState<"asc"|"desc">("desc")
  const [analyticsPage,setAnalyticsPage]=useState(1)
  const [selectedTrade,setSelectedTrade]=useState<ApiTrade|null>(null)
  const [guardrailConfigs,setGuardrailConfigs]=useState<GuardrailConfig[]>(()=> GUARDRAILS.map(g=>({id:g.id, armed:false, value:g.defaultValue, value2:undefined, triggered:false, triggeredCount:0})))
  const [selectedGuardrail,setSelectedGuardrail]=useState<GuardrailDef|null>(null)
  const [selectedGuard,setSelectedGuard]=useState<GuardDef|null>(null)
  const [draftValue,setDraftValue]=useState<number|string>(50)
  const [draftValue2,setDraftValue2]=useState<number|string|undefined>(30)
  const [draftArmed,setDraftArmed]=useState(false)
  const [hasUnsaved,setHasUnsaved]=useState(false)
  const [showDiscard,setShowDiscard]=useState(false)
  const [menuOpen,setMenuOpen]=useState(false)
  const [pendingNav,setPendingNav]=useState<string|null>(null)
  const [habitId,setHabitId]=useState(()=>{ try{ return localStorage.getItem("tl_habit") || "a" }catch{ return "a" }})
  const [binanceKey,setBinanceKey]=useState("")
  const [binanceSecret,setBinanceSecret]=useState("")
  const [generatingKey,setGeneratingKey]=useState(false)
  const [publicKeyPem,setPublicKeyPem]=useState("")
  const [showPublicKey,setShowPublicKey]=useState(false)
  // User preferences — timezone & currency (server-persisted, multi-device)
  const [timezone,setTimezone]=useState<string>(()=>{ try{ return JSON.parse(localStorage.getItem("tl_prefs")||"{}").timezone || detectUserTimezone() }catch{ return detectUserTimezone() } })
  const [currency,setCurrency]=useState<string>(()=>{ try{ return JSON.parse(localStorage.getItem("tl_prefs")||"{}").currency || "USD" }catch{ return "USD" } })
  const [prefsSaving,setPrefsSaving]=useState(false)
  const [showDeleteAccount,setShowDeleteAccount]=useState(false)
  const [deleteConfirmText,setDeleteConfirmText]=useState("")
  const [deletingAccount,setDeletingAccount]=useState(false)
  const [detectedMode,setDetectedMode]=useState<'live'|'demo'|null>(null)
  const [binanceInstruction,setBinanceInstruction]=useState("")
  const [consent1,setConsent1]=useState(false)
  const [consent2,setConsent2]=useState(false)
  const [binanceValidating,setBinanceValidating]=useState(false)
  const [binanceError,setBinanceError]=useState("")
  const [binanceTransferAvailable,setBinanceTransferAvailable]=useState(false)
  const [showBinanceModal,setShowBinanceModal]=useState(false)
  const [telegramState,setTelegramState]=useState<'idle'|'waiting'|'linked'>('idle')
  const [tgNotResponding,setTgNotResponding]=useState(false)
  const tgWinRefs=useRef<Window[]>([])
  const [telegramError,setTelegramError]=useState("")
  const [dash,setDash]=useState<ApiDashboard|null>(null)
  const [alerts,setAlerts]=useState<ApiNotification[]>([])
  const [trades,setTrades]=useState<ApiTrade[]>([])
  const [tradesLoading,setTradesLoading]=useState(true)
  const [tradesImporting,setTradesImporting]=useState(false)
  const [equityHistory,setEquityHistory]=useState<ApiEquityHistory|null>(null)
  const [equityLoading,setEquityLoading]=useState(true)
  // Calendar — month nav + selected day (smart UX: drill-down without leaving page)
  const [calMonth,setCalMonth]=useState(()=>{ const n=new Date(); return new Date(n.getFullYear(), n.getMonth(), 1) })
  const [calSelected,setCalSelected]=useState<string|null>(null)
  const [calAlerts,setCalAlerts]=useState<ApiNotification[]|null>(null)
  const [cooldownEnd,setCooldownEnd]=useState<number|null>(()=>{ const v=localStorage.getItem("tl_cooldown_end"); return v?Number(v):null })
  const [cooldownTotal,setCooldownTotal]=useState<number>(()=>{ const v=localStorage.getItem("tl_cooldown_total"); return v?Number(v):COOLDOWN_TOTAL_DEFAULT })
  void cooldownTotal;
  const [cooldownSec,setCooldownSec]=useState<number>(()=>{ const v=localStorage.getItem("tl_cooldown_end"); if(!v) return 0; return Math.max(0, Math.floor((Number(v)-Date.now())/1000)) })
  const [upgradeBusy,setUpgradeBusy]=useState(false)
  // Post-save Connect Binance prompt — shows when user saves guardrails but has no Binance yet
  // Sidebar — expanded by default on desktop (hybrid), collapsible to 72px icon-only
  const [sidebarCollapsed,setSidebarCollapsed]=useState(()=>{ try{ return localStorage.getItem("tl_sidebar_collapsed")==="1" } catch{ return false } })

  useEffect(()=>{
    if(!user) return
    const id=setInterval(()=>{
      if(cooldownEnd){
        const sec=Math.max(0, Math.floor((cooldownEnd - Date.now())/1000))
        setCooldownSec(sec)
        if(sec===0){ setCooldownEnd(null); localStorage.removeItem("tl_cooldown_end") }
      }
    },1000)
    return ()=>clearInterval(id)
  },[user, cooldownEnd])

  useEffect(()=>{ try{ localStorage.setItem("tl_habit", habitId) }catch{} }, [habitId])
  useEffect(()=>{ try{ localStorage.setItem("tl_sidebar_collapsed", sidebarCollapsed?"1":"0") }catch{} }, [sidebarCollapsed])

  // Auto-generate Ed25519 key pair for Binance (constant, private key never shown)
  useEffect(()=>{
    if(onboardingStep!==2) return
    if(publicKeyPem || generatingKey) return
    if(typeof window==='undefined' || !window.crypto?.subtle) return
    setGeneratingKey(true)
    generateEd25519Pair().then(p=>{
      setPublicKeyPem(p.publicPem)
      setBinanceSecret(p.privatePem)
    }).catch(()=> setBinanceError("Your browser doesn't support Ed25519. Please use a modern browser."))
    .finally(()=> setGeneratingKey(false))
  },[onboardingStep, publicKeyPem, generatingKey])

  // Also generate when Binance modal is opened (outside onboarding)
  useEffect(()=>{
    if(!showBinanceModal) return
    if(publicKeyPem || generatingKey) return
    if(typeof window==='undefined' || !window.crypto?.subtle) return
    setGeneratingKey(true)
    generateEd25519Pair().then(p=>{
      setPublicKeyPem(p.publicPem)
      setBinanceSecret(p.privatePem)
    }).catch(()=> setBinanceError("Your browser doesn't support Ed25519. Please use a modern browser."))
    .finally(()=> setGeneratingKey(false))
  },[showBinanceModal, publicKeyPem, generatingKey])

  useEffect(()=>{ setIsLoading(true); const t=setTimeout(()=>setIsLoading(false),400); return ()=>clearTimeout(t)},[route])

  const { push: pushToast, update: updateToast, dismiss: dismissToast } = useToast()
  void updateToast; void dismissToast
  const token = session?.access_token

  // Calendar: hydrate full alerts for accurate breach dots (dashboard holds only 10)
  useEffect(()=>{
    if(route!=="calendar" || !token) return
    if(calAlerts) return
    void api.notifications(token).then(r=> setCalAlerts(r.notifications)).catch(()=>{})
  }, [route, token, calAlerts])
  useEffect(()=>{ if(route!=="calendar") setCalSelected(null) }, [route])

  useEffect(()=>{
    if(!user || !token) return
    let cancelled=false
    const loadMe=async()=>{
      try{
        const me=await api.me(token)
        if(cancelled) return
        setTier(me.tier)
        setIsTrial(!!me.isTrial)
        setTrialEndsAt(me.trialEndsAt ?? null)
        setOnboardingDone(me.onboarding.completed)
        setOnboardingStep(Math.max(1, Math.min(3, me.onboarding.step)))
        // Hydrate preferences — server value wins over browser detection
        const tz=me.timezone || detectUserTimezone()
        const cur=me.currency || "USD"
        setTimezone(tz); setCurrency(cur)
        setUserPrefs({ timezone: tz, currency: cur, locale: me.locale || "en-US" })
        // Auto-persist browser timezone if server still UTC/default and user is PH etc — fixes Telegram 7:56am UTC vs 3:56pm PH
        if (!me.timezone || me.timezone === 'UTC') {
          const detected = detectUserTimezone()
          if (detected && detected !== 'UTC' && detected !== me.timezone) {
            void api.updatePreferences(token, { timezone: detected }, { silent: true }).catch(()=>{})
          }
        }
      }catch(err){
        console.error("[me]",err)
        // Hybrid robust: 401 means deleted user / revoked token → force logout → /login (never onboarding)
        if (isUnauthorized(err)) {
          try { await logout() } catch {}
          try { navigate('/login', { replace: true }) } catch {}
          // Also dispatch for AuthContext sweep
          try { window.dispatchEvent(new CustomEvent('tradencelab:auth-invalid')) } catch {}
        }
      }
      finally{ if(!cancelled) setMeReady(true) }
    }
    void loadMe()
    return ()=>{ cancelled=true }
  },[user, token, logout, navigate])

  useEffect(()=>{
    if(!user || !token || !meReady) return
    const params=new URLSearchParams(window.location.search)
    const upgrade=params.get("upgrade")
    if(upgrade==="success" || upgrade==="cancelled"){
      params.delete("upgrade")
      const qs=params.toString()
      window.history.replaceState(null,"",`${window.location.pathname}${qs?`?${qs}`:""}`)
      if(upgrade==="success"){
        void api.me(token).then(me=>{ setTier(me.tier); setIsTrial(!!me.isTrial); setTrialEndsAt(me.trialEndsAt ?? null); setOnboardingDone(me.onboarding.completed) })
        pushToast({ id:"upgrade-ok", title:"Welcome to Pro", detail:"All 7 guards are now unlocked.", accent:"green", persistent:true })
      } else {
        pushToast({ id:"upgrade-cancel", title:"Checkout cancelled", detail:"You can upgrade anytime from the Guardrails page.", accent:"neutral", persistent:true })
      }
    }
},[user, token, meReady])

  useEffect(()=>{
    if(!user || !token) return
    let cancelled=false
    const onUnauthorized = async () => { try { await logout(); navigate('/login', {replace:true}); } catch {} }
    const loadConfigs=async()=>{
      try{
        const { guardrails }=await api.guardrails(token)
        if(cancelled) return
        setGuardrailConfigs(prev=> GUARDRAILS.map(g=>{
          const row=guardrails.find((c:ApiGuardrailConfig)=>c.guardrail_id===g.id)
          const existing=prev.find(p=>p.id===g.id)
          return {
            id:g.id,
            armed: row ? row.enabled : (existing?.armed ?? false),
            value: row ? row.value : (existing?.value ?? g.defaultValue),
            value2: row ? row.value2 : existing?.value2,
            triggered: existing?.triggered ?? false,
            triggeredCount: existing?.triggeredCount ?? 0 }
        }))
        void loadDashboard()
        void loadTrades()
        // smart poll: 10s when visible, 30s when hidden — avoids 429 when tab in background
        const id=setInterval(()=>{
          if (document.hidden) return
          void loadDashboard()
        },10000)
        return ()=>{ cancelled=true; clearInterval(id) }
      }catch(err){
        console.error("[loadConfigs]",err)
        if (isUnauthorized(err)) void onUnauthorized()
      }
    }
    loadConfigs()
    const loadDashboard=async()=>{
      try{
        const { dashboard: d }=await api.dashboard(token)
        if(cancelled) return
        setDash(d as ApiDashboard)
        setAlerts((d as ApiDashboard).notifications || [])
      }catch(err){
        console.error("[dashboard]",err)
        if (isUnauthorized(err)) void onUnauthorized()
      }
    }
    const loadTrades=async()=>{
      try{
        const { trades }=await api.trades(token, { limit: 200 })
        if(cancelled) return
        setTrades(trades)
        setTradesLoading(false)
      }catch(err){
        console.error("[trades]",err)
        if (isUnauthorized(err)) void onUnauthorized()
        if(!cancelled) setTradesLoading(false)
      }
    }
    loadDashboard()
    void loadTrades()
    // smart foreground poll 10s, background pause (visibility-aware)
    const id=setInterval(()=>{
      if (document.hidden) return
      void loadDashboard()
    },10000)
    // refresh instantly when tab becomes visible again (covers 2-min stale after close while hidden)
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void loadDashboard()
        void loadTrades()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    return ()=>{ cancelled=true; clearInterval(id); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', onVisible) }
  },[user, token, logout, navigate])

  // Realtime — when tab is visible and user connected, push dashboard/trades instantly on DB change (fixes 2-min delay after close)
  // Subscribes only when visible to avoid wasting slots; background falls back to 10s-30s poll above
  useEffect(()=>{
    if(!user || !token || !supabase) return
    if(!user.id) return
    let channel: any = null
    let cancelled = false
    const isVisible = () => !document.hidden && document.hasFocus()
    const refresh = async () => {
      if (cancelled) return
      if (!isVisible()) return
      try {
        const { dashboard: d } = await api.dashboard(token)
        setDash(d as ApiDashboard)
        setAlerts((d as ApiDashboard).notifications || [])
      } catch {}
      try {
        const { trades } = await api.trades(token, { limit: 200 })
        setTrades(trades)
      } catch {}
    }
    const debouncedRefresh = (() => {
      let t: any = null
      return () => {
        if (t) clearTimeout(t)
        t = setTimeout(() => void refresh(), 600)
      }
    })()
    const setup = () => {
      if (cancelled) return
      if (!isVisible()) return
      if (channel) return
      try {
        channel = (supabase as any).channel(`dash-${user.id}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_state', filter: `user_id=eq.${user.id}` }, debouncedRefresh)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'open_positions', filter: `user_id=eq.${user.id}` }, debouncedRefresh)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'trade_events', filter: `user_id=eq.${user.id}` }, debouncedRefresh)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, debouncedRefresh)
          .subscribe((status: string) => {
            if (status === 'SUBSCRIBED') console.log('[realtime] dashboard subscribed')
          })
      } catch (e) { console.warn('[realtime] subscribe failed', e) }
    }
    const teardown = () => {
      if (channel) {
        try { (supabase as any).removeChannel(channel) } catch {}
        channel = null
      }
    }
    const onVis = () => {
      if (document.visibilityState === 'visible' && document.hasFocus()) {
        setup()
        void refresh()
      } else {
        teardown()
      }
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', onVis)
    window.addEventListener('blur', onVis)
    // initial: only subscribe if visible
    if (isVisible()) setup()
    return () => {
      cancelled = true
      teardown()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', onVis)
      window.removeEventListener('blur', onVis)
    }
  },[user, token])

  // Auto-import historical trades when Analytics is empty but Binance is connected (fixes "trades table not displaying")
  useEffect(()=>{
    if(!user || !token) return
    if(route!=="analytics") return
    if(tradesLoading) return
    if(trades.length>0) return
    if(!dash?.binanceConnected) return
    if(tradesImporting) return
    let cancelled=false
    const doImport = async()=>{
      setTradesImporting(true)
      try{
        const res = await api.importTrades(token)
        if(cancelled) return
        if(res.imported>0){
          pushToast({ id:"trades-imported", title:`Imported ${res.imported} trades`, detail:"Your Binance history is now in Analytics & Calendar.", accent:"green" })
          const { trades: fresh } = await api.trades(token, { limit: 200 })
          if(!cancelled) setTrades(fresh)
        }
      }catch(err){
        console.warn("[importTrades]",err)
      }finally{
        if(!cancelled) setTradesImporting(false)
      }
    }
    // only once per empty state — use sessionStorage guard
    const key=`tl_import_${user.id}`
    try{ if(sessionStorage.getItem(key)) return; sessionStorage.setItem(key,"1") }catch{}
    void doImport()
    return ()=>{ cancelled=true }
  },[user, token, route, tradesLoading, trades.length, dash?.binanceConnected, tradesImporting])

  // local date helper — fixes UTC midnight bug (hybrid: display in user's timezone)
  // local date helper — follows the user's stored timezone (server-persisted), not browser/Binance
  const toLocalIso=(iso:string)=>{
    if(!iso) return ""
    return getLocalDateInTz(iso, timezone)
  }
  const dayPnlMap=useMemo(()=>{
    const map:Record<string,number>={}, cnt:Record<string,number>={}
    trades.forEach(tr=>{
      if(!tr.open_timestamp) return
      // only closed trades have realized_pnl — open 0 would pollute ($0) and cnt
      if(!tr.is_close && tr.realized_pnl==null) return
      const d=toLocalIso(tr.open_timestamp)
      map[d]=(map[d]||0)+(tr.realized_pnl||0)
      cnt[d]=(cnt[d]||0)+1
    })
    return {map,cnt}
  },[trades])
  const alertDayCount=useMemo(()=>{
    const ev:Record<string,number>={}
    alerts.forEach(a=>{ if(!a.created_at) return; const d=toLocalIso(a.created_at); ev[d]=(ev[d]||0)+1 })
    return ev
  },[alerts])
  void alertDayCount
  // calendar: full breach map (prefers full fetch when available)
  const calBreachMap=useMemo(()=>{
    const src = calAlerts ?? alerts
    const ev:Record<string,number>={}
    src.forEach(a=>{ if(!a.created_at) return; const d=toLocalIso(a.created_at); ev[d]=(ev[d]||0)+1 })
    return ev
  },[calAlerts, alerts])
  const filteredTrades=useMemo(()=>{
    let l=[...trades]
    if(searchQ) l=l.filter(t=>t.symbol.toLowerCase().includes(searchQ.toLowerCase()))
    if(analyticsSide!=="all") l=l.filter(t=>t.side===analyticsSide)
    if(analyticsResult!=="all"){
      l=l.filter(t=>{
        if(t.realized_pnl==null) return false
        return analyticsResult==="win" ? t.realized_pnl>0 : t.realized_pnl<0
      })
    }
    if(analyticsRange!=="All"){
      const cutoff = analyticsRange==="1W" ? Date.now()-7*86400000 : Date.now()-30*86400000
      l=l.filter(t=>{
        const ts = (t as any).open_timestamp || (t as any).close_timestamp || ""
        if(!ts) return false
        return +new Date(ts) >= cutoff
      })
    }
    // sort — hybrid: time desc default, pnl/notional/lev toggle
    l.sort((a,b)=>{
      let cmp=0
      if(analyticsSortKey==="time") cmp=+new Date(a.open_timestamp)-+new Date(b.open_timestamp)
      else if(analyticsSortKey==="pnl") cmp=(a.realized_pnl??-Infinity)-(b.realized_pnl??-Infinity)
      else if(analyticsSortKey==="notional") cmp=a.notional-b.notional
      else if(analyticsSortKey==="lev") cmp=a.leverage-b.leverage
      return analyticsSortDir==="asc"? cmp : -cmp
    })
    return l
  },[searchQ, trades, analyticsSide, analyticsResult, analyticsRange, analyticsSortKey, analyticsSortDir])
  useEffect(()=>{ setAnalyticsPage(1) }, [searchQ, analyticsSide, analyticsResult, analyticsRange, analyticsSortKey, analyticsSortDir])
  // analytics KPIs — easy to understand, derived from filtered (hybrid)
  const analyticsMetrics=useMemo(()=>{
    const closed=filteredTrades.filter(t=> t.is_close && t.realized_pnl!=null)
    const n=closed.length
    if(n===0) return { net:0, winRate:0, pf:0, avgWin:0, avgLoss:0, expectancy:0, best:0, worst:0, winDays:0 }
    const wins=closed.filter(t=> (t.realized_pnl||0)>0)
    const losses=closed.filter(t=> (t.realized_pnl||0)<0)
    const grossProfit=wins.reduce((s,t)=>s+(t.realized_pnl||0),0)
    const grossLoss=Math.abs(losses.reduce((s,t)=>s+(t.realized_pnl||0),0))
    const winRate=Math.round((wins.length/n)*100)
    const avgWin=wins.length? grossProfit/wins.length : 0
    const avgLoss=losses.length? grossLoss/losses.length : 0
    const pf=grossLoss? +(grossProfit/grossLoss).toFixed(2) : (grossProfit>0? 9.9:0)
    const expectancy= (winRate/100)*avgWin - ((100-winRate)/100)*avgLoss
    const pnls=closed.map(t=>t.realized_pnl||0)
    const best=Math.max(...pnls), worst=Math.min(...pnls)
    return { net: closed.reduce((s,t)=>s+(t.realized_pnl||0),0), winRate, pf, avgWin, avgLoss, expectancy, best, worst, n }
  },[filteredTrades])
  // HYBRID honest: rebuild equity ONLY from real closed trades + real live equity.
  // If no real data (not connected, no trades, no equity) → return EMPTY → EquityChart shows honest empty state, never fake $10k flat line.
  // Spec: 1D=1h, 7D=1D, 1M=1D, All=1M local, keep last year (Aug→Aug)
  const buildLocalEquity=(r:TimeRange):ApiEquityPoint[]=>{
    const isEmpty = !dash?.binanceConnected && trades.length===0 && alerts.length===0 && dash?.equity == null
    if(isEmpty){
      return []
    }
    const hasAnyTradeHistory = trades.some(t=> t.is_close && t.realized_pnl!=null)
    if(!dash && !hasAnyTradeHistory){
      return []
    }
    const cfg=EQUITY_RANGE_CONFIG[r]
    // All = calendar months local: Aug 2025 → Aug 2026 (12 buckets)
    const now=Date.now()
    const cutoff = r==="All" ? (()=>{ const d=new Date(now); return new Date(d.getFullYear()-1, d.getMonth(), 1, 0,0,0,0).getTime() })() : now-cfg.windowMs
    if(dash?.equity == null){
      return []
    }
    const end = dash.equity
    if(end == null || !Number.isFinite(end) || end <= 0) return []
    const closed=trades
      .filter(t=>t.is_close && t.realized_pnl!=null && t.open_timestamp)
      .map(t=>({ t:+new Date(t.open_timestamp), pnl:t.realized_pnl||0 }))
      .filter(x=>x.t>=cutoff)
      .sort((a,b)=>a.t-b.t)
    // If no closed trades in window AND no dash equity, honest empty — not fake flat 10k
    if(closed.length===0 && dash?.equity == null){
      return []
    }
    let raw:ApiEquityPoint[]
    if(closed.length===0){ raw=[{t:cutoff,v:end},{t:now,v:end}] }
    else {
      let e=end; const pts:ApiEquityPoint[]=[]
      for(let i=closed.length-1;i>=0;i--){ pts.push({t:closed[i].t,v:Math.max(0,e)}); e-=closed[i].pnl }
      pts.push({t:cutoff,v:Math.max(0,e)}); pts.reverse(); raw=pts
    }
    const sorted=[...raw].sort((a,b)=>a.t-b.t)
    // All = monthly local buckets (12)
    if(r==="All"){
      const bucketEnds:number[]=[]
      const start=new Date(cutoff)
      let y=start.getFullYear(), m=start.getMonth()
      for(let i=0;i<12;i++){
        const t=new Date(y, m+1, 1, 0,0,0,0).getTime()
        if(t>now) break
        bucketEnds.push(t)
        m=m+1; if(m>=12){ m=0; y++ }
      }
      if(bucketEnds.length===0 || bucketEnds[bucketEnds.length-1]!==now) bucketEnds.push(now)
      const out:ApiEquityPoint[]=[]; let ri=0, last=sorted.length?sorted[0].v:end
      for(const bEnd of bucketEnds){
        while(ri<sorted.length && sorted[ri].t<=bEnd){ last=sorted[ri].v; ri++ }
        out.push({t:bEnd, v:last})
      }
      if(out.length) out[out.length-1].v=end
      return out
    }
    const buckets=Math.max(2, Math.ceil((now-cutoff)/cfg.bucketMs))
    const out:ApiEquityPoint[]=[]; let ri=0, last=sorted.length?sorted[0].v:end
    for(let i=0;i<buckets;i++){
      const bEnd=cutoff+(i+1)*cfg.bucketMs
      while(ri<sorted.length && sorted[ri].t<=bEnd){ last=sorted[ri].v; ri++ }
      out.push({t:bEnd, v:last})
    }
    if(out.length) out[out.length-1].v=end
    return out
  }

  const equityData: ApiEquityPoint[]=useMemo(()=>{
    // Real backend series wins; otherwise local rebuild ONLY if real data exists
    if(equityHistory && equityHistory.series.length>=2) return equityHistory.series
    const local = buildLocalEquity(range)
    // Empty local → honest empty chart (shows "Not enough equity history yet") not 10k mock
    if(local.length===0) return []
    return local
  },[equityHistory, range, trades, dash?.equity])

  // Load real, interval-bucketed equity history for the active range.
  // Re-fetches when the range changes or the dashboard refreshes.
  // 401 is handled globally (AuthContext sweeps ghost), other errors fall back to local ONLY if real history exists — else honest empty.
  useEffect(()=>{
    if(!user || !token) return
    let cancelled=false
    const load=async()=>{
      try{
        const res=await api.equityHistory(token, range as EquityRange)
        if(!cancelled && res.series.length>=2){ setEquityHistory(res) }
        else if(!cancelled){
          const local = buildLocalEquity(range)
          if(local.length===0){
            // No real history — don't fabricate 10k synthetic; show empty state
            setEquityHistory({ series: [], range, intervalMs: EQUITY_RANGE_CONFIG[range].bucketMs, synthetic: true, generatedAt: Date.now() })
          } else {
            setEquityHistory({ series: local, range, intervalMs: EQUITY_RANGE_CONFIG[range].bucketMs, synthetic: true, generatedAt: Date.now() })
          }
        }
      }catch(err){
        if (isUnauthorized(err)) return
        console.warn("[equity] history unavailable:", err)
        if(!cancelled){
          const local = buildLocalEquity(range)
          if(local.length===0){
            setEquityHistory({ series: [], range, intervalMs: EQUITY_RANGE_CONFIG[range].bucketMs, synthetic: true, generatedAt: Date.now() })
          } else {
            setEquityHistory({ series: local, range, intervalMs: EQUITY_RANGE_CONFIG[range].bucketMs, synthetic: true, generatedAt: Date.now() })
          }
        }
      }finally{ if(!cancelled) setEquityLoading(false) }
    }
    setEquityLoading(true)
    void load()
    const id=setInterval(()=>{
      if (document.hidden) return
      void load()
    },15000)
    const onVis = () => { if (document.visibilityState === 'visible') void load() }
    document.addEventListener('visibilitychange', onVis)
    return ()=>{ cancelled=true; clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  },[user, token, range, trades, dash?.equity])

  // Hybrid honest: dash is null until first /api/dashboard succeeds (real data only).
  // We never pretend $10k is a live balance — empty state shows "—" + CTA until connected.
  const hasRealDash = !!dash
  const hasTrades = trades.length > 0
  const hasAlerts = alerts.length > 0
  const isEmptyWorkspace = !hasRealDash || (!hasTrades && !hasAlerts && !dash?.binanceConnected)
  void isEmptyWorkspace
  // Honest equity: never fallback to 10000 mock when empty — null signals empty state
  const currentEquity = dash?.equity ?? (equityData.length ? equityData[equityData.length-1]?.v : null)
  const hasRealEquity = currentEquity != null
  const balanceReal = hasRealEquity ? currentEquity! : 0
  const todayPnlReal=dash?.dailyRealizedPnl ?? 0
  const l1Config=guardrailConfigs.find(c=>c.id==="daily_loss_limit")
  const l1Limit=typeof l1Config?.value==="number"? l1Config.value : 100
  const l1Armed=!!l1Config?.armed
  const l5Config=guardrailConfigs.find(c=>c.id==="daily_profit_target")
  const l5Limit=typeof l5Config?.value==="number"? l5Config.value : 300
  const l5Armed=!!l5Config?.armed
  const armedCount=guardrailConfigs.filter(c=>c.armed).length
  const canUseRule=(g: GuardrailDef)=> !BILLING_ENABLED ? true : tier==="pro" || g.free
  const guardRules=(gd: GuardDef): GuardrailDef[]=> gd.ruleIds.map(id=>getGuardrailById(id)).filter((g): g is GuardrailDef => !!g)
  const guardArmed=(gd: GuardDef)=> guardRules(gd).some(g=> guardrailConfigs.find(c=>c.id===g.id)?.armed)
  const guardArmedCount=GUARDS.filter(gd=>guardArmed(gd)).length
  const guardHasUsable=(gd: GuardDef)=> guardRules(gd).some(g=>canUseRule(g))
  void guardHasUsable

  // Billing disabled — no-op shims kept for later re-enable (code not removed)
  const handleUpgrade=()=> { if(!BILLING_ENABLED) return; setShowUpgrade(true) }
  const handleStartCheckout=async()=>{
    if(!BILLING_ENABLED) return
    if(!token || upgradeBusy) return
    setUpgradeBusy(true)
    try{
      const res=await api.checkout(token, "pro")
      if(res.alreadyPro){ setTier("pro"); setShowUpgrade(false) }
      else if(res.url) window.location.href=res.url
      else pushToast({ id:"checkout-fail", title:"Checkout unavailable", detail:"Billing is not configured yet.", accent:"red", persistent:true })
    }catch(err){
      console.error("[checkout]",err)
      pushToast({ id:"checkout-fail", title:"Couldn't start checkout", detail:String((err as Error)?.message || err), accent:"red", persistent:true })
    } finally { setUpgradeBusy(false) }
  }
  const handleOpenBilling=async()=>{
    if(!BILLING_ENABLED) return
    if(tier!=="pro" || !token){ handleUpgrade(); return }
    try{
      const res=await api.portal(token)
      if(res.url) window.open(res.url,"_blank","noopener")
    }catch(err){ console.error("[portal]",err) }
  }

  const handleSignOut=async()=>{ await logout(); localStorage.removeItem("tl_logged"); navigate("/") }
  // Preferences — persist timezone/currency server-side, update formatters instantly
  const handleUpdatePreferences=async(patch:{timezone?:string; currency?:string})=>{
    if(prefsSaving) return
    setPrefsSaving(true)
    // optimistic — apply locally first so all money/dates re-render immediately
    if(patch.timezone){ setTimezone(patch.timezone); setUserPrefs({ timezone: patch.timezone }) }
    if(patch.currency){ setCurrency(patch.currency); setUserPrefs({ currency: patch.currency }) }
    try{
      if(token) await api.updatePreferences(token, patch)
      pushToast({ id:"prefs-saved", title:"Preferences saved", detail: patch.timezone ? `Timezone set to ${patch.timezone}.` : `Currency set to ${patch.currency}.`, accent:"green" })
    }catch(err){
      console.error("[prefs]",err)
      pushToast({ id:"prefs-fail", title:"Couldn't save preferences", detail:String((err as Error)?.message || err), accent:"red", persistent:true })
    } finally { setPrefsSaving(false) }
  }
  // Delete account — permanent, cascades all data; requires typed confirmation
  const handleDeleteAccount=async()=>{
    if(deletingAccount || !token) return
    setDeletingAccount(true)
    try{
      await api.deleteAccount(token)
      try{ localStorage.clear() }catch{}
      try{ sessionStorage.clear() }catch{}
      setShowDeleteAccount(false)
      await logout()
      navigate("/")
      window.setTimeout(()=> pushToast({ id:"acc-deleted", title:"Account deleted", detail:"All your data has been permanently removed.", accent:"neutral", persistent:true }), 300)
    }catch(err){
      console.error("[delete-account]",err)
      pushToast({ id:"delete-fail", title:"Couldn't delete account", detail:String((err as Error)?.message || err), accent:"red", persistent:true })
      setDeletingAccount(false)
    }
  }
  const cooldownActive=cooldownSec>0
  const endCooldown=()=>{ setCooldownEnd(null); setCooldownSec(0); localStorage.removeItem("tl_cooldown_end"); setCooldownTotal(COOLDOWN_TOTAL_DEFAULT) }
  const handleNav=(r:string)=>{ if(hasUnsaved){ setPendingNav(r); setShowDiscard(true); return } setRoute(r) }

  const handleValidateBinance=async()=>{
    if(!binanceKey.trim()||!binanceSecret.trim()){ setBinanceError("Paste your API Key from Binance. The private key is auto-generated and kept hidden."); setBinanceInstruction("Complete the 3 steps above, then paste the API Key shown by Binance."); return }
    setBinanceValidating(true)
    setBinanceError("")
    setBinanceInstruction("")
    setDetectedMode(null)
    try{
      const res=await fetch(`${API_URL}/api/binance/connect`,{
        method:"POST",
        headers:{ "Content-Type":"application/json", ...(token?{Authorization:`Bearer ${token}`}:{}) },
        body:JSON.stringify({ apiKey:binanceKey.trim(), apiSecret:binanceSecret.trim(), name:"Binance Futures" }) })
      const data=await res.json().catch(()=>({}))
      if(res.ok){
        const mode = (data.detectedMode || data.account?.mode || 'live') as 'live'|'demo'
        setDetectedMode(mode)
        if(data.wasTestnet){
          pushToast({ id:"testnet-mapped", title:"Testnet detected — treated as Demo", detail:"Your key works as Demo (simulated). Create a Demo key at demo.binance.com for full support.", accent:"neutral" })
        }
        // Modal context — close modal and refresh dashboard instead of onboarding navigation
        if(showBinanceModal){
          setShowBinanceModal(false)
          pushToast({ id:"binance-connected", title:`Binance ${mode==='live'?'Live':'Demo'} connected`, detail: mode==='live' ? "Read-only monitoring live." : "Demo funds connected.", accent:"green", persistent:true })
          try{
            const { dashboard: d } = await api.dashboard(token)
            setDash(d as ApiDashboard)
            setAlerts((d as ApiDashboard).notifications || [])
          }catch{}
          try{
            const { trades: t } = await api.trades(token, { limit: 200 })
            setTrades(t)
          }catch{}
        } else {
          setOnboardingStep(3)
          if(token){ void api.setOnboarding(token,{ completed:false, step:3 }, { silent: true }).catch(()=>{}) }
        }
      } else {
        const errMsg = friendlyBinanceError(data?.error||`Validation failed (${res.status})`)
        setBinanceError(errMsg)
        setBinanceInstruction(data?.instruction || (data?.code==='ALREADY_LINKED' ? (data.hint || '') : ''))
        setBinanceTransferAvailable(!!data?.transferAvailable || data?.code==='ALREADY_LINKED' || res.status===409)
        if(data?.tried){
          console.log("[binance] tried modes", data.tried)
        }
      }
    } catch(err) {
      setBinanceError(friendlyBinanceError((err as Error)?.message || "Validation failed"))
    } finally { setBinanceValidating(false) }
  }

  const handleTransferBinance=async()=>{
    if(!binanceKey.trim()||!binanceSecret.trim()){ setBinanceError("Paste your API Key first."); return }
    setBinanceValidating(true)
    setBinanceError("")
    setBinanceInstruction("")
    try{
      const res=await fetch(`${API_URL}/api/binance/transfer`,{
        method:"POST",
        headers:{ "Content-Type":"application/json", ...(token?{Authorization:`Bearer ${token}`}:{}) },
        body:JSON.stringify({ apiKey:binanceKey.trim(), apiSecret:binanceSecret.trim(), name:"Binance Futures" }) })
      const data=await res.json().catch(()=>({}))
      if(res.ok){
        const mode = (data.detectedMode || data.account?.mode || 'live') as 'live'|'demo'
        setDetectedMode(mode)
        setBinanceTransferAvailable(false)
        pushToast({ id:"binance-transferred", title:`Binance ${mode==='live'?'Live':'Demo'} transferred`, detail:"Ownership verified — old link disconnected. Guardrails now track this wallet.", accent:"green", persistent:true })
        if(showBinanceModal){
          setShowBinanceModal(false)
          try{
            const { dashboard: d } = await api.dashboard(token)
            setDash(d as ApiDashboard)
            setAlerts((d as ApiDashboard).notifications || [])
          }catch{}
          try{
            const { trades: t } = await api.trades(token, { limit: 200 })
            setTrades(t)
          }catch{}
        } else if (onboardingDone) {
          try{
            const { dashboard: d } = await api.dashboard(token)
            setDash(d as ApiDashboard)
            setAlerts((d as ApiDashboard).notifications || [])
          }catch{}
        } else {
          setOnboardingStep(3)
          if(token){ void api.setOnboarding(token,{ completed:false, step:3 }, { silent: true }).catch(()=>{}) }
          try{
            const { dashboard: d } = await api.dashboard(token)
            setDash(d as ApiDashboard)
          }catch{}
        }
      } else {
        setBinanceError(friendlyBinanceError(data?.error||`Transfer failed (${res.status})`))
        setBinanceInstruction(data?.hint || data?.instruction || "")
      }
    } catch(err){
      setBinanceError(friendlyBinanceError((err as Error)?.message || "Transfer failed"))
    } finally { setBinanceValidating(false) }
  }

  const handleSkipBinance=()=>{
    setDetectedMode(null)
    setBinanceError("")
    setBinanceInstruction("")
    setOnboardingStep(3)
    if(token){ void api.setOnboarding(token,{ completed:false, step:3 }, { silent: true }).catch(()=>{}) }
  }

  const openBinanceModal=()=>{
    setBinanceError("")
    setBinanceInstruction("")
    setBinanceTransferAvailable(false)
    setShowBinanceModal(true)
  }
  const closeBinanceModal=()=>{
    setShowBinanceModal(false)
    setBinanceError("")
    setBinanceInstruction("")
  }

  const handleSkipTelegram=()=>{
    void (async()=>{
      if(token){ try{ await api.setOnboarding(token,{ completed:true, step:3 }, { silent: true }) }catch(err){ console.error("[onb-skip-tg]",err) } }
    })()
    setOnboardingDone(true)
    setRoute("dashboard")
  }

  const handleOnbContinue=()=>{
    void (async()=>{
      if(!token) return
      try{
        const usable=guardrailConfigs.filter(c=>{ const def=getGuardrailById(c.id); return def && canUseRule(def) })
        await api.bulkGuardrails(token, usable.map(c=>({ guardrail_id:c.id, enabled:c.armed, value:c.value, value2:c.value2 })), { silent: true })
        await api.setOnboarding(token, { completed:false, step:2 }, { silent: true })
      }catch(err){ console.error("[onb-save]",err) }
    })()
    setOnboardingStep(2)
  }

  const handleOnbFinish=()=>{
    void (async()=>{
      if(!token) return
      try{ await api.setOnboarding(token, { completed:true, step:3 }, { silent: true }) }catch(err){ console.error("[onb-finish]",err) }
    })()
    setOnboardingDone(true)
    setRoute("dashboard")
  }




  const handleSaveGuardrail=async(g: GuardrailDef, value: number|string, value2: number|string|undefined, armed: boolean)=>{
    if(!token) return
    if(!canUseRule(g)){ handleUpgrade(); return }
    // Require Binance connection to arm guardrails — read-only enforcement needs live balance
    if(onboardingDone && !dash?.binanceConnected && armed){
      pushToast({ id:"need-binance", title:"Connect Binance to save", detail:"Guardrails need your live balance. Connect a read-only key first.", accent:"amber", persistent:true })
      openBinanceModal()
      return
    }
    setGuardrailConfigs(prev=> prev.map(c=> c.id===g.id ? {...c, value, value2, armed, triggered:false} : c))
    try{
      await api.updateGuardrail(token, g.id, { enabled: armed, value, value2 })
      pushToast({ id:`save-${g.id}`, title:`${g.name} saved`, detail: armed ? "Rule is now armed." : "Rule is off.", accent:"green" })
    }catch(err){
      console.error("[save]",err)
      pushToast({ id:`save-fail-${g.id}`, title:"Couldn't save guardrail", detail:String((err as Error)?.message || err), accent:"red", persistent:true })
    }
  }

  const handleConnectTelegram=async()=>{
    setTelegramError("")
    setTgNotResponding(false)
    try{
      const res=await fetch(`${API_URL}/api/telegram/link-code`,{
        method:"POST",
        headers:{ "Content-Type":"application/json", ...(session?.access_token?{Authorization:`Bearer ${session.access_token}`}:{}) } })
      if(!res.ok){ const data=await res.json().catch(()=>({})); setTelegramError(data?.error||`Couldn't start Telegram setup (${res.status})`); return }
      const data=await res.json()
      if(!data.link){ setTelegramError("Telegram setup could not be started."); return }
      const code=data.code||""
      const deep=data.botUsername?`tg://resolve?domain=${encodeURIComponent(data.botUsername)}&start=${encodeURIComponent(code)}`:null
      const win=window.open(deep||data.link,"_blank")
      if(win){ tgWinRefs.current=[...tgWinRefs.current,win]; setTelegramState("waiting") }
      else { setTelegramError("Popups seem blocked. Allow popups for this site, then try again.") }
    } catch {
      setTelegramError("Couldn't reach the Telegram service. Make sure the backend is running with TELEGRAM_BOT_TOKEN set.")
    }
  }

  useEffect(()=>{
    if(telegramState!=="waiting") return
    let tries=0
    let cancelled=false
    const check=async()=>{
      if(cancelled) return false
      tries+=1
      try{
        const res=await fetch(`${API_URL}/api/telegram/status`,{ headers:{ ...(session?.access_token?{Authorization:`Bearer ${session.access_token}`}:{}) } })
        if(res.ok){ const data=await res.json(); if(data.linked){ for(const w of tgWinRefs.current){ try{ w.close() }catch{} } tgWinRefs.current=[]; setTgNotResponding(false); try{ window.focus(); }catch{}; try{ if(document.hasFocus && !document.hasFocus()) window.focus(); }catch{}; setTelegramState("linked"); pushToast({ id:"tg-linked", title:"Telegram connected", detail:"Alerts will arrive in your chat.", accent:"green" }); return true } }
      } catch {}
      if(tries>=80){ if(!cancelled){ setTelegramState("idle"); setTelegramError("Didn't see your connection. Make sure you pressed Start in the Telegram chat, then try again.") } return true }
      return false
    }
    const id=setInterval(()=>{ void check(); },2500)
    const onVisible=()=>{ if(document.visibilityState==='visible' && telegramState==="waiting"){ void check(); try{ window.focus(); }catch{} } }
    const onFocus=()=>{ if(telegramState==="waiting"){ void check(); } }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("focus", onFocus)
    void check()
    return ()=>{ cancelled=true; clearInterval(id); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("focus", onFocus) }
  },[telegramState, session?.access_token])

  useEffect(()=>{
    if(telegramState!=="waiting") return
    let appOpened=false
    const onVis=()=>{ if(document.hidden){ appOpened=true } }
    document.addEventListener("visibilitychange", onVis)
    const t=setTimeout(()=>{
      document.removeEventListener("visibilitychange", onVis)
      if(appOpened) return
      for(const w of tgWinRefs.current){ try{ w.close() }catch{} }
      tgWinRefs.current=[]
      setTgNotResponding(true)
    },3000)
    return ()=>{ document.removeEventListener("visibilitychange", onVis); clearTimeout(t) }
  },[telegramState])

  // Cross-device sync: if Telegram was linked on another device (phone), laptop must learn instantly
  // Fetch status on mount, on visibility/focus, periodic while visible, and via Realtime on telegram_links
  useEffect(()=>{
    if(!user || !session?.access_token) return
    let cancelled=false
    const fetchStatus = async () => {
      if (cancelled) return
      try {
        const res = await fetch(`${API_URL}/api/telegram/status`, { headers:{ ...(session?.access_token?{Authorization:`Bearer ${session.access_token}`}:{}) } })
        if (!res.ok) return
        const data = await res.json()
        if (cancelled) return
        setTelegramState(prev=>{
          if (data.linked && prev !== 'linked') return 'linked'
          if (!data.linked && prev === 'linked') return 'idle'
          return prev
        })
      } catch {}
    }
    void fetchStatus()
    const id = setInterval(()=>{
      if (document.hidden) return
      void fetchStatus()
    }, 15000)
    const onVis = () => { if (document.visibilityState === 'visible') void fetchStatus() }
    const onFocus = () => void fetchStatus()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', onFocus)
    let channel:any=null
    try {
      if (supabase && user.id) {
        channel = (supabase as any).channel(`tg-${user.id}`)
          .on('postgres_changes', { event:'*', schema:'public', table:'telegram_links', filter:`user_id=eq.${user.id}` }, () => void fetchStatus())
          .subscribe()
      }
    } catch {}
    return ()=>{
      cancelled=true
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', onFocus)
      try { if(channel && supabase) (supabase as any).removeChannel(channel) } catch {}
    }
  },[user, session?.access_token])

  // Hardened gate: if user was deleted/revoked, AuthContext clears user → parent ProtectedRoute redirects to /login.
  // But as fail-safe inside MainApp, never render onboarding when unauthenticated — always prefer /login.
  if(!user || !session) return null

  // While /api/me is validating, show a deterministic loading shell instead of flashing onboarding.
  if(!meReady){
    return (
      <div className="min-h-screen bg-[#0A0A0A] grid place-items-center"><div className="flex flex-col items-center gap-3"><div className="w-8 h-8 border-2 border-[#1E1E1E] border-t-[#EDEDED] rounded-full animate-spin"/><p className="text-white/60 text-sm">Loading your workspace…</p></div></div>
    )
  }

  if(route==="onboarding" || !onboardingDone){
    const totalSteps=3
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-[#EDEDED]" style={{fontFamily:"Instrument Sans, sans-serif"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Instrument+Sans:wght@400;500;600&display=swap'); .font-mono{font-family:"JetBrains Mono", ui-monospace, SFMono-Regular, monospace !important} ::-webkit-scrollbar{width:6px;height:6px} ::-webkit-scrollbar-thumb{background:#1E1E1E;border-radius:999px} @keyframes shimmer{100%{transform:translateX(100%)}} @keyframes draw{from{stroke-dashoffset:2000}to{stroke-dashoffset:0}}`}</style>
      <div className="flex min-h-screen">
        <div className="flex-1 flex flex-col min-w-0 pb-[84px] lg:pb-0">
          <div className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-[#1E1E1E] bg-[#0F0F0F]/85 backdrop-blur-2xl px-4 lg:px-6">
            <div className="hidden lg:flex items-center gap-2.5"><Logo size="landing" gap="gap-1" /></div>
            <div className="lg:hidden flex items-center gap-2.5"><Logo size="small" gap="gap-1" /></div>
            <div className="flex items-center gap-3"><div className="flex items-center gap-2 rounded-full border border-[#1E1E1E] bg-[#141414] px-3.5 py-1.5"><span className="h-2 w-2 rounded-full bg-[#5A5A5A]" /><span className="text-[12px] text-[#7A7A7A] font-medium">Setup</span></div><AvatarIcon /></div>
          </div>
          <div className="flex-1 overflow-y-auto bg-[#0A0A0A]">
            <div className="max-w-[920px] mx-auto p-4 lg:p-6">
              <div className="mb-6 flex flex-col items-center text-center">
                <div className="text-[18px] font-semibold tracking-tight text-[#EDEDED] leading-snug">{STEP_TITLES[onboardingStep-1]}</div>
                <div className="mt-1 text-[13px] leading-relaxed text-[#8A8A8A] max-w-[520px]">{STEP_SUBTITLES[onboardingStep-1]}</div>
              </div>
                <div className="relative mb-6 max-w-[420px] mx-auto">
                  <div className="absolute left-[16.67%] right-[16.67%] top-[14px] h-[2px] rounded-full bg-[#1E1E1E]" />
                  <div className="absolute left-[16.67%] top-[14px] h-[2px] rounded-full bg-[#ffb000] transition-all duration-500" style={{width:`calc(66.67% * ${(onboardingStep-1)/(totalSteps-1)})`}} />
                  <div className="relative grid grid-cols-3">
                    {STEP_LABELS.map((label,i)=>{ const step=i+1; const done=onboardingStep>step; const active=onboardingStep===step; return (
                      <div key={step} className="flex flex-col items-center gap-1.5">
                        <div className={`h-[30px] w-[30px] grid place-items-center rounded-full border transition-all ${done?"bg-[#ffb000] border-[#ffb000] text-[#0A0A0A]":active?"bg-[#EDEDED] border-[#EDEDED] text-[#0A0A0A] shadow-[0_0_0_4px_rgba(237,237,237,0.07)]":"bg-[#121212] border-[#262626] text-[#4A4A4A]"}`}>{done?<Check size={13} strokeWidth={3}/>:<span className="text-[11px] font-mono font-medium">{step}</span>}</div>
                        <span className={`hidden sm:block text-[10px] font-mono uppercase tracking-widest leading-none ${active?"text-[#EDEDED]":done?"text-[#7A7A7A]":"text-[#3A3A3A]"}`}>{label}</span>
                      </div>
                    )})}
                  </div>
                </div>
          <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] overflow-hidden shadow-[0_16px_64px_rgba(0,0,0,0.4)]">

            {onboardingStep===1 && (
              <div className="p-8 lg:p-10"><div className="grid gap-2.5">{HABITS.map(h=>{ const active=habitId===h.id; return <button key={h.id} onClick={()=>setHabitId(h.id)} className={`text-left rounded-[14px] border p-4.5 flex items-center justify-between ${active?"border-[#EDEDED] bg-[#1A1A1A]":"border-[#1E1E1E] bg-[#141414] hover:bg-[#171717]"}`}><div><div className="text-[14px] font-medium text-[#EDEDED]">{h.label}</div><div className="text-[11px] font-mono text-[#6A6A6A] mt-1">{h.desc}</div></div>{active ? <div className="h-5 w-5 grid place-items-center rounded-full bg-[#EDEDED] text-[#0A0A0A]"><Check size={12}/></div> : <ChevronRight size={16} className="text-[#3A3A3A]" />}</button>})}</div>
                <div className="mt-8 flex justify-end"><StepButton onClick={handleOnbContinue} className="rounded-[12px] bg-[#EDEDED] px-6 py-3 text-[14px] font-medium text-[#0A0A0A]">Continue</StepButton></div>
              </div>
            )}

            {onboardingStep===2 && (
              <div className="p-8 lg:p-10"><div className="grid gap-6">
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#0F0F0F] p-6">
                    <div className="flex items-center gap-2">
                      <span className="h-6 w-6 grid place-items-center rounded-full bg-[#1A1508] border border-[#332A10] text-[#ffb000]"><Info size={12}/></span>
                      <span className="text-[11px] font-mono uppercase tracking-wide font-medium text-[#E8C85A]">Important</span>
                      <span className="ml-auto text-[11px] font-mono text-[#5A5A5A]">Ed25519 • Self-generated</span>
                    </div>
                    <div className="mt-4">
                      <div className="text-[13px] font-medium text-[#EDEDED]">Public Key</div>
                      <div className="text-[11px] text-[#6A6A6A] mt-1">Generated locally. Private key never leaves this device.</div>
                    </div>
                    <div className="mt-5 flex gap-3">
                      <div className="flex-1 min-w-0 rounded-[12px] border border-[#232323] bg-[#0A0A0A] px-4 py-3.5 flex items-center gap-3">
                        <KeyRound size={14} className="text-[#5A5A5A] shrink-0"/>
                        {generatingKey ? (
                          <span className="text-[11px] font-mono text-[#5A5A5A]">Generating…</span>
                        ) : showPublicKey ? (
                          <span className="flex-1 font-mono text-[10px] leading-relaxed text-[#B8B8B8] break-all line-clamp-3">{publicKeyPem || "—"}</span>
                        ) : (
                          <span className="flex-1 font-mono text-[13px] tracking-[0.3em] text-[#5A5A5A] truncate select-none">••••••••••••••••••••••••••••••••••••••</span>
                        )}
                        {publicKeyPem && !generatingKey && (
                          <button onClick={()=> setShowPublicKey(v=>!v)} className="shrink-0 h-7 w-7 grid place-items-center rounded-[8px] bg-[#1A1A1A] border border-[#232323] text-[#6A6A6A] hover:text-[#EDEDED] transition-colors" title={showPublicKey ? "Hide key" : "Reveal key"}>
                            {showPublicKey ? <EyeOff size={12}/> : <Eye size={12}/>}
                          </button>
                        )}
                      </div>
                      <button onClick={()=>{ navigator.clipboard?.writeText(publicKeyPem); pushToast({ id:"pub-copied", title:"Copied", detail:"Public key copied — paste it in Binance.", accent:"green" }) }} disabled={!publicKeyPem || generatingKey} className="shrink-0 inline-flex items-center gap-2 rounded-[12px] bg-[#EDEDED] px-6 py-3.5 text-[13px] font-medium text-[#0A0A0A] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">
                        <Copy size={14}/> Copy
                      </button>
                    </div>
                    <div className="mt-3 flex items-start gap-2 rounded-[10px] bg-[#141414] border border-[#1E1E1E] px-3 py-2.5">
                      <Shield size={12} className="text-[#6A6A6A] shrink-0 mt-0.5"/>
                      <span className="text-[11px] leading-relaxed text-[#8A8A8A]">Hidden for clarity. <span className="text-[#EDEDED]">Copy</span> pastes the exact key with correct format.</span>
                    </div>
                  </div>

                  <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] p-5">
                    <div className="text-[11px] font-mono uppercase tracking-wide text-[#7A7A7A]">How to get your Binance API Key</div>
                    <div className="mt-4 grid gap-4">
                      <div className="flex gap-3">
                        <span className="h-7 w-7 shrink-0 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[11px] font-mono font-bold text-[#ffb000]">1</span>
                        <div>
                          <div className="text-[13px] font-medium text-[#EDEDED]">Create API key</div>
                          <div className="text-[12px] leading-relaxed text-[#8A8A8A] mt-1">Binance → <span className="text-[#EDEDED]">API Management</span> → <span className="text-[#EDEDED]">Create API</span> → Choose <span className="text-[#EDEDED]">Self-generated</span> — no IP needed.</div>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <span className="h-7 w-7 shrink-0 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[11px] font-mono font-bold text-[#ffb000]">2</span>
                        <div>
                          <div className="text-[13px] font-medium text-[#EDEDED]">Paste Public Key & enable permissions</div>
                          <div className="text-[12px] leading-relaxed text-[#8A8A8A] mt-1">Paste the key above into Binance's <span className="text-[#EDEDED]">Public Key</span> field, then enable <span className="text-[#EDEDED]">Reading</span> + <span className="text-[#EDEDED]">Futures</span>. Keep <span className="text-[#EDEDED]">Enable Trading</span> OFF — we are read-only.</div>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <span className="h-7 w-7 shrink-0 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[11px] font-mono font-bold text-[#ffb000]">3</span>
                        <div>
                          <div className="text-[13px] font-medium text-[#EDEDED]">Copy API Key back here</div>
                          <div className="text-[12px] leading-relaxed text-[#8A8A8A] mt-1">Binance will show your <span className="text-[#EDEDED]">API Key</span>. Paste it below. We auto-detect <span className="text-[#EDEDED]">Live</span> vs <span className="text-[#EDEDED]">Demo</span> and verify Futures is enabled.</div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-[#1A1A1A] border border-[#1E1E1E] px-3 py-2.5">
                      <Info size={14} className="text-[#6A6A6A] shrink-0" />
                      <span className="text-[11px] leading-relaxed text-[#8A8A8A]"><span className="text-[#EDEDED]">Demo?</span> Use <span className="text-[#EDEDED]">demo.binance.com</span> — same steps, simulated funds. Testnet keys are treated as Demo.</span>
                    </div>
                  </div>

                  <div><label className="text-[11px] font-mono uppercase tracking-wide text-[#7A7A7A]">API Key</label><input value={binanceKey} onChange={e=>{ setBinanceKey(e.target.value); setDetectedMode(null); setBinanceError(""); setBinanceInstruction(""); setBinanceTransferAvailable(false); }} placeholder="Paste your API key from Binance" autoComplete="off" spellCheck={false} className="mt-2.5 w-full rounded-[12px] border border-[#222] bg-[#151515] px-4 py-3.5 text-[14px] font-mono text-[#EDEDED] outline-none focus:border-[#2A2A2A] placeholder:text-[11px] placeholder:text-[#4A4A4A]" /></div>
                  {detectedMode && <div className="flex items-center gap-2"><span className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2.5 py-1.5 rounded-full border ${detectedMode==='live'?"bg-[#1A1508] border-[#332A10] text-[#ffb000]":"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]"}`}><span className={`h-1.5 w-1.5 rounded-full ${detectedMode==='live'?"bg-[#ffb000]":"bg-[#A8D8A0]"}`} />{detectedMode==='live'?"Live • Binance Futures":"Demo • Simulated"}</span><span className="text-[11px] font-mono text-[#6A6A6A]">Auto-detected • {detectedMode==='live'?"Real account":"Demo funds"}</span></div>}
                  <label className="flex gap-3.5 items-start rounded-[12px] border border-[#1E1E1E] bg-[#141414] p-4 cursor-pointer"><input type="checkbox" checked={consent1} onChange={e=>setConsent1(e.target.checked)} className="mt-1 h-[18px] w-[18px] rounded accent-[#ffb000] cursor-pointer" /><span className="text-[13px] leading-relaxed text-[#9A9A9A]">I understand this key is read-only and TradenceLab cannot trade or withdraw.</span></label>
                  <label className="flex gap-3.5 items-start rounded-[12px] border border-[#1E1E1E] bg-[#141414] p-4 cursor-pointer"><input type="checkbox" checked={consent2} onChange={e=>setConsent2(e.target.checked)} className="mt-1 h-[18px] w-[18px] rounded accent-[#ffb000] cursor-pointer" /><span className="text-[13px] leading-relaxed text-[#9A9A9A]">I can revoke this key anytime in Binance.</span></label>
                </div>
                <div className="mt-6">{binanceError && <div className="rounded-[14px] border border-[#2A1A1A] bg-[#1A1212] p-4.5"><div className="flex items-start gap-2.5"><AlertCircle size={16} className="text-[#E08A8A] shrink-0 mt-0.5"/><div className="flex-1 min-w-0"><div className="text-[13px] leading-relaxed text-[#E08A8A]">{binanceError}</div>{binanceInstruction && <div className="mt-2 text-[12px] leading-relaxed text-[#E8C85A] bg-[#1A1508] border border-[#332A10] rounded-[10px] px-3 py-2">{binanceInstruction}</div>}{binanceTransferAvailable && <div className="mt-3 flex flex-col gap-2"><div className="text-[12px] leading-relaxed text-[#9A6A6A]">This Binance Futures key is already linked to another TradenceLab account (strict 1:1 — prevents PnL leakage & listenKey thrash). If this is yours, transfer ownership — we verify via your secret and disconnect the old link.</div><button disabled={binanceValidating} onClick={handleTransferBinance} className="self-start inline-flex items-center gap-2 rounded-[10px] bg-[#EDEDED] px-4 py-2 text-[12px] font-medium text-[#0A0A0A] hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"><Shield size={12}/> Transfer to this account {binanceValidating && <LoaderMorphing size={10} color="#0A0A0A"/>}</button></div>}</div></div>{detectedMode && <div className="mt-3 text-[11px] font-mono text-[#6A6A6A]">Detected: <span className="text-[#EDEDED]">{detectedMode}</span> • {detectedMode==='live'?"Monitoring real futures balance":"Monitoring demo balance"} • {detectedMode==='demo'?"Testnet is treated as Demo":""}</div>}</div>}</div>
                <div className="mt-8 flex items-center justify-between"><button onClick={()=>setOnboardingStep(1)} className="flex items-center gap-1.5 text-[14px] text-[#7A7A7A]"><ChevronLeft size={14}/> Back</button><div className="flex items-center gap-3"><button onClick={handleSkipBinance} className="text-[13px] font-medium text-[#7A7A7A] hover:text-[#EDEDED] transition-colors">Skip for now</button><button disabled={!consent1||!consent2||!binanceKey||!binanceSecret||binanceValidating} onClick={handleValidateBinance} className="flex items-center gap-2 rounded-[12px] bg-[#EDEDED] px-6 py-3 text-[14px] font-medium text-[#0A0A0A] disabled:opacity-40"><span>Validate key</span>{binanceValidating ? <LoaderMorphing size={12} color="#0A0A0A" /> : <ChevronRight size={16}/>}</button></div></div>
              </div>
            )}

{onboardingStep===3 && <div className="p-8 lg:p-10"><div className="rounded-[14px] border border-[#1E1E1E] bg-[#0F0F0F] p-5 flex items-center gap-4"><img src="/telegram.svg" alt="Telegram" className="h-12 w-12 shrink-0" draggable={false} /><div><div className="text-[14px] font-medium text-[#EDEDED]">Telegram alerts</div><div className="text-[11px] font-mono text-[#6A6A6A] mt-0.5">Instant notifications when a guardrail triggers</div></div><span className={`ml-auto text-[11px] font-mono font-medium px-2.5 py-1 rounded-full border shrink-0 ${telegramState==="linked"?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#1A1A1A] border-[#222] text-[#6A6A6A]"}`}>{telegramState==="linked"?"Connected":"Not connected"}</span></div>{telegramState!=="linked"? <><div className="mt-6 rounded-[14px] border border-[#1E1E1E] bg-[#141414] p-5"><div className="text-[11px] font-mono uppercase tracking-wide text-[#7A7A7A]">How to connect</div><ol className="mt-3 space-y-2.5"><li className="flex gap-3 text-[13px] text-[#9A9A9A]"><span className="h-5 w-5 shrink-0 grid place-items-center rounded-full border border-[#262626] bg-[#1A1A1A] text-[10px] font-mono font-medium text-[#ffb000]">0</span><span>Install Telegram if needed — <a href="https://telegram.org" target="_blank" rel="noopener" className="text-[#7EC8F0] underline underline-offset-2">telegram.org</a> · <a href="https://apps.apple.com/app/telegram-messenger/id686449807" target="_blank" rel="noopener" className="text-[#7EC8F0] underline underline-offset-2">App Store</a> · <a href="https://play.google.com/store/apps/details?id=org.telegram.messenger" target="_blank" rel="noopener" className="text-[#7EC8F0] underline underline-offset-2">Play Store</a></span></li><li className="flex gap-3 text-[13px] text-[#9A9A9A]"><span className="h-5 w-5 shrink-0 grid place-items-center rounded-full border border-[#262626] bg-[#1A1A1A] text-[10px] font-mono font-medium text-[#ffb000]">1</span>Tap the button below — it opens our bot in Telegram</li><li className="flex gap-3 text-[13px] text-[#9A9A9A]"><span className="h-5 w-5 shrink-0 grid place-items-center rounded-full border border-[#262626] bg-[#1A1A1A] text-[10px] font-mono font-medium text-[#ffb000]">2</span>Press <span className="px-1.5 py-0.5 rounded-[6px] bg-[#1E1E1E] text-[#EDEDED] text-[11px] font-medium">Start</span> in the chat</li><li className="flex gap-3 text-[13px] text-[#9A9A9A]"><span className="h-5 w-5 shrink-0 grid place-items-center rounded-full border border-[#262626] bg-[#1A1A1A] text-[10px] font-mono font-medium text-[#ffb000]">3</span>Return here — it connects automatically within a few seconds. We'll bring you back.</li></ol></div>{telegramError && <div className="mt-4 rounded-[12px] border border-[#2A1A1A] bg-[#1A1212] p-3.5 text-[12.5px] leading-relaxed text-[#E08A8A]">{telegramError}</div>}<div className="mt-6"><button disabled={telegramState==="waiting"} onClick={handleConnectTelegram} className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#EDEDED] py-3.5 text-[14px] font-medium text-[#0A0A0A] disabled:opacity-60"><span>{telegramState==="waiting"?"Waiting for connection…":"Open Telegram to connect"}</span>{telegramState==="waiting"?<LoaderMorphing size={12} color="#0A0A0A" />:<Send size={15} />}</button></div>{tgNotResponding && <div className="mt-3 rounded-[12px] border border-[#2A1A1A] bg-[#1A1212] p-4"><div className="text-[12.5px] font-medium text-[#E08A8A]">Telegram is not responding</div><div className="mt-1 text-[12px] leading-relaxed text-[#9A6A6A]">We could not detect Telegram on this device. You can connect anytime from your phone.</div></div>}</> : <div className="mt-6 rounded-[14px] bg-[#111A11] border border-[#1E2A1E] p-4 text-[13px] text-[#A8D8A0]">✓ Connected. You'll get instant alerts here when a guardrail triggers.</div>}<div className="mt-8 flex items-center justify-between"><button onClick={()=>setOnboardingStep(2)} className="flex items-center gap-1.5 text-[14px] text-[#7A7A7A]"><ChevronLeft size={14}/> Back</button><div className="flex items-center gap-3"><button onClick={handleSkipTelegram} className="text-[13px] font-medium text-[#7A7A7A] hover:text-[#EDEDED] transition-colors">Skip for now</button><StepButton disabled={!(telegramState==="linked"||tgNotResponding)} onClick={handleOnbFinish} className="rounded-[12px] bg-[#EDEDED] px-6 py-3 text-[14px] font-medium text-[#0A0A0A]">Continue</StepButton></div></div></div>}
          </div>
            </div>
          </div>
        </div>
      </div>

    </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#EDEDED]" style={{fontFamily:"Instrument Sans, sans-serif"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Instrument+Sans:wght@400;500;600&display=swap'); .font-mono{font-family:"JetBrains Mono", ui-monospace, SFMono-Regular, monospace !important} ::-webkit-scrollbar{width:6px;height:6px} ::-webkit-scrollbar-thumb{background:#1E1E1E;border-radius:999px} @keyframes shimmer{100%{transform:translateX(100%)}} @keyframes draw{from{stroke-dashoffset:2000}to{stroke-dashoffset:0}}`}</style>
      <div className="flex min-h-screen">
        {/* Sidebar — desktop, expanded by default, collapsible to 72px icon-only (a11y, 44px targets) */}
        <nav aria-label="Primary" className={`hidden lg:flex flex-col border-r border-[#1E1E1E] bg-[#0F0F0F] shrink-0 h-screen sticky top-0 transition-all duration-200 ${sidebarCollapsed ? "w-[72px]" : "w-[280px]"}`}>
          <div className={`h-[60px] flex items-center border-b border-[#1E1E1E] shrink-0 ${sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"}`}>
            <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "gap-2"}`}>
              {sidebarCollapsed ? <LogoIcon className="h-6 w-auto" /> : <Logo size="landing" gap="gap-1" />}
            </div>
            {!sidebarCollapsed && (
              <button
                onClick={()=> setSidebarCollapsed(true)}
                aria-label="Collapse sidebar"
                className="h-9 w-9 grid place-items-center rounded-[10px] border border-[#1E1E1E] bg-[#141414] text-[#7A7A7A] hover:text-[#EDEDED] hover:border-[#262626] hover:bg-[#1A1A1A] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50"
              >
                <ChevronLeft size={16}/>
              </button>
            )}
          </div>
          <div className={`flex-1 overflow-y-auto py-3 ${sidebarCollapsed ? "px-2 space-y-1.5" : "p-3 space-y-1"}`}>
            {NAV_ITEMS.filter(i=>i.id!=="settings").map(item=>{
              const active=route===item.id
              const Icon=item.icon as any
              if(sidebarCollapsed){
                return (
                  <button
                    key={item.id}
                    onClick={()=> handleNav(item.id)}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    title={item.label}
                    className={`group relative w-full h-11 grid place-items-center rounded-[12px] border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 ${active ? "bg-[#1A1A1A] border-[#262626] text-[#EDEDED] shadow-sm" : "border-transparent text-[#7A7A7A] hover:bg-[#141414] hover:text-[#EDEDED] hover:border-[#1E1E1E]"}`}
                  >
                    <Icon size={18} />
                    {active && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#ffb000]" />}
                    <span className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-[8px] border border-[#1E1E1E] bg-[#1A1A1A] px-2.5 py-1.5 text-[12px] font-medium text-[#EDEDED] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity shadow-lg z-10">{item.label}</span>
                  </button>
                )
              }
              return (
                <button
                  key={item.id}
                  onClick={()=> handleNav(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`w-full group flex items-center justify-between rounded-[12px] px-3.5 py-[11px] min-h-[44px] border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 ${active ? "bg-[#1A1A1A] border-[#262626] text-[#EDEDED]" : "border-transparent text-[#7A7A7A] hover:bg-[#141414] hover:text-[#EDEDED] hover:border-[#1E1E1E]"}`}
                >
                  <span className="flex items-center gap-3"><Icon size={16}/><span className="text-[13px] capitalize">{item.label}</span></span>
                  <ChevronRight size={14} className={`transition-transform ${active ? "text-[#4A4A4A]" : "text-[#3A3A3A] group-hover:text-[#6A6A6A]"}`} />
                </button>
              )
            })}
          </div>
          {/* Pinned bottom — expand (when collapsed, icon only, no bg) + Settings (always visible without scroll) */}
          <div className={`shrink-0 border-t border-[#1E1E1E] bg-[#0F0F0F] ${sidebarCollapsed ? "p-2 space-y-1" : "p-3"}`}>
            {sidebarCollapsed && (
              <button
                onClick={()=> setSidebarCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="group relative w-full h-7 grid place-items-center rounded-[8px] text-[#5A5A5A] hover:text-[#EDEDED] transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ffb000]/40"
              >
                <ChevronRight size={14}/>
              </button>
            )}
            {sidebarCollapsed ? (
              <button
                onClick={()=> handleNav("settings")}
                aria-label="Settings"
                aria-current={route==="settings" ? "page" : undefined}
                title="Settings"
                className={`group relative w-full h-11 grid place-items-center rounded-[12px] border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 ${route==="settings" ? "bg-[#1A1A1A] border-[#262626] text-[#EDEDED]" : "border-transparent text-[#7A7A7A] hover:bg-[#141414] hover:text-[#EDEDED] hover:border-[#1E1E1E]"}`}
              >
                <SettingsIcon size={18} />
                <span className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-[8px] border border-[#1E1E1E] bg-[#1A1A1A] px-2.5 py-1.5 text-[12px] font-medium text-[#EDEDED] opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10">Settings</span>
              </button>
            ) : (
              <button
                onClick={()=> handleNav("settings")}
                aria-current={route==="settings" ? "page" : undefined}
                className={`w-full group flex items-center justify-between rounded-[12px] px-3.5 py-[11px] min-h-[44px] border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 ${route==="settings" ? "bg-[#1A1A1A] border-[#262626] text-[#EDEDED]" : "border-transparent text-[#7A7A7A] hover:bg-[#141414] hover:text-[#EDEDED] hover:border-[#1E1E1E]"}`}
              >
                <span className="flex items-center gap-3"><SettingsIcon size={16}/><span className="text-[13px]">Settings</span></span>
                <ChevronRight size={14} className={route==="settings" ? "text-[#4A4A4A]" : "text-[#3A3A3A] group-hover:text-[#6A6A6A]"} />
              </button>
            )}
          </div>
        </nav>
        <div className="flex-1 flex flex-col min-w-0">
          <div className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-[#1E1E1E] bg-[#0F0F0F]/85 backdrop-blur-2xl px-4 lg:px-6 relative">
            <div className="flex items-center gap-2.5 shrink-0">
              <button onClick={()=>setMenuOpen(true)} className="lg:hidden h-9 w-9 grid place-items-center rounded-full border border-[#1E1E1E] bg-[#141414] text-[#7A7A7A] hover:text-[#EDEDED] transition-colors"><Menu size={18}/></button>
              <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono text-[#5A5A5A]"><span>Home</span><ChevronRight size={12}/><span className="text-[#EDEDED] capitalize">{route}</span></div>
              <div className="lg:hidden flex items-center gap-2.5"><Logo size="small" gap="gap-1" /></div>
            </div>
            {/* Center — cooldown only (breadcrumb back to left) */}
            <div className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center justify-center">
              <AnimatePresence>
                {cooldownActive && (
                  <motion.div
                    key="cooldown"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="flex items-center gap-2.5 bg-[#1A1508] border border-[#332A10] rounded-full pl-3 pr-1.5 py-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.35)]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#ffb000] animate-pulse shadow-[0_0_8px_rgba(255,176,0,0.5)]" />
                    <span className="text-[11px] font-mono uppercase tracking-wide text-[#E8C85A]">Cooldown</span>
                    <div className="w-[108px] sm:w-[128px]">
                      <SegmentedProgress value={Math.round((cooldownSec / Math.max(1, cooldownTotal)) * 100)} segments={12} showPercentage={false} showDemo={false} filledClassName="bg-[#ffb000]" className="gap-1 !py-0" />
                    </div>
                    <span className="text-[12px] font-mono font-medium text-[#EDEDED] tabular-nums min-w-[46px] text-right inline-flex items-center justify-end overflow-hidden">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={cooldownSec}
                          initial={{ y: 10, opacity: 0, rotateX: -20 }}
                          animate={{ y: 0, opacity: 1, rotateX: 0 }}
                          exit={{ y: -10, opacity: 0, rotateX: 20 }}
                          transition={{ duration: 0.22, ease: [0.34, 1.56, 0.64, 1] }}
                          className="inline-block"
                          style={{ transformOrigin: "center" }}
                        >
                          {fmtCd(cooldownSec)}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                    <button onClick={endCooldown} aria-label="End cooldown early" title="End early — I'm calm" className="ml-0.5 h-6 w-6 grid place-items-center rounded-full bg-[#241A00] border border-[#332A10] text-[#8A6A00] hover:text-[#ffb000] hover:border-[#4A3200] hover:bg-[#2A1F00] transition-colors cursor-pointer">
                      <X size={10} strokeWidth={2.5} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {/* Mobile cooldown — show below topbar when active (compact) */}
            <AnimatePresence>
              {cooldownActive && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="md:hidden absolute left-1/2 -translate-x-1/2 top-[62px] flex items-center gap-2 bg-[#1A1508] border border-[#332A10] rounded-full pl-2.5 pr-1 py-1 shadow-lg z-10">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ffb000] animate-pulse" />
                  <div className="w-[72px]"><SegmentedProgress value={Math.round((cooldownSec / Math.max(1, cooldownTotal)) * 100)} segments={8} showPercentage={false} showDemo={false} filledClassName="bg-[#ffb000]" className="gap-0.5 !py-0" /></div>
                  <span className="text-[11px] font-mono font-medium text-[#EDEDED] tabular-nums min-w-[40px] text-right">{fmtCd(cooldownSec)}</span>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Connect / Status — moved from card for cleaner layout; same icon/color */}
              {!isLoading && (
                !dash?.binanceConnected ? (
                  <button onClick={openBinanceModal} className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-[#ffb000] hover:text-[#ffd000] transition-colors cursor-pointer whitespace-nowrap">
                    Connect <ChevronRight size={12} />
                  </button>
                ) : (
                  <button onClick={openBinanceModal} className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2.5 py-1 rounded-full border whitespace-nowrap hover:opacity-90 transition-opacity ${dash?.binanceMode==='demo' ? 'bg-[#1A1508] border-[#332A10] text-[#E8C85A]' : 'bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dash?.binanceMode==='demo' ? 'bg-[#E8C85A]' : 'bg-[#A8D8A0] animate-pulse'}`} />
                    Status: {dash?.binanceMode==='demo' ? 'Mock' : 'Live'}
                  </button>
                )
              )}
              <button className="h-9 w-9 grid place-items-center rounded-full border border-[#1E1E1E] bg-[#141414] text-[#7A7A7A]"><Bell size={16}/></button><UserMenu email={user?.email||""} name={user?.user_metadata?.full_name} active={cooldownActive} onEnd={endCooldown} onProfile={()=>handleNav("profile")} onBilling={handleOpenBilling} onSignOut={handleSignOut} /></div>
          </div>
          <div className="flex-1 overflow-y-auto bg-[#0A0A0A]">
            {isLoading ? (
              <div className="p-6 max-w-[1280px] mx-auto space-y-4"><div className="grid grid-cols-1 md:grid-cols-3 gap-4"><Skeleton className="h-[144px] rounded-[16px]"/><Skeleton className="h-[144px] rounded-[16px]"/><Skeleton className="h-[144px] rounded-[16px]"/></div><Skeleton className="h-[400px] rounded-[16px]"/></div>
            ) : route==="dashboard" ? (
              <div className="p-4 lg:p-6 max-w-[1280px] mx-auto space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-[20px] border border-[#1E1E1E] bg-[#141414] p-5 sm:p-6 flex flex-col justify-between min-h-[132px]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Futures Wallet</span>
                          <span title="Futures wallet only — spot & funding not counted. Guardrails use this number (wallet + uPnL). Renamed to avoid friction of extra spot permission." className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#222] bg-[#1A1A1A] text-[#5A5A5A] hover:text-[#8A8A8A] hover:border-[#2A2A2A] transition-colors cursor-help"><Info size={10} /></span>
                        </div>
                        {/* Clean: always a number — $0.00 when empty (no “—”), live futures equity when connected */}
                        <div className="mt-3 text-[28px] font-mono font-medium tracking-tight leading-none truncate text-[#EDEDED]">{currencySymbol()}{balanceReal.toFixed(2)}</div>
                        <div className="mt-1 text-[10px] font-mono text-[#5A5A5A] leading-none">wallet + uPnL • spot not counted</div>
                      </div>
                      <div className="h-9 w-9 shrink-0 grid place-items-center rounded-[12px] bg-[#1A1A1A] border border-[#222] text-[#6A6A6A]"><TrendingUp size={16}/></div>
                    </div>
                    <div className={`mt-4 flex items-center gap-2 min-w-0 ${dash?.binanceConnected ? "" : "justify-center"}`}>
                      <span className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2.5 py-1 rounded-full border shrink-0 ${dash?.binanceConnected ? (dash?.binanceMode==='demo' ? 'bg-[#1A1508] border-[#332A10] text-[#E8C85A]' : 'bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]') : 'bg-[#1A1A1A] border-[#1E1E1E] text-[#6A6A6A]'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dash?.binanceConnected ? (dash?.binanceMode==='demo' ? 'bg-[#E8C85A]' : 'bg-[#A8D8A0] animate-pulse') : 'bg-[#5A5A5A]'}`} />
                        {dash?.binanceConnected ? (dash?.binanceMode==='demo' ? 'Demo' : 'Live') : 'Not connected'}
                      </span>
                      {dash?.binanceConnected && (
                        <span className="text-[11px] font-mono text-[#5A5A5A] truncate min-w-0">{dash.lastMessageAt ? `Updated ${fmtTime(new Date(dash.lastMessageAt).toISOString())}` : 'Syncing…'}</span>
                      )}
                    </div>
                  </div>
                  <div className={`rounded-[20px] border p-5 sm:p-6 flex flex-col justify-between min-h-[132px] ${!l1Armed ? "border-[#332A10] bg-[#1A1508] shadow-[0_0_24px_rgba(255,176,0,0.08)]" : "border-[#1E1E1E] bg-[#141414]"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Today's P&amp;L</div><div className={`mt-3 flex items-center gap-2 text-[28px] font-mono font-medium tracking-tight leading-none truncate ${todayPnlReal>0?"text-[#A8D8A0]":todayPnlReal<0?"text-[#E08A8A]":"text-[#EDEDED]"}`}><span>{todayPnlReal>0?"+":todayPnlReal<0?"-":""}{currencySymbol()}{Math.abs(todayPnlReal).toFixed(2)}</span>{!l1Armed && <span title="warning: no maxloss guard" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1A1508] border border-[#332A10] text-[#ffb000] cursor-help"><AlertCircle size={12} /></span>}</div></div>
                      <div className={`h-9 w-9 shrink-0 grid place-items-center rounded-[12px] border ${todayPnlReal>0?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":todayPnlReal<0?"bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]":"bg-[#1A1A1A] border-[#222] text-[#6A6A6A]"}`}><TrendingDown size={16} className={todayPnlReal>0?"rotate-180":todayPnlReal<0?"":"opacity-60"} /></div>
                    </div>
                    {l1Armed ? (
                      <div className="mt-4 space-y-3">
                        {(()=>{ const lossUsed=todayPnlReal<0?Math.abs(todayPnlReal):0; const pct=Math.min(100, Math.round(lossUsed/Math.max(1,l1Limit)*100)); const approaching=pct>=80&&pct<100; const exceeded=todayPnlReal < -l1Limit; return (
                          <>
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono"><span className="flex items-center gap-1.5 text-[#6A6A6A]">Loss -{currencySymbol()}{l1Limit}</span><span className={`${exceeded?"text-[#E08A8A]":approaching?"text-[#ffb000]":"text-[#6A6A6A]"}`}>{exceeded?"Exceeded":approaching?`${pct}%`:`${pct}%`}</span></div>
                            <div className="h-1.5 rounded-full bg-[#1E1E1E] overflow-hidden"><div className={`h-full rounded-full transition-all duration-500 ${exceeded?"bg-[#E08A8A]":approaching?"bg-[#ffb000]":todayPnlReal<0?"bg-[#E08A8A]":"bg-[#2A2A2A]"}`} style={{width:`${pct}%`}} /></div>
                          </>
                        )})()}
                        {l5Armed ? (
                          <>{(()=>{ const profitUsed=todayPnlReal>0?todayPnlReal:0; const pct=Math.min(100, Math.round(profitUsed/Math.max(1,l5Limit)*100)); const hit=todayPnlReal >= l5Limit; return (
                            <>
                              <div className="flex items-center justify-between gap-2 text-[11px] font-mono"><span className="text-[#6A6A6A]">Target +{currencySymbol()}{l5Limit}</span><span className={`${hit?"text-[#A8D8A0]":"text-[#6A6A6A]"}`}>{hit?"Hit":`${pct}%`}</span></div>
                              <div className="h-1.5 rounded-full bg-[#1E1E1E] overflow-hidden"><div className={`h-full rounded-full transition-all duration-500 ${hit?"bg-[#A8D8A0]":"bg-[#A8D8A0]/70"}`} style={{width:`${pct}%`}} /></div>
                            </>
                          )})()}</>
                        ) : dash?.binanceConnected ? (
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono"><span className="flex items-center gap-1.5 text-[#6A6A6A]">Target <span className="inline-flex items-center rounded-full border border-[#1E1E1E] bg-[#0F0F0F] px-1.5 py-0.5 text-[#5A5A5A]"><InfinityIcon size={11}/></span></span><button onClick={()=> handleNav("guardrails")} className="text-[#6A6A6A] hover:text-[#EDEDED] transition-colors cursor-pointer">Add</button></div>
                        ) : null}
                        <div className="pt-2 flex items-center justify-end"><button onClick={()=> handleNav("guardrails")} className="inline-flex items-center gap-1 text-[11px] font-mono text-[#6A6A6A] hover:text-[#9A9A9A] transition-colors cursor-pointer">Configure <ChevronRight size={12}/></button></div>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono"><span className="text-[#E8C85A]">No limit</span><button onClick={()=> handleNav("guardrails")} className="inline-flex items-center gap-1 text-[#EDEDED] hover:text-white transition-colors cursor-pointer">Configure <ChevronRight size={12}/></button></div>
                        <div className="h-1.5 rounded-full bg-[#1E1E1E]/50 overflow-hidden"><div className="h-full w-0" /></div>
                        {dash?.binanceConnected && !l5Armed ? (
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono"><span className="flex items-center gap-1.5 text-[#6A6A6A]">Target <span className="inline-flex items-center rounded-full border border-[#1E1E1E] bg-[#0F0F0F] px-1.5 py-0.5 text-[#5A5A5A]"><InfinityIcon size={11}/></span></span><button onClick={()=> handleNav("guardrails")} className="text-[#6A6A6A] hover:text-[#EDEDED] transition-colors cursor-pointer">Add</button></div>
                        ) : null}
                      </div>
                    )}
                  </div>
                  <button onClick={()=> handleNav("guardrails")} className="rounded-[20px] border border-[#1E1E1E] bg-[#141414] p-5 sm:p-6 flex flex-col justify-between min-h-[132px] text-left cursor-pointer hover:bg-[#161616] hover:border-[#262626] hover:shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 group">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Guardrails</div><div className="mt-3 flex items-baseline gap-2"><span className="text-[28px] font-mono font-medium text-[#EDEDED] leading-none">{guardArmedCount}</span><span className="text-[13px] font-mono text-[#6A6A6A]">of {GUARDS.length} armed</span></div></div>
                      <div className="h-9 w-9 shrink-0 grid place-items-center rounded-[12px] bg-[#1A1A1A] border border-[#222] text-[#6A6A6A] group-hover:border-[#2A2A2A] group-hover:text-[#EDEDED] transition-colors"><Shield size={16}/></div>
                    </div>
                    <div>
                      <div className="mt-5 flex gap-1.5">{GUARDS.map(gd=>{ const armed=guardArmed(gd); const triggered=guardRules(gd).some(g=>guardrailConfigs.find(c=>c.id===g.id)?.triggered); return <div key={gd.id} title={gd.name} className={`h-1.5 flex-1 rounded-full transition-colors ${triggered?"bg-[#E08A8A]":armed?"bg-[#EDEDED]":"bg-[#1E1E1E] group-hover:bg-[#262626]"}`} />})}</div>
                      <div className="mt-3 flex items-center justify-between gap-2 text-[11px] font-mono"><span className="text-[#5A5A5A] truncate">{dash?.dailyTradeCount ?? 0} trades today • {dash?.openPositions?.length ?? 0} open</span><span className="hidden sm:inline-flex items-center gap-1 text-[#6A6A6A] group-hover:text-[#9A9A9A]">Configure <ChevronRight size={12}/></span></div>
                    </div>
                  </button>
                </div>
                {guardArmedCount===0 && !isLoading && (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-[14px] border border-[#1E1E1E] bg-[#0F0F0F] px-4 py-3.5">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 h-7 w-7 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#262626] text-[#ffb000] shrink-0"><Shield size={13} /></span>
                      <div>
                        <div className="text-[13px] font-medium text-[#EDEDED] leading-snug">
                          "Your habit preset is ready — start when you're ready"
                        </div>
                        <div className="text-[12px] leading-relaxed text-[#8A8A8A]">
                          {`Based on "${({a:'chasing losses', b:'overtrading', c:'leverage creep', d:'giving back wins'}[habitId] || 'your habit')}" — guardrails are configured, just not armed yet. Take your time.`} 
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={()=> handleNav("guardrails")}
                      className="shrink-0 rounded-[10px] bg-[#EDEDED] px-4 py-2 text-[12px] font-medium text-[#0A0A0A] hover:bg-white transition-colors"
                    >
                      Configure now
                    </button>
                  </div>
                )}
                <EquityChart data={equityData} range={range} onRangeChange={setRange} synthetic={equityHistory?.synthetic} loading={equityLoading} breachMap={calBreachMap} />
                <div className="grid grid-cols-12 gap-4 items-stretch">
                  <div className="col-span-12 lg:col-span-8 flex flex-col">
                    <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] p-5 sm:p-6 flex flex-col h-full min-h-[380px]">
                      <div className="flex items-center justify-between gap-3 shrink-0">
                        <h3 className="text-[14px] font-medium tracking-tight text-[#EDEDED]">Today's activity</h3>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-[#5A5A5A]">{dash?.dailyTradeCount ?? 0} trades</span>
                          <button onClick={()=> handleNav("analytics")} className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#1E1E1E] bg-[#0F0F0F] px-2.5 py-1 text-[11px] font-mono text-[#8A8A8A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer">View all <ChevronRight size={12}/></button>
                        </div>
                      </div>
                      <div className="flex-1 flex flex-col min-h-0 mt-5">
                      {tradesLoading ? (
                        <div className="space-y-2">
                          {[0,1,2].map(i=> <Skeleton key={i} className="h-[52px] rounded-[12px]" />)}
                        </div>
                      ) : trades.length===0 ? (
                        <div className="flex-1 grid place-items-center rounded-[14px] border border-[#1E1E1E] bg-[#0F0F0F] p-6 text-center min-h-[200px]">
                          <div><div className="mx-auto h-10 w-10 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[#5A5A5A]"><HistIcon size={16}/></div>
                          <div className="mt-3 text-[13px] font-medium text-[#9A9A9A]">No trades yet</div>
                          <div className="mt-1 text-[12px] leading-relaxed text-[#5A5A5A] max-w-[360px] mx-auto">Closed trades appear here. Tap any trade to see that day in Calendar — seatbelt view.</div></div>
                        </div>
                      ) : (
                        <div className="rounded-[14px] border border-[#1E1E1E] bg-[#0F0F0F] overflow-hidden divide-y divide-[#141414] flex-1 overflow-y-auto min-h-0">
                          {trades.slice(0,6).map(tr=>(
                            <button
                              key={tr.id}
                              onClick={()=>{
                                const iso=toLocalIso(tr.open_timestamp)
                                setCalSelected(iso)
                                const d=new Date(iso); setCalMonth(new Date(d.getFullYear(), d.getMonth(), 1))
                                handleNav("calendar")
                              }}
                              className="w-full flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#161616] transition-colors cursor-pointer text-left focus:outline-none focus-visible:bg-[#161616]"
                            >
                              <span className="min-w-0 flex-1 text-[12px] font-mono text-[#9A9A9A] truncate">{fmtDateTime(tr.open_timestamp)} • {tr.symbol} • <span className={tr.side==='LONG'?'text-[#A8D8A0]':'text-[#E08A8A]'}>{tr.side}</span> {tr.leverage}×</span>
                              <span className={`shrink-0 text-[12px] font-mono font-medium ${tr.realized_pnl==null ? "text-[#6A6A6A]" : (tr.realized_pnl>=0?"text-[#A8D8A0]":"text-[#E08A8A]")}`}>{tr.realized_pnl!=null?fmtMoney(tr.realized_pnl):"open"}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {!tradesLoading && trades.length>0 && (
                        <button onClick={()=> handleNav("analytics")} className="sm:hidden mt-3 w-full rounded-[10px] border border-[#1E1E1E] bg-[#0F0F0F] py-2.5 text-[12px] font-mono text-[#8A8A8A] hover:text-[#EDEDED] transition-colors cursor-pointer">View all trades</button>
                      )}
                    </div>
                  </div>
                </div>
                  <div className="col-span-12 lg:col-span-4 flex flex-col">
                    <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] overflow-hidden flex flex-col h-full min-h-[380px]">
                      <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E1E1E] shrink-0">
                        <span className="text-[13px] font-medium tracking-tight text-[#EDEDED]">Alerts</span>
                        <span className="text-[11px] font-mono text-[#5A5A5A]">{alerts.length} total</span>
                      </div>
                      <div className="p-3 space-y-2.5 flex-1 overflow-y-auto min-h-0">
                        {alerts.length===0 ? (
                          <div className="rounded-[14px] bg-[#0F0F0F] border border-[#1E1E1E] p-5 text-center">
                            <div className="mx-auto h-10 w-10 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[#5A5A5A]"><Bell size={16}/></div>
                            <div className="mt-3 text-[13px] font-medium text-[#9A9A9A]">No alerts yet</div>
                            <div className="mt-1 text-[12px] leading-relaxed text-[#5A5A5A]">When a guardrail triggers, it lands here and in Telegram. Clean days build streak.</div>
                          </div>
                        ) : alerts.slice(0,10).map(ev=>{
                          const g=getGuardrailById(ev.template_id)
                          return (
                            <button key={ev.id} onClick={()=> handleNav("guardrails")} className="w-full text-left rounded-[14px] bg-[#0F0F0F] border border-[#1E1E1E] p-4 hover:bg-[#161616] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ffb000]/30">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-mono text-[#5A5A5A]">{fmtDateTime(ev.created_at)}</span>
                                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${ev.severity==='critical'?'bg-[#1A1212] border-[#3A1A1A] text-[#E08A8A]':ev.severity==='warning'?'bg-[#1A1508] border-[#332A10] text-[#ffb000]':'bg-[#1A1A1A] border-[#222] text-[#6A6A6A]'}`}>{g?.short ?? ev.severity}</span>
                              </div>
                              <div className="mt-2.5 text-[13px] leading-relaxed text-[#D0D0D0] text-left"><span className="font-medium text-[#EDEDED]">{ev.title}.</span> {ev.body}</div>
                              <div className="mt-2 text-[11px] font-mono text-[#5A5A5A] flex items-center gap-1">Configure guard <ChevronRight size={11}/></div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : route==="guardrails" ? (
              <div className="max-w-[1040px] mx-auto p-4 lg:p-6">
                <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
                  <div><h1 className="text-[22px] font-medium tracking-tight text-[#EDEDED]">Guardrails</h1><p className="text-[13px] text-[#8A8A8A] mt-1.5">{GUARDS.length} guards &bull; {armedCount} rules armed.</p></div>
                </div>
                {/* --- Redesigned Guard Cards — 1:1, habit-aware, mobile-first, UI/UX Pro Max --- */}
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-2">
                  {GUARDS.map(gd=>{
                    const rule = guardRules(gd)[0]
                    if(!rule) return null
                    const cfg = guardrailConfigs.find(c=>c.id===rule.id)
                    const armed = !!cfg?.armed
                    const triggered = !!cfg?.triggered
                    const usable = canUseRule(rule)
                    void usable
                    const habitGuards: Record<string,string[]> = { a:['cooldown_after_loss','daily_loss_limit','max_trades_per_day'], b:['max_trades_per_day','max_open_positions','cooldown_after_loss'], c:['max_leverage','position_size_limit','daily_loss_limit'], d:['daily_profit_target','daily_loss_limit','cooldown_after_loss'] }
                    const isRecommended = (habitGuards[habitId]||[]).includes(rule.id)
                    // live preview for nice UX — show today's usage vs limit when armed
                    const getPreview=()=>{
                      if(!armed || !cfg) return null
                      if(rule.id==='daily_loss_limit'){
                        const loss = dash?.dailyRealizedPnl && dash.dailyRealizedPnl<0 ? Math.abs(dash.dailyRealizedPnl) : 0
                        const pct = Math.min(100, Math.round((loss/Number(cfg.value||1))*100))
                        return { label:`Today ${currencySymbol()}${loss.toFixed(0)} / ${currencySymbol()}${cfg.value}`, pct, tone: pct>=90?'text-[#E08A8A]':pct>=60?'text-[#E8C85A]':'text-[#A8D8A0]' }
                      }
                      if(rule.id==='max_trades_per_day'){
                        const cnt = dash?.dailyTradeCount ?? 0
                        const pct = Math.min(100, Math.round((cnt/Number(cfg.value||1))*100))
                        return { label:`${cnt} / ${cfg.value} trades today`, pct, tone: pct>=90?'text-[#E08A8A]':pct>=60?'text-[#E8C85A]':'text-[#8A8A8A]' }
                      }
                      if(rule.id==='daily_profit_target'){
                        const pnl = dash?.dailyRealizedPnl ?? 0
                        const pct = pnl>0 ? Math.min(100, Math.round((pnl/Number(cfg.value||1))*100)) : 0
                        return { label: pnl>0 ? `${currencySymbol()}${pnl.toFixed(0)} / ${currencySymbol()}${cfg.value} locked` : `Target ${currencySymbol()}${cfg.value}`, pct, tone:'text-[#A8D8A0]' }
                      }
                      return { label:`Armed at ${cfg.value}${rule.unit}`, pct: armed?100:0, tone:'text-[#8A8A8A]' }
                    }
                    const preview = getPreview()
                    return (
                      <button
                        key={gd.id}
                        onClick={()=>{
                          const c = guardrailConfigs.find(x=>x.id===rule.id)
                          setSelectedGuardrail(rule)
                          // placeholder-only: draft empty, placeholder shows current/default; dirty check compares
                          setDraftValue("")
                          setDraftValue2(undefined)
                          setDraftArmed(!!c?.armed)
                          setHasUnsaved(false)
                        }}
                        className={`group relative text-left rounded-[20px] border p-5 sm:p-5 flex flex-col gap-3.5 cursor-pointer transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A] min-h-[148px] border-[#1E1E1E] bg-[#141414] hover:bg-[#161616] hover:border-[#262626] hover:shadow-[0_8px_32px_rgba(0,0,0,0.35)] active:scale-[0.99] ${triggered ? "border-[#3A1A1A] bg-[#1A1212] hover:bg-[#1E1515]" : ""} ${isRecommended && !triggered ? "ring-1 ring-[#ffb000]/15" : ""}`}
                        aria-label={`${gd.name}, ${triggered?'triggered':armed?'armed':'off'} — ${gd.tagline}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className={`h-10 w-10 shrink-0 grid place-items-center rounded-[12px] border text-[#ffb000] transition-colors ${triggered ? "bg-[#2A1212] border-[#3A1A1A]" : "bg-[#1A1A1A] border-[#222] group-hover:border-[#2A2A2A]"}`}>
                              <Shield size={16} />
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[14.5px] font-medium leading-none tracking-tight text-[#EDEDED] truncate">{gd.name}</span>
                                {isRecommended && !triggered && <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#1A1508] border border-[#332A10] px-2 py-0.5 text-[9px] font-mono uppercase tracking-wide text-[#ffb000]"><Flame size={9}/> For you</span>}
                              </div>
                              <div className="text-[11px] font-mono text-[#6A6A6A] mt-1 truncate">{gd.tagline}</div>
                            </div>
                          </div>
                          <span className={`shrink-0 inline-flex items-center justify-center min-h-[22px] min-w-[56px] px-2.5 py-1 rounded-full border text-[10px] font-mono font-medium leading-none ${triggered ? "bg-[#1A1212] border-[#3A1A1A] text-[#E08A8A]" : armed ? "bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]" : "bg-[#1A1A1A] border-[#222] text-[#6A6A6A]"}`}>
                            {triggered ? "Triggered" : armed ? "Armed" : "Off"}
                          </span>
                        </div>
                        <p className="text-[12.5px] leading-relaxed text-[#8A8A8A] line-clamp-2 min-h-[34px]">{gd.description}</p>
                        <div className="mt-auto pt-1">
                          {triggered ? (
                            <div className="flex items-center gap-2 text-[11px] font-mono text-[#E08A8A]"><span className="h-1.5 w-1.5 rounded-full bg-[#E08A8A] animate-pulse" /> Triggered today — check Alerts</div>
                          ) : armed && preview ? (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-[11px] font-mono ${preview.tone}`}>{preview.label}</span>
                                <span className="text-[11px] font-mono text-[#5A5A5A]">{cfg?.value}{rule.unit}</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#1E1E1E] overflow-hidden"><div className={`h-full rounded-full transition-all duration-500 ${triggered ? "bg-[#E08A8A]" : preview.pct>=90 ? "bg-[#E08A8A]" : preview.pct>=60 ? "bg-[#E8C85A]" : "bg-[#EDEDED]"}`} style={{ width:`${preview.pct}%` }} /></div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-mono text-[#5A5A5A]">Tap to configure</span>
                              <span className="text-[11px] font-mono text-[#3A3A3A] hidden sm:inline">{rule.min}–{rule.max}{rule.unit}</span>
                            </div>
                          )}
                        </div>
                        {/* subtle habit hint */}
                        {isRecommended && !armed && !triggered && (
                          <div className="absolute right-3 -top-2 hidden sm:flex items-center gap-1 rounded-full bg-[#0F0F0F] border border-[#1E1E1E] px-2.5 py-1 shadow-sm">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#ffb000]" />
                            <span className="text-[10px] font-mono text-[#7A7A7A]">Matches your habit</span>
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : route==="calendar" ? (
              <div className="max-w-[1100px] mx-auto p-4 lg:p-6">
                {(()=>{ const y=calMonth.getFullYear(), m=calMonth.getMonth(); const firstWd=new Date(y,m,1).getDay(); const daysInMonth=new Date(y,m+1,0).getDate(); const monthLabel=calMonth.toLocaleDateString('en-US',{month:'long',year:'numeric'}); const todayLocal=toLocalIso(new Date().toISOString()); const isCurrentMonth = new Date().getMonth()===m && new Date().getFullYear()===y; const nowD=new Date(); const isNextDisabled = y>nowD.getFullYear() || (y===nowD.getFullYear() && m>=nowD.getMonth()); // past-only: cannot go to future months
                  const monthPnls:number[]=[]; let monthNet=0, winDays=0, totalCnt=0, breachDays=0; for(let d=1; d<=daysInMonth; d++){ const iso=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`; const pnl=dayPnlMap.map[iso]??0, cnt=dayPnlMap.cnt[iso]??0; if(cnt>0){ totalCnt+=cnt; monthNet+=pnl; monthPnls.push(pnl); if(pnl>0) winDays+=1; if((calBreachMap[iso]??0)>0) breachDays+=1 } } const avgTrades = totalCnt? (totalCnt / Math.max(1, monthPnls.length)).toFixed(1) : "—"; const best = monthPnls.length? Math.max(...monthPnls):0, worst = monthPnls.length? Math.min(...monthPnls):0; // streak: consecutive CLEAN days WITH HISTORY up to today — requires 2+ days history to count (no fake streak on empty calendar)
                  let rawStreak=0; const capDay = isCurrentMonth ? new Date().getDate() : daysInMonth; for(let d=capDay; d>=1; d--){ const iso=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`; const cnt=dayPnlMap.cnt[iso]??0; const breaches=calBreachMap[iso]??0; const hasHistory = cnt>0; if(!hasHistory) break; if(breaches===0) rawStreak+=1; else break; if(rawStreak>=30) break } const streak = rawStreak>=2 ? rawStreak : 0; const streakLabel = rawStreak>=2 ? `${streak} clean` : rawStreak===1 ? "1 clean — needs 1 more for streak" : "—"; return (
                  <div>
                    {/* header — title + month nav + legend */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
                      <div>
                        <h1 className="text-[22px] font-medium tracking-tight text-[#EDEDED]">Calendar</h1>
                        <p className="text-[13px] leading-relaxed text-[#8A8A8A] mt-1.5">Tap any day to see trades & triggers — your discipline heatmap.</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] p-1 shadow-sm">
                          <button onClick={()=> setCalMonth(new Date(y, m-1, 1))} aria-label="Previous month" className="h-9 w-9 grid place-items-center rounded-[10px] text-[#7A7A7A] hover:text-[#EDEDED] hover:bg-[#1A1A1A] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50"><ChevronLeft size={16}/></button>
                          <span className="px-3 min-w-[132px] text-center text-[13px] font-medium tracking-tight text-[#EDEDED]">{monthLabel}</span>
                          <button onClick={()=>{ if(!isNextDisabled) setCalMonth(new Date(y, m+1, 1)) }} disabled={isNextDisabled} aria-disabled={isNextDisabled} title={isNextDisabled?"You're at current month":"Next month"} aria-label="Next month" className={`h-9 w-9 grid place-items-center rounded-[10px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 ${isNextDisabled ? "text-[#3A3A3A] opacity-40 cursor-not-allowed" : "text-[#7A7A7A] hover:text-[#EDEDED] hover:bg-[#1A1A1A] cursor-pointer"}`}><ChevronRight size={16}/></button>
                        </div>
                        <button onClick={()=> setCalMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))} className="hidden sm:inline-flex h-9 items-center rounded-[10px] border border-[#1E1E1E] bg-[#141414] px-3 text-[12px] font-mono text-[#8A8A8A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer">Today</button>
                      </div>
                    </div>

                    {/* legend + discipline strip — nice-to-have: streak + net at a glance */}
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E1E1E] bg-[#141414] px-2.5 py-1 text-[11px] font-mono text-[#8A8A8A]"><span className="h-2 w-2 rounded-full bg-[#A8D8A0]" /> Clean</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#332A10] bg-[#1A1508] px-2.5 py-1 text-[11px] font-mono text-[#ffb000]"><span className="h-2 w-2 rounded-full bg-[#E8C85A]" /> 1 alert</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3A1A1A] bg-[#1A1212] px-2.5 py-1 text-[11px] font-mono text-[#E08A8A]"><span className="h-2 w-2 rounded-full bg-[#E08A8A]" /> 2+ alerts</span>
                      <span className="hidden sm:inline-flex ml-1 text-[11px] font-mono text-[#5A5A5A]">•</span>
                      <span className="text-[11px] font-mono text-[#5A5A5A]">{totalCnt} trades • {breachDays} breach days • {streak>=2 ? `streak ${streak} clean` : "no streak — 2 clean days needed"}</span>
                    </div>

                    {/* summary strip — 4 mini cards, responsive */}
                    <div className="mb-4 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                      <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] px-3.5 py-3 sm:px-4 sm:py-3.5">
                        <div className="text-[10px] font-mono uppercase tracking-wide text-[#6A6A6A]">Net P&amp;L</div>
                        <div className={`mt-1 text-[16px] sm:text-[18px] font-mono font-medium tracking-tight ${monthNet>=0?'text-[#A8D8A0]':'text-[#E08A8A]'}`}>{monthNet===0 && totalCnt===0 ? '—' : fmtShort(monthNet)}</div>
                        <div className="text-[11px] font-mono text-[#5A5A5A] mt-0.5">{winDays}/{monthPnls.length || 0} win days</div>
                      </div>
                      <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] px-3.5 py-3 sm:px-4 sm:py-3.5">
                        <div className="text-[10px] font-mono uppercase tracking-wide text-[#6A6A6A]">Avg trades</div>
                        <div className="mt-1 text-[16px] sm:text-[18px] font-mono font-medium text-[#EDEDED]">{avgTrades}</div>
                        <div className="text-[11px] font-mono text-[#5A5A5A] mt-0.5">per active day</div>
                      </div>
                      <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] px-3.5 py-3 sm:px-4 sm:py-3.5">
                        <div className="text-[10px] font-mono uppercase tracking-wide text-[#6A6A6A]">Best / Worst</div>
                        <div className="mt-1 flex items-baseline gap-1.5 text-[13px] font-mono font-medium"><span className="text-[#A8D8A0]">{fmtShort(best)}</span><span className="text-[#3A3A3A]">/</span><span className="text-[#E08A8A]">{fmtShort(worst)}</span></div>
                        <div className="text-[11px] font-mono text-[#5A5A5A] mt-0.5">single day</div>
                      </div>
                      <div className={`rounded-[14px] border px-3.5 py-3 sm:px-4 sm:py-3.5 ${streak>=2 ? 'border-[#1E3A1E] bg-[#0F1A0F]' : 'border-[#1E1E1E] bg-[#141414]'}`}>
                        <div className="text-[10px] font-mono uppercase tracking-wide text-[#6A6A6A]">Discipline</div>
                        <div className={`mt-1 text-[16px] sm:text-[18px] font-mono font-medium ${streak>=5?'text-[#A8D8A0]':streak>=2?'text-[#A8D8A0]':streak>=1?'text-[#E8C85A]':'text-[#5A5A5A]'}`}>{streak>=2 ? `${streak} clean` : streak===0 && rawStreak===1 ? "1 —" : "—"}</div>
                        <div className="text-[11px] font-mono text-[#5A5A5A] mt-0.5">{streak>=5?'Elite streak': streak>=2 ? streakLabel : rawStreak===1 ? "Needs 1 more clean day" : 'No streak yet — 2 clean days needed'}</div>
                      </div>
                    </div>

                    {/* calendar card — beautiful, responsive, no horizontal scroll */}
                    <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] p-2 sm:p-3 lg:p-4 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
                      {/* weekday header */}
                      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-1 sm:mb-2 px-1">
                        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=>(
                          <div key={d} className="text-center text-[10px] sm:text-[11px] font-mono uppercase tracking-wide text-[#5A5A5A] py-2">{d}</div>
                        ))}
                      </div>
                      {/* loading */}
                      {tradesLoading ? (
                        <div className="grid grid-cols-7 gap-1 sm:gap-2">
                          {Array.from({length:42}).map((_,i)=>(
                            <Skeleton key={i} className="h-[64px] sm:h-[88px] lg:h-[96px] rounded-[12px] sm:rounded-[14px]" />
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-7 gap-1 sm:gap-2">
                          {Array.from({length:42}).map((_,i)=>{
                            const dayNum=i - firstWd + 1
                            const isEmpty = dayNum<1 || dayNum>daysInMonth
                            if(isEmpty) return <div key={i} className="min-h-[64px] sm:min-h-[88px] lg:min-h-[96px]" />
                            const iso=`${y}-${String(m+1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`
                            const pnl=dayPnlMap.map[iso]??0
                            const cnt=dayPnlMap.cnt[iso]??0
                            const breaches=calBreachMap[iso]??0
                            const isToday = iso===todayLocal
                            const isSelected = calSelected===iso
                            const isPast = new Date(iso) < new Date(new Date().setHours(0,0,0,0))
                            const hasData = cnt>0
                            // intensity for nice-to-have bar — normalize by max |pnl| in month
                            const maxAbs = Math.max(1, ...monthPnls.map(v=>Math.abs(v)))
                            const intensity = hasData ? Math.min(100, Math.round((Math.abs(pnl)/maxAbs)*100)) : 0
                            const dot = breaches===0 ? (hasData ? "bg-[#A8D8A0]" : "bg-[#2A2A2A]") : breaches===1 ? "bg-[#E8C85A]" : "bg-[#E08A8A]"
                            return (
                              <button
                                key={iso}
                                onClick={()=> setCalSelected(prev=> prev===iso? null : iso)}
                                disabled={!hasData && breaches===0}
                                aria-label={`${iso}: ${hasData? `${cnt} trades, ${fmtShort(pnl)}` : 'no trades'}${breaches? `, ${breaches} alert${breaches>1?'s':''}`:''}`}
                                className={`relative text-left min-h-[64px] sm:min-h-[88px] lg:min-h-[96px] rounded-[12px] sm:rounded-[14px] border p-2 sm:p-2.5 lg:p-3 flex flex-col justify-between overflow-hidden transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 cursor-pointer ${isSelected ? "border-[#ffb000]/40 bg-[#1A1508] shadow-[0_0_0_1px_rgba(255,176,0,0.15)]" : isToday ? "border-[#2A2A2A] bg-[#151515] hover:bg-[#191919] hover:border-[#2E2E2E]" : hasData ? "border-[#1E1E1E] bg-[#141414] hover:bg-[#161616] hover:border-[#262626] hover:shadow-[0_4px_16px_rgba(0,0,0,0.2)]" : "border-[#1E1E1E] bg-[#121212] opacity-60 hover:opacity-100 hover:bg-[#141414]"} ${!hasData && breaches===0 ? "cursor-default" : ""}`}
                              >
                                <div className="flex items-start justify-between gap-1">
                                  <span className={`text-[12px] sm:text-[12px] font-mono font-medium leading-none ${isToday ? "text-[#EDEDED]" : hasData ? "text-[#EDEDED]" : "text-[#6A6A6A]"}`}>{dayNum}</span>
                                  <span className={`h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full shrink-0 mt-1 ${dot} ${breaches>0 ? "animate-pulse" : ""}`} aria-hidden />
                                </div>
                                <div className="mt-1.5 sm:mt-2 space-y-1">
                                  <div className={`text-[10px] sm:text-[11px] font-mono leading-none truncate ${hasData ? "text-[#8A8A8A]" : "text-[#4A4A4A]"}`}>
                                    {hasData ? `${cnt} ${cnt===1?'trade':''}${cnt>1?'trades':''}`.trim() : "—"}
                                    {breaches>0 && <span className="text-[#E8C85A]"> • {breaches}</span>}
                                  </div>
                                  <div className={`text-[11px] sm:text-[12px] font-mono font-medium leading-none truncate ${!hasData ? "text-[#3A3A3A]" : pnl>=0 ? "text-[#A8D8A0]" : "text-[#E08A8A]"}`}>{hasData ? fmtShort(pnl) : "—"}</div>
                                  {/* intensity bar — nice subtle heat (past days only) */}
                                  <div className={`h-1 sm:h-1.5 rounded-full bg-[#1E1E1E] overflow-hidden ${!hasData ? "opacity-0" : ""}`}>
                                    <div className={`h-full rounded-full transition-all duration-500 ${pnl>=0 ? "bg-[#A8D8A0]" : "bg-[#E08A8A]"}`} style={{ width:`${intensity}%`, opacity: hasData? (isPast?0.95:0.9):0 }} />
                                  </div>
                                </div>
                                {/* today ring */}
                                {isToday && <span className="pointer-events-none absolute inset-0 rounded-[12px] sm:rounded-[14px] ring-1 ring-inset ring-[#2A2A2A]" />}
                              </button>
                            )
                          })}
                        </div>
                      )}
                      {/* footer hint */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-mono text-[#5A5A5A]">
                        <span>Tap a day with trades to see details. Dots = guardrail breaches.</span>
                        <span className="hidden sm:inline">Heat = |P&amp;L| intensity</span>
                      </div>
                    </div>

                    {/* day detail sheet — smart drill-down, not navigation */}
                    <AnimatePresence>
                      {calSelected && (()=>{
                        const selPnl=dayPnlMap.map[calSelected]??0
                        const selCnt=dayPnlMap.cnt[calSelected]??0
                        const selBreaches=calBreachMap[calSelected]??0
                        const dayTrades=trades.filter(t=> toLocalIso(t.open_timestamp)===calSelected).slice(0,20)
                        const srcAlerts = (calAlerts ?? alerts).filter(a=> toLocalIso(a.created_at)===calSelected).slice(0,10)
                        const isProfitDay = selPnl>0
                        return (
                          <motion.div initial={{opacity:0, y:8}} animate={{opacity:1, y:0}} exit={{opacity:0, y:8}} transition={{duration:0.2}} className="mt-4 rounded-[16px] border border-[#1E1E1E] bg-[#141414] overflow-hidden">
                            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-[#1E1E1E] bg-[#0F0F0F]/60">
                              <div className="flex items-center gap-3">
                                <div className={`h-9 w-9 grid place-items-center rounded-[10px] border ${selBreaches>0 ? "bg-[#1A1212] border-[#3A1A1A] text-[#E08A8A]" : selCnt>0 ? "bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]" : "bg-[#1A1A1A] border-[#222] text-[#6A6A6A]"}`}>
                                  <CalIcon size={16} />
                                </div>
                                <div>
                                  <div className="text-[13px] font-medium tracking-tight text-[#EDEDED]">{(()=>{ const [yy,mm,dd]=calSelected.split('-').map(Number); return new Date(yy,(mm||1)-1,dd||1).toLocaleDateString('en-US',{weekday:'long', month:'long', day:'numeric', year:'numeric'}) })()}</div>
                                  <div className="text-[11px] font-mono text-[#6A6A6A] mt-0.5">{selCnt} {selCnt===1?'trade':''}{selCnt!==1?'trades':''} • <span className={isProfitDay?'text-[#A8D8A0]': selCnt? 'text-[#E08A8A]':'text-[#6A6A6A]'}>{selCnt? fmtShort(selPnl):'—'}</span>{selBreaches>0 && <span className="text-[#E8C85A]"> • {selBreaches} alert{selBreaches>1?'s':''}</span>}</div>
                                </div>
                              </div>
                              <button onClick={()=> setCalSelected(null)} aria-label="Close day details" className="h-9 w-9 grid place-items-center rounded-full border border-[#1E1E1E] bg-[#0F0F0F] text-[#6A6A6A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50"><X size={14}/></button>
                            </div>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[#1E1E1E]">
                              <div className="p-4 sm:p-5">
                                <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A] mb-3">Trades</div>
                                {dayTrades.length===0 ? (
                                  <div className="rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] p-4 text-[13px] leading-relaxed text-[#6A6A6A]">No trades that day — good discipline or no session. {selBreaches>0 && "Breach was from guardrail without a trade (e.g., cooldown)."}</div>
                                ) : (
                                  <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                                    {dayTrades.map(tr=>(
                                      <div key={tr.id} className="flex items-center justify-between rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] px-3.5 py-3">
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-1.5 text-[12px] font-mono text-[#EDEDED]">{tr.symbol} <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium border ${tr.side==='LONG'?'bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]':'bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]'}`}>{tr.side} {tr.leverage}×</span></div>
                                          <div className="text-[11px] font-mono text-[#6A6A6A] mt-0.5">{fmtDateTime(tr.open_timestamp)} • {tr.notional?fmtShort(tr.notional):''}</div>
                                        </div>
                                        <div className={`text-[13px] font-mono font-medium shrink-0 ${ (tr.realized_pnl??0)>=0 ? 'text-[#A8D8A0]' : 'text-[#E08A8A]'}`}>{tr.realized_pnl!=null ? fmtShort(tr.realized_pnl) : 'open'}</div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <div className="p-4 sm:p-5">
                                <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A] mb-3">Guardrail alerts</div>
                                {srcAlerts.length===0 ? (
                                  <div className="rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] p-4">
                                    <div className="text-[13px] text-[#9A9A9A]">No alerts — clean day</div>
                                    <div className="text-[12px] leading-relaxed text-[#5A5A5A] mt-1">This is a streak day. Keep the seatbelt on — it’s working.</div>
                                    {selCnt>3 && <div className="mt-3 text-[11px] font-mono text-[#6A6A6A]">Tip: high trade count without breach = good pacing.</div>}
                                  </div>
                                ) : (
                                  <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                                    {srcAlerts.map(a=>{
                                      const g=getGuardrailById(a.template_id)
                                      return (
                                        <div key={a.id} className="rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] p-3.5">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-mono text-[#5A5A5A]">{fmtDateTime(a.created_at)}</span>
                                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${a.severity==='critical'?'bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]':a.severity==='warning'?'bg-[#1A1508] border-[#332A10] text-[#ffb000]':'bg-[#1A1A1A] border-[#222] text-[#6A6A6A]'}`}>{g?.short ?? a.severity}</span>
                                          </div>
                                          <div className="mt-2 text-[13px] leading-relaxed text-[#D0D0D0]"><span className="font-medium text-[#EDEDED]">{a.title}.</span> {a.body}</div>
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}
                                {/* smart CTA — if breach day, nudge to guardrail */}
                                {selBreaches>0 && (
                                  <button onClick={()=> handleNav('guardrails')} className="mt-4 w-full rounded-[12px] bg-[#EDEDED] py-2.5 text-[12px] font-medium text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer">Review guardrails for this leak</button>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )
                      })()}
                    </AnimatePresence>

                    {/* empty month */}
                    {totalCnt===0 && !tradesLoading && (
                      <div className="mt-4 rounded-[16px] border border-[#1E1E1E] bg-[#0F0F0F] p-5 sm:p-6 text-center">
                        <div className="mx-auto h-10 w-10 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#1E1E1E] text-[#5A5A5A]"><CalIcon size={16}/></div>
                        <div className="mt-3 text-[14px] font-medium text-[#EDEDED]">No trades in {monthLabel}</div>
                        <div className="mt-1 text-[13px] leading-relaxed text-[#6A6A6A] max-w-[420px] mx-auto">Your calendar is a heatmap of discipline. When you trade, each day shows P&amp;L and guardrail breaches. Start with your habit preset — no rush.</div>
                        <button onClick={()=> handleNav('guardrails')} className="mt-4 rounded-[10px] border border-[#1E1E1E] bg-[#141414] px-4 py-2 text-[12px] font-medium text-[#EDEDED] hover:bg-[#1A1A1A] transition-colors cursor-pointer">Configure guardrails</button>
                      </div>
                    )}
                  </div>
                )})()}
              </div>
            ) : route==="analytics" || route==="history" ? (
              <div className="max-w-[1100px] mx-auto p-4 lg:p-6 space-y-5">
                {/* Header — beautiful, hybrid smart: one filter drives all */}
                <div className="space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div>
                      <h1 className="text-[22px] font-medium tracking-tight text-[#EDEDED]">Analytics</h1>
                      <p className="text-[13px] leading-relaxed text-[#8A8A8A] mt-1">Tap any row to see that day in Calendar — one filter drives charts + table.</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={()=>{
                          if(filteredTrades.length===0) return
                          const header=["time","symbol","side","notional","leverage","pnl","entry_price","exit_price"]
                          const rows=[header]
                          filteredTrades.forEach(tr=>{
                            rows.push([tr.open_timestamp, tr.symbol, tr.side, String(tr.notional), String(tr.leverage), tr.realized_pnl!=null?String(tr.realized_pnl):"", String(tr.entry_price), tr.exit_price!=null?String(tr.exit_price):""])
                          })
                          const csv=rows.map(r=> r.map(v=> `"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n")
                          const blob=new Blob([csv],{type:"text/csv"})
                          const url=URL.createObjectURL(blob)
                          const a=document.createElement("a")
                          a.href=url
                          a.download=`tradencelab-analytics-${new Date().toISOString().slice(0,10)}.csv`
                          document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
                        }}
                        disabled={filteredTrades.length===0}
                        aria-label="Export filtered trades"
                        className={`h-[42px] inline-flex items-center gap-2 rounded-[12px] border px-4 text-[13px] font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40 ${filteredTrades.length===0?"border-[#1E1E1E] bg-[#0F0F0F] text-[#3A3A3A] cursor-not-allowed":"border-[#1E1E1E] bg-[#141414] text-[#EDEDED] hover:bg-[#1A1A1A] hover:border-[#262626]"}`}
                      >
                        <Download size={14}/> <span className="hidden sm:inline">Export</span>
                      </button>
                    </div>
                  </div>
                  {/* Hybrid filter bar — one state, all sections react */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-[16px] border border-[#1E1E1E] bg-[#0F0F0F] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex rounded-[12px] border border-[#1E1E1E] bg-[#141414] p-1">
                        {(["All","1W","1M"] as const).map(r=>{
                          const active=analyticsRange===r
                          return <button key={r} onClick={()=> setAnalyticsRange(r)} className={`min-w-[48px] h-7 rounded-[8px] text-[11px] font-mono font-medium cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ffb000]/40 ${active?"bg-[#EDEDED] text-[#0A0A0A]":"text-[#6A6A6A] hover:text-[#9A9A9A]"}`}>{r}</button>
                        })}
                      </div>
                      <div className="flex rounded-[12px] border border-[#1E1E1E] bg-[#141414] p-1">
                        {(["all","LONG","SHORT"] as const).map(v=>{
                          const active=analyticsSide===v
                          return <button key={v} onClick={()=> setAnalyticsSide(v)} className={`px-2.5 h-7 rounded-[8px] text-[11px] font-mono font-medium capitalize cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ffb000]/40 ${active?"bg-[#1A1A1A] border border-[#222] text-[#EDEDED]":"text-[#6A6A6A] hover:text-[#9A9A9A]"}`}>{v}</button>
                        })}
                      </div>
                      <div className="flex rounded-[12px] border border-[#1E1E1E] bg-[#141414] p-1">
                        {(["all","win","loss"] as const).map(v=>{
                          const active=analyticsResult===v
                          return <button key={v} onClick={()=> setAnalyticsResult(v as any)} className={`px-2.5 h-7 rounded-[8px] text-[11px] font-mono font-medium capitalize cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ffb000]/40 ${active?"bg-[#1A1A1A] border border-[#222] text-[#EDEDED]":"text-[#6A6A6A] hover:text-[#9A9A9A]"}`}>{v==="win"?"Win":v==="loss"?"Loss":"All"}</button>
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 rounded-[12px] border border-[#1E1E1E] bg-[#141414] px-3.5 py-2.5 w-full lg:w-auto">
                        <Search size={14} className="text-[#5A5A5A] shrink-0"/>
                        <input value={searchQ} onChange={e=> setSearchQ(e.target.value)} placeholder="Search symbol" className="bg-transparent outline-none text-[13px] text-[#EDEDED] placeholder:text-[#5A5A5A] w-full lg:w-[140px]" />
                        {searchQ && <button onClick={()=> setSearchQ("")} className="h-5 w-5 grid place-items-center rounded-full bg-[#1A1A1A] text-[#6A6A6A] hover:text-[#EDEDED]"><X size={10}/></button>}
                      </div>
                      {(searchQ || analyticsRange!=="All" || analyticsSide!=="all" || analyticsResult!=="all") && (
                        <button onClick={()=>{ setSearchQ(""); setAnalyticsRange("All"); setAnalyticsSide("all"); setAnalyticsResult("all") }} className="shrink-0 text-[11px] font-mono text-[#6A6A6A] hover:text-[#EDEDED] px-2 py-2 rounded-[8px] hover:bg-[#141414]">Clear</button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#5A5A5A]">
                    <span>{filteredTrades.length} filtered • {trades.length} total</span>
                    <span className="h-1 w-1 rounded-full bg-[#2A2A2A]"/>
                    <span className="hidden sm:inline">Charts, strips & table update together — hybrid state</span>
                  </div>
                </div>

                {/* Strip — 4 mini cards, reuse calendar strip style but analytics-aware */}
                {(()=>{
                  const closed=filteredTrades.filter(t=> t.is_close && t.realized_pnl!=null)
                  const n=closed.length
                  const activeDays=new Set(filteredTrades.filter(t=>t.open_timestamp).map(t=> toLocalIso(t.open_timestamp))).size
                  const p95=null
                  const m=analyticsMetrics
                  return (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                      <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] px-4 py-3.5">
                        <div className="text-[10px] font-mono uppercase tracking-wide text-[#6A6A6A]">Net P&L (filtered)</div>
                        <div className={`mt-1 text-[18px] font-mono font-medium tracking-tight ${m.net>0?"text-[#A8D8A0]":m.net<0?"text-[#E08A8A]":"text-[#EDEDED]"}`}>{n===0?"—":fmtShort(m.net)}</div>
                        <div className="text-[11px] font-mono text-[#5A5A5A] mt-0.5">{n} trades • {m.best!==0?`${fmtShort(m.best)}/${fmtShort(m.worst)}`:"no data"}</div>
                      </div>
                      <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] px-4 py-3.5">
                        <div className="text-[10px] font-mono uppercase tracking-wide text-[#6A6A6A]">Win Rate • PF</div>
                        <div className="mt-1 text-[18px] font-mono font-medium text-[#EDEDED]">{n===0?"—":`${m.winRate}% • ${m.pf}`}</div>
                        <div className="text-[11px] font-mono text-[#5A5A5A] mt-0.5">{n===0?"no closed":"expectancy "+fmtMoney(m.expectancy)}</div>
                      </div>
                      <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] px-4 py-3.5">
                        <div className="text-[10px] font-mono uppercase tracking-wide text-[#6A6A6A]">Avg Win / Avg Loss</div>
                        <div className="mt-1 flex items-baseline gap-1.5 text-[14px] font-mono font-medium"><span className="text-[#A8D8A0]">{m.avgWin?fmtShort(m.avgWin):"—"}</span><span className="text-[#3A3A3A]">/</span><span className="text-[#E08A8A]">{m.avgLoss?fmtShort(m.avgLoss):"—"}</span></div>
                        <div className="text-[11px] font-mono text-[#5A5A5A] mt-0.5">{m.expectancy>0?"edge positive":"edge negative" } • {m.n} closed</div>
                      </div>
                      <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] px-4 py-3.5">
                        <div className="text-[10px] font-mono uppercase tracking-wide text-[#6A6A6A]">Trades / Active Days</div>
                        <div className="mt-1 text-[18px] font-mono font-medium text-[#EDEDED]">{filteredTrades.length} / {activeDays||0}</div>
                        <div className="text-[11px] font-mono text-[#5A5A5A] mt-0.5">{p95?`p95 ${p95}/day`:"p95 —"} • range {analyticsRange}</div>
                      </div>
                    </div>
                  )
                })()}

                {/* Equity — reuse dashboard EquityChart + breach bands */}
                <EquityChart data={equityData} range={range} onRangeChange={setRange} synthetic={equityHistory?.synthetic} loading={equityLoading} breachMap={calBreachMap} />

                {/* Breakdowns — 3 cols */}
                {(()=>{
                  if(filteredTrades.length===0) return (
                    <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
                      {[0,1,2].map(i=> <div key={i} className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-5"><div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">{["By Symbol","By Side","Hour Heat"][i]}</div><div className="mt-3 text-[12px] text-[#5A5A5A]">Trade to see breakdowns — filtered set is empty.</div></div>)}
                    </div>
                  )
                  const bySymbol: Record<string,number>={}
                  const bySymCnt: Record<string,number>={}
                  filteredTrades.forEach(t=>{
                    if(t.realized_pnl==null && !t.is_close) return
                    const pnl=t.realized_pnl||0
                    bySymbol[t.symbol]=(bySymbol[t.symbol]||0)+pnl
                    bySymCnt[t.symbol]=(bySymCnt[t.symbol]||0)+1
                  })
                  const topSymbols=Object.entries(bySymbol).sort((a,b)=> b[1]-a[1]).slice(0,6)
                  const maxAbsSym=Math.max(1, ...topSymbols.map(([,v])=> Math.abs(v)))
                  const longPnl=filteredTrades.filter(t=> t.side==="LONG" && t.realized_pnl!=null).reduce((s,t)=> s+(t.realized_pnl||0),0)
                  const shortPnl=filteredTrades.filter(t=> t.side==="SHORT" && t.realized_pnl!=null).reduce((s,t)=> s+(t.realized_pnl||0),0)
                  const maxSide=Math.max(1, Math.abs(longPnl), Math.abs(shortPnl))
                  const hourMap: number[] = Array(24).fill(0)
                  const hourCnt: number[] = Array(24).fill(0)
                  filteredTrades.forEach(t=>{
                    if(!t.open_timestamp) return
                    const h=new Date(t.open_timestamp).getHours()
                    hourMap[h]+= (t.realized_pnl||0)
                    hourCnt[h]+=1
                  })
                  const maxHourCnt=Math.max(1, ...hourCnt)
                  return (
                    <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
                      <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-5">
                        <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">By Symbol P&L</div>
                        <div className="mt-4 space-y-3">
                          {topSymbols.length===0? <div className="text-[12px] text-[#5A5A5A]">No closed P&L yet.</div> : topSymbols.map(([sym,pnl])=>{
                            const w=Math.round((Math.abs(pnl)/maxAbsSym)*100)
                            return (
                              <div key={sym} className="space-y-1.5">
                                <div className="flex items-center justify-between text-[12px] font-mono"><span className="text-[#EDEDED] font-medium">{sym}</span><span className={`${pnl>=0?"text-[#A8D8A0]":"text-[#E08A8A]"}`}>{fmtShort(pnl)} <span className="text-[#5A5A5A] text-[11px]">• {bySymCnt[sym]}</span></span></div>
                                <div className="h-1.5 rounded-full bg-[#1E1E1E] overflow-hidden"><div className={`h-full rounded-full transition-all ${pnl>=0?"bg-[#A8D8A0]":"bg-[#E08A8A]"}`} style={{width:`${Math.max(6,w)}%`}} /></div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                      <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-5">
                        <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">By Side — Long vs Short</div>
                        <div className="mt-4 space-y-4">
                          {(["LONG","SHORT"] as const).map(side=>{
                            const v=side==="LONG"?longPnl:shortPnl
                            const cnt=filteredTrades.filter(t=> t.side===side).length
                            const w=Math.round((Math.abs(v)/maxSide)*100)
                            return (
                              <div key={side} className="space-y-1.5">
                                <div className="flex items-center justify-between text-[12px] font-mono"><span className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${side==="LONG"?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]"}`}>{side}</span><span className={`${v>=0?"text-[#A8D8A0]":"text-[#E08A8A]"} font-medium`}>{fmtShort(v)} <span className="text-[#5A5A5A] text-[11px]">• {cnt}</span></span></div>
                                <div className="h-1.5 rounded-full bg-[#1E1E1E] overflow-hidden"><div className={`h-full rounded-full ${side==="LONG"?"bg-[#A8D8A0]":"bg-[#E08A8A]"}`} style={{width:`${Math.max(6,w)}%`}} /></div>
                              </div>
                            )
                          })}
                          <div className="pt-2 text-[11px] font-mono text-[#5A5A5A]">{filteredTrades.filter(t=> t.realized_pnl!=null && t.realized_pnl>0).length} wins • {filteredTrades.filter(t=> (t.realized_pnl||0)<0).length} losses</div>
                        </div>
                      </div>
                      <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-5">
                        <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Hour of Day — activity heat</div>
                        <div className="mt-4 flex items-end gap-[3px] h-[84px]">
                          {hourCnt.map((c,i)=>{
                            const h=Math.round((c/maxHourCnt)*100)
                            const isActive=c>0
                            return (
                              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                                <div className="w-full rounded-[4px] bg-[#1E1E1E] overflow-hidden flex items-end" style={{height: "64px"}}>
                                  <div className={`w-full rounded-[4px] transition-all ${isActive?"bg-[#EDEDED] hover:bg-white":"bg-transparent"}`} style={{height: `${isActive? Math.max(6,h): 4}%`, opacity: isActive? 0.9:0.3}} title={`${String(i).padStart(2,"0")}:00 • ${c} trades • ${fmtShort(hourMap[i])}`} />
                                </div>
                                {(i%3===0) && <span className="text-[9px] font-mono text-[#4A4A4A]">{String(i).padStart(2,"0")}</span>}
                              </div>
                            )
                          })}
                        </div>
                        <div className="mt-2 text-[11px] font-mono text-[#5A5A5A]">{hourCnt.reduce((a,b)=>a+b,0)} trades plotted • darkest = most active</div>
                      </div>
                    </div>
                  )
                })()}

                {/* Trades — table as bottom section, not whole page */}
                <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-[#1E1E1E] bg-[#0F0F0F]/60">
                    <div className="flex items-center gap-2">
                      <h3 className="text-[14px] font-medium tracking-tight text-[#EDEDED]">Trades</h3>
                      <span className="text-[11px] font-mono text-[#5A5A5A]">{filteredTrades.length} filtered</span>
                      {filteredTrades.length!==trades.length && <span className="hidden sm:inline-flex text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#1A1A1A] border border-[#1E1E1E] text-[#6A6A6A]">of {trades.length}</span>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(["time","pnl","lev"] as const).map(k=>{
                        const active=analyticsSortKey=== (k==="lev"?"lev":k)
                        return (
                          <button key={k} onClick={()=>{
                            const key = k==="lev"?"lev":k as any
                            if(analyticsSortKey===key) setAnalyticsSortDir(d=> d==="asc"?"desc":"asc")
                            else { setAnalyticsSortKey(key); setAnalyticsSortDir(k==="pnl"?"desc":"desc") }
                          }} className={`px-2.5 py-1.5 rounded-[8px] text-[11px] font-mono font-medium border cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ffb000]/40 ${active?"bg-[#1A1A1A] border-[#262626] text-[#EDEDED]":"bg-transparent border-transparent text-[#6A6A6A] hover:text-[#9A9A9A]"}`}>
                            {k==="time"?"Time":k==="pnl"?"P&L":"Lev"} {active && (analyticsSortDir==="desc"?"↓":"↑")}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Desktop table header */}
                  <div className="hidden lg:grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#1E1E1E] text-[11px] font-mono uppercase tracking-wide text-[#5A5A5A] bg-[#0F0F0F]/40">
                    <span className="col-span-4">Time • Symbol</span>
                    <span className="col-span-2">Side</span>
                    <span className="col-span-2">Notional</span>
                    <span className="col-span-1">Lev</span>
                    <span className="col-span-3 text-right">P&L</span>
                  </div>

                  <div className="divide-y divide-[#1A1A1A]">
                    {tradesLoading ? (
                      <div className="p-3 space-y-2">
                        {[0,1,2,3,4].map(i=> <Skeleton key={i} className="h-[52px] rounded-[12px]" />)}
                      </div>
                    ) : filteredTrades.length===0 ? (
                      <div className="p-8 text-center">
                        <div className="mx-auto h-10 w-10 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[#5A5A5A]"><HistIcon size={16}/></div>
                        <div className="mt-3 text-[13px] font-medium text-[#9A9A9A]">{searchQ||analyticsSide!=="all"||analyticsResult!=="all"||analyticsRange!=="All"?"No trades match filters":"No trades yet"}</div>
                        <div className="mt-1 text-[12px] leading-relaxed text-[#5A5A5A] max-w-[420px] mx-auto">{searchQ||analyticsSide!=="all"||analyticsResult!=="all"?"Try Clear or widen date range — one filter drives all sections.":"Closed trades appear here. Tap any row to replay that day — cause → breach → what would have blocked it."}</div>
                        {!searchQ && analyticsSide==="all" && analyticsResult==="all" && analyticsRange==="All" && trades.length===0 && dash?.binanceConnected && (
                          <button
                            disabled={tradesImporting}
                            onClick={async()=>{
                              setTradesImporting(true)
                              try{
                                const res=await api.importTrades(token)
                                pushToast({ id:"manual-import", title: res.imported? `Imported ${res.imported} trades` : "No new trades found", detail: res.imported? "Your history is now in Analytics & Calendar." : "We checked Binance — no additional history to import.", accent: res.imported? "green":"neutral" })
                                const { trades: fresh } = await api.trades(token, { limit: 200 })
                                setTrades(fresh)
                                try{ sessionStorage.removeItem(`tl_import_${user?.id}`) }catch{}
                              }catch(e:any){ pushToast({ id:"import-fail", title:"Import failed", detail:String(e?.message||e), accent:"red", persistent:true }) }
                              finally{ setTradesImporting(false) }
                            }}
                            className="mt-4 inline-flex items-center gap-2 rounded-[12px] bg-[#EDEDED] px-5 py-2.5 text-[13px] font-medium text-[#0A0A0A] hover:bg-white disabled:opacity-60 transition-colors cursor-pointer"
                          >
                            {tradesImporting ? <LoaderMorphing size={12} color="#0A0A0A" /> : <Download size={14} />}
                            {tradesImporting? "Importing…" : "Import Binance history"}
                          </button>
                        )}
                        {filteredTrades.length===0 && trades.length<5 && !dash?.binanceConnected && (
                          <div className="mt-4 rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] p-3 text-left max-w-[480px] mx-auto">
                            <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">You told us: {({a:"chasing losses",b:"overtrading",c:"high leverage",d:"giving back wins"} as any)[habitId]}</div>
                            <div className="text-[12px] text-[#8A8A8A] mt-1">Arm a preset — seatbelt, not handcuffs. No rush.</div>
                            <button onClick={()=> handleNav("guardrails")} className="mt-2 rounded-[10px] bg-[#EDEDED] px-3 py-1.5 text-[12px] font-medium text-[#0A0A0A]">Configure guardrails</button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        {/* Mobile cards */}
                        <div className="lg:hidden divide-y divide-[#1A1A1A]">
                          {filteredTrades.slice((analyticsPage-1)*50, analyticsPage*50).map(tr=>{
                            const iso=toLocalIso(tr.open_timestamp)
                            const breaches=calBreachMap[iso]??0
                            return (
                              <button
                                key={tr.id}
                                onClick={()=> setSelectedTrade(tr)}
                                className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#161616] active:bg-[#1A1A1A] transition-colors cursor-pointer focus:outline-none focus-visible:bg-[#161616]"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[13px] font-medium text-[#EDEDED]">{tr.symbol}</span>
                                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium border ${tr.side==="LONG"?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]"}`}>{tr.side} {tr.leverage}×</span>
                                    {breaches>0 && <span className="h-1.5 w-1.5 rounded-full bg-[#E08A8A] animate-pulse"/>}
                                  </div>
                                  <div className="text-[11px] font-mono text-[#6A6A6A] mt-1 truncate">{fmtDateTime(tr.open_timestamp)} • {fmtShort(tr.notional)} • {tr.entry_price?`$${tr.entry_price.toFixed(0)}→$${(tr.exit_price??tr.entry_price).toFixed(0)}`:""}</div>
                                </div>
                                <span className={`shrink-0 text-[13px] font-mono font-medium ${tr.realized_pnl==null?"text-[#6A6A6A]":tr.realized_pnl>=0?"text-[#A8D8A0]":"text-[#E08A8A]"}`}>{tr.realized_pnl!=null?fmtMoney(tr.realized_pnl):"open"}</span>
                              </button>
                            )
                          })}
                        </div>
                        {/* Desktop rows — button drill */}
                        <div className="hidden lg:block divide-y divide-[#141414]">
                          {filteredTrades.slice((analyticsPage-1)*50, analyticsPage*50).map(tr=>{
                            const iso=toLocalIso(tr.open_timestamp)
                            const breaches=calBreachMap[iso]??0
                            return (
                              <button
                                key={tr.id}
                                onClick={()=> setSelectedTrade(tr)}
                                className="w-full grid grid-cols-12 gap-2 px-5 py-4 items-center hover:bg-[#161616] active:bg-[#1A1A1A] transition-colors text-[13px] font-mono text-left cursor-pointer focus:outline-none focus-visible:bg-[#161616] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#ffb000]/20 min-h-[52px]"
                              >
                                <span className="col-span-4 flex flex-col min-w-0 text-left">
                                  <span className="text-[#EDEDED] font-medium truncate flex items-center gap-1.5">{fmtDateTime(tr.open_timestamp)} {breaches>0 && <span className="h-1.5 w-1.5 rounded-full bg-[#E08A8A] animate-pulse shrink-0"/>}</span>
                                  <span className="text-[11px] text-[#6A6A6A] truncate">{tr.symbol} • {iso}</span>
                                </span>
                                <span className="col-span-2 flex"><span className={`inline-flex w-fit px-2.5 py-1 rounded-full text-[11px] font-medium border ${tr.side==="LONG"?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]"}`}>{tr.side}</span></span>
                                <span className="col-span-2 text-[#9A9A9A] text-left">${tr.notional.toFixed(0)}</span>
                                <span className="col-span-1 text-[#7A7A7A] text-left">{tr.leverage}×</span>
                                <span className={`col-span-3 text-right font-medium ${tr.realized_pnl==null?"text-[#6A6A6A]":tr.realized_pnl>=0?"text-[#A8D8A0]":"text-[#E08A8A]"}`}>{tr.realized_pnl!=null?fmtMoney(tr.realized_pnl):"open"}</span>
                              </button>
                            )
                          })}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Footer — pagination, hybrid incremental */}
                  {!tradesLoading && filteredTrades.length>0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 border-t border-[#1E1E1E] bg-[#0F0F0F]/40">
                      <span className="text-[11px] font-mono text-[#5A5A5A]">Showing {Math.min(filteredTrades.length, (analyticsPage-1)*50+1)}–{Math.min(filteredTrades.length, analyticsPage*50)} of {filteredTrades.length}{filteredTrades.length!==trades.length?` • ${trades.length} total`: ""}</span>
                      <div className="flex items-center gap-2">
                        <button disabled={analyticsPage<=1} onClick={()=> setAnalyticsPage(p=> Math.max(1,p-1))} className="h-9 px-4 rounded-[10px] border border-[#1E1E1E] bg-[#141414] text-[12px] font-medium text-[#EDEDED] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#1A1A1A] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ffb000]/40">Prev</button>
                        <span className="text-[11px] font-mono text-[#6A6A6A] min-w-[72px] text-center">{analyticsPage} / {Math.max(1, Math.ceil(filteredTrades.length/50))}</span>
                        <button disabled={analyticsPage>=Math.ceil(filteredTrades.length/50)} onClick={()=> setAnalyticsPage(p=> p+1)} className="h-9 px-4 rounded-[10px] border border-[#1E1E1E] bg-[#141414] text-[12px] font-medium text-[#EDEDED] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#1A1A1A] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ffb000]/40">Next</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : route==="profile" ? (
              <div className="max-w-[880px] mx-auto p-4 lg:p-6 space-y-6">
                <div className="flex items-center gap-3">
                  <button onClick={()=> handleNav("dashboard")} className="h-9 w-9 grid place-items-center rounded-full border border-[#1E1E1E] bg-[#141414] text-[#7A7A7A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50"><ChevronLeft size={16}/></button>
                  <div><h1 className="text-[22px] font-medium tracking-tight text-[#EDEDED]">Profile</h1><p className="text-[13px] text-[#8A8A8A] mt-1">Your trading identity — habit, fingerprint, and connections.</p></div>
                </div>

                {/* hero */}
                <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] p-6 sm:p-7 flex flex-col sm:flex-row items-start gap-5">
                  <div className="relative">
                    <AvatarIcon className="h-16 w-16 sm:h-20 sm:w-20 text-[24px]" />
                    {BILLING_ENABLED && <span className={`absolute -bottom-1 -right-1 h-5 w-5 grid place-items-center rounded-full border-2 border-[#121212] text-[10px] font-mono font-bold ${tier==="pro"?(isTrial ? "bg-[#1A1508] text-[#ffb000] border-[#332A10]" : "bg-[#A8D8A0] text-[#0A0A0A]"):"bg-[#1A1A1A] text-[#6A6A6A] border-[#262626]"}`}>{tier==="pro"?(isTrial ? "T" : "P"):"F"}</span>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[18px] font-medium tracking-tight text-[#EDEDED] truncate">{user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Trader"}</span>
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono font-medium ${BILLING_ENABLED ? (tier==="pro" ? (isTrial ? "bg-[#1A1508] border-[#332A10] text-[#ffb000]" : "bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]") : "bg-[#241F0E] border-[#2A2410] text-[#E8C85A]") : "bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]"}`}>{BILLING_ENABLED ? (tier==="pro" ? (isTrial ? "Trial" : "Pro") : "Free") : "Active"} • {GUARDS.filter(gd=>guardArmed(gd)).length}/{GUARDS.length} armed</span>
                    </div>
                    <div className="text-[13px] font-mono text-[#8A8A8A] mt-1 truncate">{user?.email}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F0F0F] border border-[#1E1E1E] px-3 py-1.5 text-[11px] font-mono text-[#9A9A9A]"><Flame size={12} className="text-[#ffb000]"/>{({a:'Chasing losses',b:'Overtrading',c:'Leverage creep',d:'Giving back wins'} as any)[habitId] || 'Habit'} • {habitId.toUpperCase()}</span>
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-mono ${dash?.binanceConnected?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#1A1A1A] border-[#1E1E1E] text-[#6A6A6A]"}`}><span className={`h-1.5 w-1.5 rounded-full ${dash?.binanceConnected?"bg-[#A8D8A0] animate-pulse":"bg-[#5A5A5A]"}`}/>{dash?.binanceConnected?"Binance Live":"No Binance"}</span>
                    </div>
                  </div>
                  <button onClick={()=> handleNav("settings")} className="shrink-0 rounded-[12px] border border-[#1E1E1E] bg-[#141414] px-4 py-2.5 text-[12px] font-medium text-[#EDEDED] hover:bg-[#1A1A1A] hover:border-[#262626] transition-colors cursor-pointer">Edit in Settings</button>
                </div>

                {/* stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-4">
                    <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Trades</div>
                    <div className="mt-2 text-[22px] font-mono font-medium text-[#EDEDED]">{trades.length}</div>
                    <div className="text-[11px] font-mono text-[#5A5A5A] mt-1">{dash?.dailyTradeCount ?? 0} today • {dayPnlMap.cnt[toLocalIso(new Date().toISOString())]??0} tracked</div>
                  </div>
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-4">
                    <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Alerts</div>
                    <div className="mt-2 text-[22px] font-mono font-medium text-[#EDEDED]">{alerts.length}</div>
                    <div className="text-[11px] font-mono text-[#5A5A5A] mt-1">{(calBreachMap[toLocalIso(new Date().toISOString())]??0)} today • total</div>
                  </div>
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-4">
                    <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Equity</div>
                    <div className="mt-2 text-[22px] font-mono font-medium text-[#EDEDED]">{hasRealEquity ? `${currencySymbol()}${currentEquity!.toFixed(0)}` : <span className="text-[#5A5A5A]">—</span>}</div>
                    <div className={`text-[11px] font-mono mt-1 ${!hasRealEquity ? 'text-[#5A5A5A]' : (dash?.dailyRealizedPnl ?? 0)>0?'text-[#A8D8A0]':(dash?.dailyRealizedPnl ?? 0)<0?'text-[#E08A8A]':'text-[#8A8A8A]'}`}>{!hasRealEquity ? 'Connect Binance for live equity' : `${fmtMoney(dash?.dailyRealizedPnl ?? 0)} today`}</div>
                  </div>
                </div>

                {/* habit & fingerprint — hybrid smart */}
                <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[14px] font-medium tracking-tight text-[#EDEDED]">Habit & Fingerprint</h3>
                    <span className="text-[11px] font-mono text-[#5A5A5A]">Habit {habitId.toUpperCase()} • preset</span>
                  </div>
                  <div className="mt-4 grid gap-3">
                    <div className="rounded-[14px] border border-[#1E1E1E] bg-[#0F0F0F] p-4 flex items-start gap-3">
                      <span className="h-9 w-9 shrink-0 grid place-items-center rounded-[12px] bg-[#1A1508] border border-[#332A10] text-[#ffb000]"><Flame size={16}/></span>
                      <div>
                        <div className="text-[13px] font-medium text-[#EDEDED]">{({a:'I chase losses after a red day',b:'I overtrade and stack positions',c:'I use too much leverage',d:'I give back my winnings'} as any)[habitId]}</div>
                        <div className="text-[12px] leading-relaxed text-[#8A8A8A] mt-1">Your seatbelt is tuned to this habit. Change it in Settings — no rush.</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={()=> handleNav("settings")} className="flex-1 rounded-[12px] bg-[#EDEDED] py-2.5 text-[13px] font-medium text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer">Change habit in Settings</button>
                      <button onClick={()=> handleNav("calendar")} className="flex-1 rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] py-2.5 text-[13px] font-medium text-[#9A9A9A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer">View Calendar</button>
                    </div>
                  </div>
                </div>

                {/* connections */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-5 flex flex-col">
                    <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]"><KeyRound size={12}/> Binance Futures</div>
                    <div className="mt-3 flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${dash?.binanceConnected?"bg-[#A8D8A0] animate-pulse":"bg-[#5A5A5A]"}`}/>
                      <span className={`text-[13px] font-medium ${dash?.binanceConnected?"text-[#A8D8A0]":"text-[#8A8A8A]"}`}>{dash?.binanceConnected?"Connected":"Not connected"}</span>
                                          </div>
                    <div className="mt-2 text-[12px] text-[#6A6A6A] leading-relaxed flex-1">{dash?.binanceConnected?"Read-only • monitoring live":"Connect Binance to enable fingerprint."}</div>
                    <button onClick={openBinanceModal} className={`mt-3 w-full rounded-[10px] px-4 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${dash?.binanceConnected ? "border border-[#1E1E1E] bg-[#0F0F0F] text-[#9A9A9A] hover:text-[#EDEDED] hover:border-[#262626]" : "bg-[#EDEDED] text-[#0A0A0A] hover:bg-white"}`}>{dash?.binanceConnected ? "Manage Binance" : "Connect Binance"}</button>
                  </div>
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-5">
                    <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]"><Send size={12}/> Telegram</div>
                    <div className="mt-3 flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${telegramState==="linked"?"bg-[#A8D8A0]":"bg-[#5A5A5A]"}`}/>
                      <span className={`text-[13px] font-medium ${telegramState==="linked"?"text-[#A8D8A0]":"text-[#8A8A8A]"}`}>{telegramState==="linked"?"Connected":"Not connected"}</span>
                    </div>
                    <div className="mt-2 text-[12px] text-[#6A6A6A] leading-relaxed">{telegramState==="linked"?"Alerts arrive instantly in your chat.":"Connect Telegram to get guardrail alerts."}</div>
                  </div>
                </div>

                {/* Danger zone — delete account (permanent, cascades all data) */}
                <div className="rounded-[20px] border border-[#2A1A1A] bg-[#1A1212] p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium text-[#E08A8A]">Danger zone</div>
                      <div className="text-[12.5px] leading-relaxed text-[#8A8A8A] mt-1 max-w-[520px]">Deleting your account permanently removes your trades, guardrails, equity history, alerts and Telegram link. Your Binance API key is disconnected. This cannot be undone.</div>
                    </div>
                    <button onClick={()=>{ setShowDeleteAccount(true); setDeleteConfirmText("") }} className="shrink-0 inline-flex items-center gap-2 rounded-[12px] border border-[#3A1A1A] bg-[#241414] px-5 py-2.5 text-[13px] font-medium text-[#E08A8A] hover:bg-[#2E1818] hover:border-[#4A2222] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E08A8A]/40"><AlertCircle size={14}/> Delete account</button>
                  </div>
                </div>
              </div>
            ) : route==="settings" ? (
              <div className="max-w-[900px] mx-auto p-4 lg:p-6 space-y-6">
                <div>
                  <h1 className="text-[22px] font-medium tracking-tight text-[#EDEDED]">Settings</h1>
                  <p className="text-[13px] text-[#8A8A8A] mt-1">Tune your seatbelt — habit, guardrails, and system. Changes are live, no rush.</p>
                </div>

                {/* Hybrid Smart: Guardrail Health Check — top, actionable */}
                {(()=>{ const habitGuards: Record<string,string[]> = { a:['cooldown_after_loss','daily_loss_limit','max_trades_per_day'], b:['max_trades_per_day','max_open_positions','cooldown_after_loss'], c:['max_leverage','position_size_limit','daily_loss_limit'], d:['daily_profit_target','daily_loss_limit','cooldown_after_loss'] }; const rec=(habitGuards[habitId]||[]); const armedRec=rec.filter(id=> guardrailConfigs.find(c=>c.id===id)?.armed).length; const pct=rec.length? Math.round((armedRec/rec.length)*100):0; const totalArmed=guardrailConfigs.filter(c=>c.armed).length; return (
                  <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2"><span className="h-7 w-7 grid place-items-center rounded-full bg-[#1A1508] border border-[#332A10] text-[#ffb000]"><Shield size={14}/></span><span className="text-[13px] font-medium tracking-tight text-[#EDEDED]">Guardrail Health Check</span><span className={`ml-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono ${pct===100?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":pct>=50?"bg-[#1A1508] border-[#332A10] text-[#ffb000]":"bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]"}`}>{pct}%</span></div>
                        <div className="text-[12.5px] leading-relaxed text-[#8A8A8A] mt-1.5">{pct===100?"All habit guards armed — elite discipline.":` ${armedRec}/${rec.length} habit guards armed • ${totalArmed}/${GUARDS.length} total. Tap to fix.`}</div>
                      </div>
                      <button onClick={()=> handleNav("guardrails")} className="hidden sm:inline-flex shrink-0 rounded-[10px] bg-[#EDEDED] px-4 py-2 text-[12px] font-medium text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer">Review</button>
                    </div>
                    <div className="mt-4 h-1.5 rounded-full bg-[#1E1E1E] overflow-hidden"><div className={`h-full rounded-full transition-all duration-500 ${pct===100?"bg-[#A8D8A0]":pct>=50?"bg-[#ffb000]":"bg-[#E08A8A]"}`} style={{width:`${pct}%`}} /></div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {rec.map(id=>{
                        const g=getGuardrailById(id); const cfg=guardrailConfigs.find(c=>c.id===id); if(!g) return null;
                        return <span key={id} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono ${cfg?.armed?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#1A1A1A] border-[#1E1E1E] text-[#6A6A6A]"}`}><span className={`h-1.5 w-1.5 rounded-full ${cfg?.armed?"bg-[#A8D8A0]":cfg?.triggered?"bg-[#E08A8A]":"bg-[#3A3A3A]"}`}/>{g.short} {cfg?.armed?`${cfg.value}${g.unit}`:"off"}</span>
                      })}
                    </div>
                    <button onClick={()=> handleNav("guardrails")} className="sm:hidden mt-4 w-full rounded-[12px] bg-[#EDEDED] py-2.5 text-[13px] font-medium text-[#0A0A0A]">Review guardrails</button>
                  </div>
                )})()}

                {/* Plan — hidden in free mode (no billing mentioned) */}
                {BILLING_ENABLED && (
                <div className="rounded-[20px] border border-[#1E1E1E] bg-[#141414] p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wide text-[#7A7A7A]">Plan</div>
                      <div className="mt-3 flex items-center gap-2.5"><span className={`text-[20px] font-medium tracking-tight ${tier==="pro" ? (isTrial ? "text-[#ffb000]" : "text-[#A8D8A0]") : "text-[#EDEDED]"}`}>{tier==="pro" ? (isTrial ? "Trial" : "Pro") : "Free"}</span>{isTrial && trialEndsAt && <span className="rounded-full px-2.5 py-1 text-[10px] font-mono border border-[#332A10] bg-[#1A1508] text-[#ffb000]">{Math.max(0, Math.ceil((new Date(trialEndsAt).getTime()-Date.now())/86400000))}d left · all 7 unlocked</span>}{!isTrial && tier==="free" && <span className="rounded-full px-2.5 py-1 text-[10px] font-mono border border-[#2A2410] bg-[#241F0E] text-[#E8C85A]">Daily Loss Limit only</span>}</div>
                      <div className="mt-2 text-[12.5px] leading-relaxed text-[#8A8A8A] max-w-[520px]">{tier==="pro" ? (isTrial ? `Trial — all 7 guards unlocked for ${trialEndsAt ? Math.max(0, Math.ceil((new Date(trialEndsAt).getTime()-Date.now())/86400000)) : 3} more day(s). Upgrade before it ends.` : "All 7 guards unlocked. Manage or cancel anytime in billing.") : "Upgrade to arm all 7 — revenge, overtrade, liquidation, and giveback protection. Seatbelt, not handcuffs."}</div>
                    </div>
                    <button onClick={tier==="pro"?handleOpenBilling:handleUpgrade} className="shrink-0 rounded-[12px] bg-[#EDEDED] px-5 py-2.5 text-[13px] font-medium text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50">{tier==="pro"?"Manage billing":"Upgrade to Pro — $9.90/mo"}</button>
                  </div>
                </div>
                )}

                {/* Preferences — timezone & currency, server-persisted */}
                <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] p-6">
                  <div className="flex items-center gap-2"><Timer size={14} className="text-[#ffb000]"/><span className="text-[13px] font-medium tracking-tight text-[#EDEDED]">Timezone & Currency</span><span className="ml-auto text-[11px] font-mono text-[#5A5A5A]">{prefsSaving ? "Saving…" : "Saved to your account"}</span></div>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-[11px] font-mono uppercase tracking-wide font-medium text-[#6A6A6A]">Timezone</span>
                      <select
                        value={timezone}
                        onChange={e=> void handleUpdatePreferences({ timezone: e.target.value })}
                        disabled={prefsSaving}
                        className="mt-2 w-full rounded-[12px] border border-[#232323] bg-[#0F0F0F] px-4 py-3 text-[13px] text-[#EDEDED] outline-none focus:border-[#2A2A2A] disabled:opacity-50 cursor-pointer appearance-none"
                      >
                        {!COMMON_TIMEZONES.includes(timezone as any) && <option value={timezone}>{timezone}</option>}
                        {COMMON_TIMEZONES.map(tz=> <option key={tz} value={tz}>{tz}</option>)}
                        {(() => {
                          // include browser-detected zone if not in the common list
                          const detected = detectUserTimezone()
                          if (!COMMON_TIMEZONES.includes(detected as any) && detected !== timezone) return <option value={detected}>{detected} (detected)</option>
                          return null
                        })()}
                      </select>
                      <span className="mt-2 block text-[11px] leading-relaxed text-[#6A6A6A]">Daily guardrails reset at midnight in this timezone.</span>
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-mono uppercase tracking-wide font-medium text-[#6A6A6A]">Currency</span>
                      <select
                        value={currency}
                        onChange={e=> void handleUpdatePreferences({ currency: e.target.value })}
                        disabled={prefsSaving}
                        className="mt-2 w-full rounded-[12px] border border-[#232323] bg-[#0F0F0F] px-4 py-3 text-[13px] text-[#EDEDED] outline-none focus:border-[#2A2A2A] disabled:opacity-50 cursor-pointer appearance-none"
                      >
                        {SUPPORTED_CURRENCIES.map(c=> <option key={c} value={c}>{c}</option>)}
                      </select>
                      <span className="mt-2 block text-[11px] leading-relaxed text-[#6A6A6A]">Display only — values are tracked in USDT and shown with your symbol ({currencySymbol()}).</span>
                    </label>
                  </div>
                </div>

                {/* Habit & Preset — smart hybrid: change habit + apply preset without leaving */}
                <div className="rounded-[20px] border border-[#1E1E1E] bg-[#121212] p-6">
                  <div className="flex items-center gap-2"><Flame size={14} className="text-[#ffb000]"/><span className="text-[13px] font-medium tracking-tight text-[#EDEDED]">Habit & Preset</span><span className="ml-auto text-[11px] font-mono text-[#5A5A5A]">Hybrid — habit + fingerprint</span></div>
                  <div className="mt-4 grid gap-2.5">
                    {([
                      {id:'a', label:'I chase losses after a red day', desc:'Revenge trading — cooldown saves you'},
                      {id:'b', label:'I overtrade and stack positions', desc:'High frequency — cap trades & open'},
                      {id:'c', label:'I use too much leverage', desc:'Leverage creep — cap & size'},
                      {id:'d', label:'I give back my winnings', desc:'No exit plan — lock profit'},
                    ] as const).map(h=>{
                      const active=habitId===h.id
                      return (
                        <button key={h.id} onClick={()=> setHabitId(h.id)} className={`text-left rounded-[14px] border p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/30 ${active?"border-[#EDEDED] bg-[#1A1A1A]":"border-[#1E1E1E] bg-[#0F0F0F] hover:bg-[#141414] hover:border-[#262626]"}`}>
                          <div><div className="text-[13px] font-medium text-[#EDEDED]">{h.label}</div><div className="text-[11px] font-mono text-[#6A6A6A] mt-0.5">{h.desc}</div></div>
                          {active ? <span className="h-6 w-6 grid place-items-center rounded-full bg-[#EDEDED] text-[#0A0A0A]"><Check size={12} strokeWidth={3}/></span> : <span className="h-6 w-6 grid place-items-center rounded-full border border-[#1E1E1E] bg-[#141414] text-[#3A3A3A]"><ChevronRight size={12}/></span>}
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-4 flex flex-col sm:flex-row gap-2">
                    <button onClick={async()=>{
                      if(onboardingDone && !dash?.binanceConnected){
                        pushToast({ id:"need-binance-preset", title:"Connect Binance first", detail:"Connect your read-only key before arming guardrails.", accent:"amber", persistent:true })
                        openBinanceModal()
                        return
                      }
                      const m: Record<string,Array<{guardrail_id:string,value:number}>> = { a:[{guardrail_id:'cooldown_after_loss',value:45},{guardrail_id:'daily_loss_limit',value:120},{guardrail_id:'max_trades_per_day',value:6}], b:[{guardrail_id:'max_trades_per_day',value:5},{guardrail_id:'max_open_positions',value:1},{guardrail_id:'cooldown_after_loss',value:20}], c:[{guardrail_id:'max_leverage',value:8},{guardrail_id:'position_size_limit',value:15},{guardrail_id:'daily_loss_limit',value:100}], d:[{guardrail_id:'daily_profit_target',value:250},{guardrail_id:'daily_loss_limit',value:90},{guardrail_id:'cooldown_after_loss',value:30}] }
                      const raw=(m[habitId]||m.a).map(p=>({guardrail_id:p.guardrail_id, enabled:true, value:p.value}))
                      const toArm=raw.filter(t=>{ const d=getGuardrailById(t.guardrail_id); return d? canUseRule(d):false })
                      if(!toArm.length){ if(BILLING_ENABLED) handleUpgrade(); return }
                      setGuardrailConfigs(prev=> prev.map(c=>{ const hit=toArm.find(t=>t.guardrail_id===c.id); return hit? {...c, armed:true, value:hit.value}:c }))
                      try{ await api.bulkGuardrails(token, toArm.map(t=>({guardrail_id:t.guardrail_id, enabled:true, value:t.value}))); pushToast({id:"habit-apply", title:"Habit preset applied", detail:`Armed ${toArm.map(t=>getGuardrailById(t.guardrail_id)?.short).join(" + ")} — tweak in Guardrails anytime.`, accent:"green"}) } catch(e:any){ pushToast({id:"habit-apply-fail", title:"Couldn’t apply", detail:String(e?.message||e), accent:"red", persistent:true}) }
                    }} className="flex-1 rounded-[12px] bg-[#EDEDED] py-3 text-[13px] font-medium text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer">Apply habit preset</button>
                    <button onClick={()=> handleNav("guardrails")} className="flex-1 rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] py-3 text-[13px] font-medium text-[#9A9A9A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer">Open Guardrails</button>
                  </div>
                  {BILLING_ENABLED ? <div className="mt-2 text-[11px] font-mono text-[#5A5A5A] text-center">No rush — you can change habit anytime. Preset respects your plan (Free = Loss Limit only).</div> : <div className="mt-2 text-[11px] font-mono text-[#5A5A5A] text-center">No rush — you can change habit anytime.</div>}
                </div>

                {/* Connections */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-5 flex flex-col">
                    <div className="flex items-center justify-between"><span className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A] flex items-center gap-1.5"><KeyRound size={12}/> Binance</span><span className={`h-2 w-2 rounded-full ${dash?.binanceConnected?"bg-[#A8D8A0] animate-pulse":"bg-[#5A5A5A]"}`}/></div>
                    <div className={`mt-3 text-[14px] font-medium ${dash?.binanceConnected?"text-[#A8D8A0]":"text-[#8A8A8A]"}`}>{dash?.binanceConnected?"Connected":"Not connected"}</div>
                    <div className="text-[12px] text-[#6A6A6A] mt-1 leading-relaxed flex-1">{dash?.binanceConnected?"Read-only • auto-detect Live/Demo":"Connect Binance to enable discipline heatmap & fingerprint."}</div>
                    <div className="mt-3 text-[11px] font-mono text-[#5A5A5A]">{dash?.binanceConnected && dash.lastMessageAt ? `Last ping ${fmtTime(new Date(dash.lastMessageAt).toISOString())}` : "No history yet"}</div>
                    <button onClick={openBinanceModal} className={`mt-3 w-full rounded-[10px] px-4 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${dash?.binanceConnected ? "border border-[#1E1E1E] bg-[#0F0F0F] text-[#9A9A9A] hover:text-[#EDEDED] hover:border-[#262626]" : "bg-[#EDEDED] text-[#0A0A0A] hover:bg-white"}`}>{dash?.binanceConnected ? "Manage Binance" : "Connect Binance"}</button>
                  </div>
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-5">
                    <div className="flex items-center justify-between"><span className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A] flex items-center gap-1.5"><Send size={12}/> Telegram</span><span className={`h-2 w-2 rounded-full ${telegramState==="linked"?"bg-[#A8D8A0]":"bg-[#5A5A5A]"}`}/></div>
                    <div className={`mt-3 text-[14px] font-medium ${telegramState==="linked"?"text-[#A8D8A0]":"text-[#8A8A8A]"}`}>{telegramState==="linked"?"Connected":"Not connected"}</div>
                    <div className="text-[12px] text-[#6A6A6A] mt-1 leading-relaxed">{telegramState==="linked"?"Alerts arrive instantly.":"Connect to get guardrail alerts in chat."}</div>
                    {telegramState!=="linked" && <button onClick={handleConnectTelegram} className="mt-3 text-[12px] font-medium text-[#7EC8F0] hover:text-[#A8D8F0] transition-colors">Connect Telegram →</button>}
                  </div>
                </div>

                {/* App info — moved from sidebar */}
                <div className="rounded-[16px] border border-[#1E1E1E] bg-[#0F0F0F] p-5">
                  <div className="flex items-center gap-2 text-[13px] font-medium text-[#EDEDED]"><Shield size={14} className="text-[#ffb000]"/> TradenceLab <span className="text-[#6A6A6A] font-mono text-[11px]">• Seatbelt • Risk system</span></div>
                  <div className="text-[12px] leading-relaxed text-[#6A6A6A] mt-1">Alerts only — we never trade or withdraw. Revoke API keys anytime in Binance. Your fingerprint is templated, capped at 100, and stays on your account.</div>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-mono">
                    <span className="rounded-full border border-[#1E1E1E] bg-[#141414] px-2.5 py-1 text-[#6A6A6A]">v1.0 • hybrid smart</span>
                    <a href="/terms" className="rounded-full border border-[#1E1E1E] bg-[#141414] px-2.5 py-1 text-[#8A8A8A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors">Terms & Privacy</a>
                  </div>
                </div>

                {/* Danger zone — logout moved from sidebar */}
                <div className="rounded-[20px] border border-[#2A1A1A] bg-[#1A1212] p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium text-[#E08A8A]">Danger zone</div>
                      <div className="text-[12.5px] leading-relaxed text-[#8A8A8A] mt-1 max-w-[520px]">Sign out ends your session on this device. Your guardrails and fingerprint stay saved.</div>
                    </div>
                    <button onClick={handleSignOut} className="shrink-0 inline-flex items-center gap-2 rounded-[12px] bg-[#E08A8A] px-5 py-2.5 text-[13px] font-medium text-[#0A0A0A] hover:bg-[#E8A8A8] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E08A8A]/40"><LogOut size={14}/> Sign out</button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md lg:hidden" onClick={()=>setMenuOpen(false)}>
            <motion.div initial={{x:"-100%"}} animate={{x:0}} exit={{x:"-100%"}} transition={{type:"spring", damping:30, stiffness:320}} className="absolute left-0 top-0 h-[100dvh] w-[300px] max-w-[86vw] bg-[#0F0F0F] border-r border-[#1E1E1E] flex flex-col shadow-[8px_0_32px_rgba(0,0,0,0.4)]" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Navigation">
              <div className="h-[60px] flex items-center justify-between px-5 border-b border-[#1E1E1E] shrink-0">
                <Logo size="small" gap="gap-1" />
                <button onClick={()=>setMenuOpen(false)} aria-label="Close menu" className="h-9 w-9 grid place-items-center rounded-full border border-[#1E1E1E] bg-[#141414] text-[#7A7A7A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50"><X size={16}/></button>
              </div>
              <div className="mx-auto mt-3 h-1 w-9 rounded-full bg-[#262626] lg:hidden" />
              <div className="p-3 space-y-1 flex-1 overflow-y-auto">
                {NAV_ITEMS.filter(i=>i.id!=="settings").map(item=>{
                  const active=route===item.id
                  const Icon=item.icon as any
                  return <button key={item.id} onClick={()=>{ handleNav(item.id); setMenuOpen(false) }} aria-current={active ? "page" : undefined} className={`w-full group flex items-center justify-between rounded-[12px] px-3.5 py-[11px] min-h-[44px] border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 ${active?"bg-[#1A1A1A] border-[#262626] text-[#EDEDED]":"border-transparent text-[#7A7A7A] hover:bg-[#141414] hover:text-[#EDEDED] hover:border-[#1E1E1E]"}`}><span className="flex items-center gap-3"><Icon size={18}/><span className="text-[13px] capitalize">{item.label}</span></span><ChevronRight size={14} className={active ? "text-[#4A4A4A]" : "text-[#3A3A3A] group-hover:text-[#6A6A6A]"} /></button>
                })}
              </div>
              {/* Pinned Settings — always visible without scroll (no avatar footer) */}
              <div className="shrink-0 p-3 border-t border-[#1E1E1E] bg-[#0F0F0F]">
                <button onClick={()=>{ handleNav("settings"); setMenuOpen(false) }} aria-current={route==="settings" ? "page" : undefined} className={`w-full group flex items-center justify-between rounded-[12px] px-3.5 py-[11px] min-h-[44px] border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 ${route==="settings" ? "bg-[#1A1A1A] border-[#262626] text-[#EDEDED]" : "border-transparent text-[#7A7A7A] hover:bg-[#141414] hover:text-[#EDEDED] hover:border-[#1E1E1E]"}`}>
                  <span className="flex items-center gap-3"><SettingsIcon size={18}/><span className="text-[13px]">Settings</span></span>
                  <ChevronRight size={14} className={route==="settings" ? "text-[#4A4A4A]" : "text-[#3A3A3A] group-hover:text-[#6A6A6A]"} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- Redesigned Drawer — 1:1, placeholder-only, dirty check, responsive (bottom on mobile, side on desktop), UI/UX Pro Max --- */}
      <AnimatePresence>
        {selectedGuardrail && (()=> {
          const origCfg = guardrailConfigs.find(c=>c.id===selectedGuardrail.id)
          const origArmed = !!origCfg?.armed
          const origValue = origCfg ? Number(origCfg.value) : selectedGuardrail.defaultValue
          const isLocked = !canUseRule(selectedGuardrail)
          void isLocked
          const isRecommended = ((): boolean => {
            const m: Record<string,string[]> = { a:['cooldown_after_loss','daily_loss_limit','max_trades_per_day'], b:['max_trades_per_day','max_open_positions','cooldown_after_loss'], c:['max_leverage','position_size_limit','daily_loss_limit'], d:['daily_profit_target','daily_loss_limit','cooldown_after_loss'] }
            return (m[habitId]||[]).includes(selectedGuardrail.id)
          })()
          const effectiveValue = draftValue === "" || draftValue === undefined ? origValue : Number(draftValue)
          const dirty = draftArmed !== origArmed || (draftValue !== "" && Number(draftValue) !== origValue) || (draftValue2 !== undefined && draftValue2 !== origCfg?.value2)
          // keep hasUnsaved in sync for nav guard (no extra render loop)
          if (dirty !== hasUnsaved) { setTimeout(()=> setHasUnsaved(dirty), 0) }
          const presets = (()=>{
            const min=selectedGuardrail.min, max=selectedGuardrail.max, def=selectedGuardrail.defaultValue
            return [
              { label:"Conservative", value: Math.round(min + (def-min)*0.35) },
              { label:"Balanced", value: def },
              { label:"Aggressive", value: Math.round(def + (max-def)*0.35) },
            ].map(p=> ({...p, value: Math.max(min, Math.min(max, p.value))}))
          })()
          const previewText = (()=>{
            if(!draftArmed && !origArmed) return null
            const v = effectiveValue
            switch(selectedGuardrail.id){
              case 'daily_loss_limit': return `If you’re -${currencySymbol()}${v} today, next trade is blocked. Telegram alerts instantly. Resets at midnight, your timezone (${timezone}).`
              case 'max_leverage': return `${v}× max — a ${currencySymbol()}1,000 position uses ${currencySymbol()}${Math.round(1000/v)} margin. Above ${v}× is blocked on open.`
              case 'cooldown_after_loss': return `After a losing trade, you’re paused ${v} min. No revenge click.`
              case 'max_trades_per_day': return `Day cap ${v} trades — trade #${v+1} is blocked until midnight, your timezone (${timezone}).`
              case 'daily_profit_target': return `When +${currencySymbol()}${v} today, we nudge to lock in. Helps stop giveback.`
              case 'max_open_positions': return `Hold max ${v} positions — position #${v+1} is blocked on open.`
              case 'position_size_limit': return hasRealEquity ? `Single position max ${v}% of equity — ${currencySymbol()}${Math.round(currentEquity!*v/100)} at current equity.` : `Single position max ${v}% of equity — connect Binance to see value.`

              default: return null
            }
          })()
          return (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-40 bg-black/60 backdrop-blur-md flex items-end lg:items-stretch lg:justify-end" onClick={()=>{ if(dirty){ setPendingNav(null); setShowDiscard(true)} else setSelectedGuardrail(null)}}>
            <motion.div
              initial={{y:24, opacity:0}} animate={{y:0, opacity:1}} exit={{y:24, opacity:0}}
              transition={{type:"spring", damping:28, stiffness:320}}
              className="w-full lg:w-[440px] lg:max-w-[480px] max-h-[92vh] lg:max-h-none lg:h-full bg-[#0F0F0F] border-t lg:border-t-0 lg:border-l border-[#1E1E1E] rounded-t-[24px] lg:rounded-none lg:rounded-l-[24px] flex flex-col overflow-hidden shadow-[0_-16px_48px_rgba(0,0,0,0.5)] lg:shadow-[-16px_0_48px_rgba(0,0,0,0.5)]"
              onClick={e=>e.stopPropagation()}
            >
              {/* header — 44px touch targets, focus rings */}
              <div className="shrink-0 sticky top-0 z-10 bg-[#0F0F0F]/95 backdrop-blur-xl border-b border-[#1E1E1E] px-4 sm:px-6 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button onClick={()=>{ if(dirty){ setPendingNav(null); setShowDiscard(true)} else setSelectedGuardrail(null)}} aria-label="Close" className="h-11 w-11 shrink-0 grid place-items-center rounded-[12px] border border-[#222] bg-[#1A1A1A] text-[#7A7A7A] hover:text-[#EDEDED] hover:border-[#2A2A2A] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 cursor-pointer">
                      <ChevronLeft size={18} />
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[15px] font-medium tracking-tight text-[#EDEDED] leading-none truncate">{selectedGuardrail.name}</span>
                        {isRecommended && <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#1A1508] border border-[#332A10] px-2 py-0.5 text-[9px] font-mono uppercase tracking-wide text-[#ffb000]"><Flame size={9}/> For you</span>}
                      </div>
                      <div className="text-[11px] font-mono text-[#6A6A6A] mt-1 truncate">{selectedGuardrail.short} • {selectedGuardrail.reset}</div>
                    </div>
                  </div>
                  <span className={`hidden sm:inline-flex shrink-0 items-center justify-center min-h-[28px] px-3 rounded-full border text-[11px] font-mono font-medium ${origCfg?.triggered ? "bg-[#1A1212] border-[#3A1A1A] text-[#E08A8A]" : origCfg?.armed ? "bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]" : "bg-[#1A1A1A] border-[#222] text-[#6A6A6A]"}`}>
                    {origCfg?.triggered ? "Triggered" : origCfg?.armed ? "Armed" : "Off"}
                  </span>
                </div>
                {/* mobile drag handle — affordance */}
                <div className="mx-auto mt-3 h-1 w-9 rounded-full bg-[#262626] lg:hidden" />
              </div>

              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-5">
                    <p className="text-[13.5px] leading-relaxed text-[#9A9A9A]">{selectedGuardrail.description}</p>

                    {isRecommended && (
                      <div className="flex items-start gap-2.5 rounded-[12px] border border-[#332A10] bg-[#1A1508] px-3.5 py-3">
                        <Flame size={14} className="text-[#ffb000] shrink-0 mt-0.5" />
                        <div className="text-[12px] leading-relaxed text-[#E8C85A]"><span className="font-medium text-[#ffb000]">Recommended for your habit</span> — {habitId==='a'?'You chase losses — this cooldown saves the day after.': habitId==='b'?'You stack trades — this cap stops fee bleed.': habitId==='c'?'You push leverage — this keeps you alive.':'You give back wins — this locks profit.'}</div>
                      </div>
                    )}

                    {/* Enable */}
                    <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[13px] font-medium text-[#EDEDED]">Enabled</div>
                          <div className="text-[11px] font-mono text-[#6A6A6A] mt-0.5">{draftArmed ? "Guard will block and alert" : "Guard is off — no checks"}</div>
                        </div>
                        <button
                          onClick={()=> {
                            if(!draftArmed && onboardingDone && !dash?.binanceConnected){
                              pushToast({ id:"need-binance", title:"Connect Binance to enable", detail:"Guardrails need your live balance. Connect a read-only key first.", accent:"amber", persistent:true })
                              openBinanceModal()
                              return
                            }
                            setDraftArmed(v=>!v)
                          }}
                          role="switch"
                          aria-checked={draftArmed}
                          aria-label="Enable guardrail"
                          className={`relative h-7 w-[52px] shrink-0 rounded-full p-0.5 transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 ${draftArmed ? "bg-[#EDEDED]" : "bg-[#262626]"}`}
                        >
                          <span className={`block h-6 w-6 rounded-full shadow-sm transition-transform duration-200 ${draftArmed ? "translate-x-[24px] bg-[#0A0A0A]" : "translate-x-0 bg-[#5A5A5A]"}`} />
                        </button>
                      </div>
                    </div>

                    {/* Value — placeholder only, dirty check, range + number */}
                    <div className={`rounded-[16px] border bg-[#141414] p-4 sm:p-5 transition-opacity ${draftArmed ? "border-[#1E1E1E] opacity-100" : "border-[#1E1E1E] opacity-60"}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[#EDEDED]">Limit</span>
                        <span className="text-[11px] font-mono text-[#5A5A5A]">Range {selectedGuardrail.min}–{selectedGuardrail.max}{selectedGuardrail.unit}</span>
                      </div>

                      {/* quick presets — nice to have, habit-aware */}
                      <div className="mt-3 flex gap-1.5 flex-wrap">
                        {presets.map(p=>{
                          const active = effectiveValue === p.value
                          const isHabitPick = isRecommended && p.label==="Balanced"
                          return (
                            <button
                              key={p.label}
                              onClick={()=> setDraftValue(String(p.value))}
                              className={`rounded-full border px-3 py-1.5 text-[11px] font-mono font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40 ${active ? "bg-[#EDEDED] border-[#EDEDED] text-[#0A0A0A]" : "bg-[#0F0F0F] border-[#262626] text-[#7A7A7A] hover:border-[#2A2A2A] hover:text-[#EDEDED]"}`}
                            >
                              {p.label} · {p.value}{selectedGuardrail.unit}{isHabitPick ? " ★" : ""}
                            </button>
                          )
                        })}
                      </div>

                      <div className="mt-4">
                        <input
                          type="range"
                          min={selectedGuardrail.min}
                          max={selectedGuardrail.max}
                          step={selectedGuardrail.step}
                          value={effectiveValue}
                          onChange={e=> setDraftValue(e.target.value)}
                          disabled={!draftArmed}
                          className="w-full accent-[#EDEDED] h-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          aria-label={`${selectedGuardrail.name} limit`}
                        />
                        <div className="mt-3 flex items-center gap-3">
                          <div className="relative flex-1 max-w-[180px]">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={draftValue}
                              placeholder={String(origValue)}
                              onChange={e=> setDraftValue(e.target.value)}
                              disabled={!draftArmed}
                              min={selectedGuardrail.min}
                              max={selectedGuardrail.max}
                              step={selectedGuardrail.step}
                              className="w-full rounded-[12px] border border-[#222] bg-[#0F0F0F] px-3.5 py-3 pr-10 text-[14px] font-mono font-medium text-[#EDEDED] placeholder:text-[#4A4A4A] outline-none focus:border-[#2A2A2A] focus:ring-1 focus:ring-[#ffb000]/20 disabled:opacity-40 disabled:cursor-not-allowed"
                              aria-label={`${selectedGuardrail.name} value`}
                            />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-mono text-[#5A5A5A]">{selectedGuardrail.unit}</span>
                          </div>
                          <span className="hidden sm:inline text-[11px] font-mono text-[#5A5A5A]">Default {selectedGuardrail.defaultValue}{selectedGuardrail.unit}</span>
                        </div>
                        <div className="mt-2 text-[11px] font-mono text-[#5A5A5A]">Leave empty to keep <span className="text-[#8A8A8A]">{origValue}{selectedGuardrail.unit}</span> • dirty check enables Save only when changed</div>
                      </div>

                      {/* live preview — what this does, nice to have */}
                      {previewText && (
                        <div className="mt-4 flex gap-2.5 rounded-[12px] border border-[#1E1E1E] bg-[#0F0F0F] px-3.5 py-3">
                          <Info size={14} className="text-[#6A6A6A] shrink-0 mt-0.5" />
                          <span className="text-[12px] leading-relaxed text-[#8A8A8A]">{previewText}</span>
                        </div>
                      )}
                    </div>

                    {/* meta */}
                    <div className="flex items-center gap-2 text-[11px] font-mono text-[#5A5A5A]">
                      <Timer size={12} />
                      <span>{selectedGuardrail.reset}</span>
                      <span className="h-1 w-1 rounded-full bg-[#2A2A2A]" />
                      <span className={selectedGuardrail.severity==='critical'?'text-[#E08A8A]':selectedGuardrail.severity==='warning'?'text-[#E8C85A]':'text-[#7A7A7A]'}>{selectedGuardrail.severity}</span>
                    </div>
              </div>

              {/* footer — Save disabled unless dirty (1:1), 44px targets */}
              <div className="shrink-0 sticky bottom-0 bg-[#0F0F0F]/95 backdrop-blur-xl border-t border-[#1E1E1E] p-4 sm:px-6 flex gap-2.5">
                <button
                  onClick={()=>{ if(dirty){ setPendingNav(null); setShowDiscard(true)} else setSelectedGuardrail(null)}}
                  className="flex-1 min-h-[44px] rounded-[12px] border border-[#1E1E1E] bg-[#1A1A1A] px-5 py-3 text-[13px] font-medium text-[#9A9A9A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40"
                >
                  Cancel
                </button>
                <button
                  disabled={!dirty}
                  onClick={()=>{
                    const v = draftValue === "" ? origValue : Number(draftValue)
                    void handleSaveGuardrail(selectedGuardrail, v, draftValue2, draftArmed)
                    // handleSaveGuardrail pitches upgrade when locked; keep drawer open for locked? Close anyway and let upgrade modal show
                    setSelectedGuardrail(null)
                    setHasUnsaved(false)
                  }}
                  className={`flex-1 min-h-[44px] rounded-[12px] px-5 py-3 text-[13px] font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40 ${!dirty ? "bg-[#1E1E1E] text-[#5A5A5A] cursor-not-allowed border border-[#1E1E1E]" : "bg-[#EDEDED] text-[#0A0A0A] hover:bg-white border border-[#EDEDED]"}`}
                >
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
          )})()
        }
      </AnimatePresence>

      <AnimatePresence>
        {selectedGuard && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-45 bg-black/60 backdrop-blur-md" onClick={()=>setSelectedGuard(null)}>
            <motion.div initial={{y:"100%"}} animate={{y:0}} exit={{y:"100%"}} transition={{type:"spring", damping:30, stiffness:320}} className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[24px] border-t border-[#1E1E1E] bg-[#121212]" onClick={e=>e.stopPropagation()}>
              <div className="sticky top-0 bg-[#121212]/95 backdrop-blur-xl border-b border-[#1E1E1E] px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3"><button onClick={()=>setSelectedGuard(null)} aria-label="Close" className="h-11 w-11 grid place-items-center rounded-[12px] border border-[#222] bg-[#1A1A1A] text-[#7A7A7A] hover:text-[#EDEDED] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40"><X size={15}/></button><div><div className="text-[15px] font-medium tracking-tight text-[#EDEDED]">{selectedGuard.name}</div><div className="text-[11px] font-mono text-[#6A6A6A] mt-0.5">{selectedGuard.tagline}</div></div></div>
                {(()=>{ const r=guardRules(selectedGuard)[0]; const c=r?guardrailConfigs.find(x=>x.id===r.id):null; const trig=!!c?.triggered; const armed=!!c?.armed; return <span className={`text-[11px] font-mono font-medium px-2.5 py-1 rounded-full border ${trig?"bg-[#1A1212] border-[#3A1A1A] text-[#E08A8A]":armed?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#1A1A1A] border-[#222] text-[#6A6A6A]"}`}>{trig?"Triggered":armed?"Armed":"Off"}</span>})()}
              </div>
              <div className="p-5 space-y-2.5">
                <p className="text-[13px] leading-relaxed text-[#9A9A9A] pb-1">{selectedGuard.description}</p>
                {guardRules(selectedGuard).map(g=>{
                  const cfg=guardrailConfigs.find(c=>c.id===g.id)
                  if(!cfg) return null
                  const locked=!canUseRule(g)
                  void locked
                  return (
                    <div key={g.id} className="flex items-center justify-between rounded-[12px] border p-4 gap-3 border-[#1E1E1E] bg-[#141414]">
                      <button onClick={()=>{ setSelectedGuardrail(g); setDraftValue(""); setDraftValue2(undefined); setDraftArmed(!!cfg?.armed); setHasUnsaved(false) }} className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer">
                        <span className="h-8 w-8 grid place-items-center rounded-[9px] bg-[#1A1A1A] border border-[#222] text-[10px] font-mono text-[#7A7A7A] shrink-0">{g.short}</span>
                        <div className="min-w-0"><div className="flex items-center gap-2 text-[13px] font-medium text-[#EDEDED]">{g.name}</div><div className="text-[10px] font-mono text-[#6A6A6A] mt-0.5 truncate">{g.reset}</div></div>
                      </button>
                      <div className="flex items-center gap-2 shrink-0"><button onClick={()=>{
                        const nextArmed=!cfg.armed
                        if(nextArmed && onboardingDone && !dash?.binanceConnected){
                          pushToast({ id:"need-binance", title:"Connect Binance to arm", detail:"Guardrails need your live balance. Connect a read-only key first.", accent:"amber", persistent:true })
                          openBinanceModal()
                          return
                        }
                        setGuardrailConfigs(prev=>prev.map(c=>c.id===g.id?{...c, armed:!c.armed, triggered:false}:c))
                      }} className={`h-6 w-11 rounded-full p-0.5 transition-all ${cfg.armed?"bg-[#EDEDED]":"bg-[#1E1E1E]"}`}><div className={`h-5 w-5 rounded-full shadow-sm transition-all ${cfg.armed?"translate-x-5 bg-[#0A0A0A]":"translate-x-0 bg-[#5A5A5A]"}`} /></button><GuardrailValueInput g={g} cfg={cfg} onChange={(id,v,v2)=>setGuardrailConfigs(prev=>prev.map(c=>c.id===id?{...c, value:v, value2:v2, triggered:false}:c))} /></div>
                    </div>
                  )
                })}
                <div className="pt-3 flex justify-end gap-2.5"><button onClick={()=>setSelectedGuard(null)} className="rounded-[11px] border border-[#1E1E1E] bg-[#1A1A1A] px-5 py-2.5 text-[13px] font-medium text-[#9A9A9A]">Close</button><button onClick={()=>{
                  if(BILLING_ENABLED){
                    const allRules=guardRules(selectedGuard)
                    const hasLockedEnabled=allRules.some(g=> !canUseRule(g) && (guardrailConfigs.find(c=>c.id===g.id)?.armed))
                    if(hasLockedEnabled){ handleUpgrade(); return }
                    const rules=allRules.filter(g=>canUseRule(g))
                    rules.forEach(g=>{ const cfg=guardrailConfigs.find(c=>c.id===g.id); if(cfg) void handleSaveGuardrail(g, cfg.value, cfg.value2, cfg.armed) }); setSelectedGuard(null)
                  } else {
                    guardRules(selectedGuard).forEach(g=>{ const cfg=guardrailConfigs.find(c=>c.id===g.id); if(cfg) void handleSaveGuardrail(g, cfg.value, cfg.value2, cfg.armed) }); setSelectedGuard(null)
                  } }} className="rounded-[11px] bg-[#EDEDED] px-5 py-2.5 text-[13px] font-medium text-[#0A0A0A]">Save guard</button></div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

            <AnimatePresence>
        {selectedTrade && (()=>{
          const tr=selectedTrade
          const iso=toLocalIso(tr.open_timestamp)
          const dayTrades=trades.filter(t=> toLocalIso(t.open_timestamp)===iso)
          const dayPnl=dayPnlMap.map[iso]??0
          const dayCnt=dayPnlMap.cnt[iso]??dayTrades.length
          const breaches=calBreachMap[iso]??0
          const srcAlerts=(calAlerts ?? alerts).filter(a=> toLocalIso(a.created_at)===iso)
          const breachGuardId = srcAlerts[0]?.template_id || (breaches>0 ? "cooldown_after_loss" : null)
          const breachGuard = breachGuardId ? getGuardrailById(breachGuardId) : null
          // Smart nudge — habit-aware
          let nudgeTitle="", nudgeDetail="", nudgeCta=""
          let nudgeGuard: GuardrailDef | null = null
          if(breaches>0 && breachGuard){
            nudgeTitle=`This day had ${breaches} breach${breaches>1?"es":""}`
            nudgeDetail= habitId==="a" ? `For you: ${breachGuard.name} would have blocked the next trade after the loss. Arm it to stop revenge clicks.` : `${breachGuard.name} would have blocked trade #${dayCnt+1} that day. Arm it?`
            nudgeCta=`Review ${breachGuard.short}`
            nudgeGuard=breachGuard
          } else if((tr.realized_pnl||0)<0 && dayCnt>=3 && breaches===0){
            const g=getGuardrailById("cooldown_after_loss")
            nudgeTitle= dayCnt>=5 ? "High trade count — pacing risk" : "Clean but busy day"
            nudgeDetail= habitId==="b" ? `You overtrade when busy — ${g?.name ?? "Cooldown"} at ${g?.defaultValue} min would keep pacing elite.` : `No breach, but ${dayCnt} trades in one day — elite pacing is 3-4. Cooldown keeps you sharp.`
            nudgeCta=g?`Review ${g.short}`:"View guardrails"
            nudgeGuard=g||null
          } else {
            nudgeTitle= breaches===0 && dayCnt>0 ? "Clean day — streak builder" : "Trade replay"
            nudgeDetail= `This trade is ${tr.realized_pnl!=null && tr.realized_pnl>=0 ? "a win":"a loss"} on a ${dayCnt} trade day. Keep the seatbelt on — it compounds.`
            nudgeCta=""
          }
          const dt=new Date(tr.open_timestamp)
          const closeDt=tr.close_timestamp? new Date(tr.close_timestamp): null
          const entryStr= tr.entry_price!=null ? `$${tr.entry_price.toLocaleString()}` : "—"
          const exitStr= tr.exit_price!=null ? `$${tr.exit_price.toLocaleString()}` : "open"
          return (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-40 bg-black/60 backdrop-blur-md flex items-end lg:items-stretch lg:justify-end" onClick={()=> setSelectedTrade(null)}>
              <motion.div
                initial={{y:24, opacity:0}} animate={{y:0, opacity:1}} exit={{y:24, opacity:0}}
                transition={{type:"spring", damping:28, stiffness:320}}
                className="w-full lg:w-[480px] lg:max-w-[520px] max-h-[92vh] lg:max-h-none lg:h-full bg-[#0F0F0F] border-t lg:border-t-0 lg:border-l border-[#1E1E1E] rounded-t-[24px] lg:rounded-none lg:rounded-l-[24px] flex flex-col overflow-hidden shadow-[0_-16px_48px_rgba(0,0,0,0.5)] lg:shadow-[-16px_0_48px_rgba(0,0,0,0.5)]"
                onClick={e=>e.stopPropagation()}
              >
                {/* header */}
                <div className="shrink-0 sticky top-0 z-10 bg-[#0F0F0F]/95 backdrop-blur-xl border-b border-[#1E1E1E] px-4 sm:px-6 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <button onClick={()=> setSelectedTrade(null)} aria-label="Close replay" className="h-11 w-11 shrink-0 grid place-items-center rounded-[12px] border border-[#222] bg-[#1A1A1A] text-[#7A7A7A] hover:text-[#EDEDED] hover:border-[#2A2A2A] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50 cursor-pointer">
                      <ChevronLeft size={18}/>
                    </button>
                    <div className="flex-1 min-w-0 text-right sm:text-left">
                      <div className="flex items-center justify-end sm:justify-start gap-2 flex-wrap">
                        <span className="text-[13px] font-medium text-[#EDEDED]">{tr.symbol}</span>
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium border ${tr.side==="LONG"?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":"bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]"}`}>{tr.side} {tr.leverage}×</span>
                        <span className={`text-[13px] font-mono font-medium ${tr.realized_pnl==null?"text-[#6A6A6A]":tr.realized_pnl>=0?"text-[#A8D8A0]":"text-[#E08A8A]"}`}>{tr.realized_pnl!=null?fmtMoney(tr.realized_pnl):"open"}</span>
                      </div>
                      <div className="text-[11px] font-mono text-[#6A6A6A] mt-1 truncate">{dt.toLocaleDateString("en-US",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})} • Day net {fmtShort(dayPnl)} ({dayCnt} trades){breaches>0 && <span className="text-[#E8C85A]"> • {breaches} alert{breaches>1?"s":""}</span>}</div>
                    </div>
                  </div>
                  <div className="mx-auto mt-3 h-1 w-9 rounded-full bg-[#262626] lg:hidden" />
                </div>

                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-5">
                  {/* Replay line */}
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-4 sm:p-5">
                    <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">Replay</div>
                    <div className="mt-3 flex flex-col gap-2 text-[13px] font-mono leading-relaxed">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F0F0F] border border-[#1E1E1E] px-2.5 py-1 text-[#EDEDED] text-[12px]"><span className="h-1.5 w-1.5 rounded-full bg-[#A8D8A0]"/> Open {fmtTime(tr.open_timestamp)} {entryStr}</span>
                        <span className="text-[#5A5A5A]">→</span>
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] ${tr.realized_pnl!=null && tr.realized_pnl>=0?"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]":tr.realized_pnl!=null && tr.realized_pnl<0?"bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]":"bg-[#0F0F0F] border-[#1E1E1E] text-[#6A6A6A]"}`}>Close {closeDt?fmtTime(tr.close_timestamp!):"open"} {exitStr} {tr.realized_pnl!=null?`(${fmtMoney(tr.realized_pnl)})`:""}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[#8A8A8A]">
                        <span className="rounded-full bg-[#0F0F0F] border border-[#1E1E1E] px-2.5 py-1">Notional {fmtShort(tr.notional)}</span>
                        <span className="rounded-full bg-[#0F0F0F] border border-[#1E1E1E] px-2.5 py-1">Lev {tr.leverage}×</span>
                        <span className="rounded-full bg-[#0F0F0F] border border-[#1E1E1E] px-2.5 py-1">{dayCnt} trades that day</span>
                      </div>
                    </div>
                    {dayTrades.length>1 && (
                      <div className="mt-4 space-y-2 max-h-[160px] overflow-y-auto pr-1">
                        <div className="text-[11px] font-mono uppercase tracking-wide text-[#6A6A6A]">That day — all {dayTrades.length} trades</div>
                        {dayTrades.slice(0,10).map(t=>(
                          <div key={t.id} className={`flex items-center justify-between rounded-[12px] border px-3 py-2.5 text-[12px] font-mono ${t.id===tr.id?"border-[#262626] bg-[#1A1A1A]":"border-[#1E1E1E] bg-[#0F0F0F]"}`}>
                            <span className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${t.realized_pnl!=null && t.realized_pnl>=0?"bg-[#A8D8A0]":t.realized_pnl!=null && t.realized_pnl<0?"bg-[#E08A8A]":"bg-[#5A5A5A]"}`}/>{fmtTime(t.open_timestamp)} {t.symbol} {t.side} {t.leverage}×</span>
                            <span className={`${t.realized_pnl==null?"text-[#6A6A6A]":t.realized_pnl>=0?"text-[#A8D8A0]":"text-[#E08A8A]"} font-medium`}>{t.realized_pnl!=null?fmtShort(t.realized_pnl):"open"}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Day context + breach */}
                  {breaches>0 ? (
                    <div className="rounded-[16px] border border-[#3A1A1A] bg-[#1A1212] p-4">
                      <div className="flex items-center gap-2 text-[12px] font-medium text-[#E08A8A]"><span className="h-2 w-2 rounded-full bg-[#E08A8A] animate-pulse"/>{breaches} guardrail alert{breaches>1?"s":""} that day</div>
                      <div className="mt-2 space-y-2 max-h-[160px] overflow-y-auto">
                        {srcAlerts.slice(0,5).map(a=>{
                          const g=getGuardrailById(a.template_id)
                          return <div key={a.id} className="rounded-[12px] border border-[#2A1A1A] bg-[#0F0F0F] p-3"><div className="flex items-center justify-between gap-2"><span className="text-[11px] font-mono text-[#5A5A5A]">{fmtDateTime(a.created_at)}</span><span className="text-[10px] font-mono px-2 py-0.5 rounded-full border bg-[#1A1212] border-[#2A1A1A] text-[#E08A8A]">{g?.short||a.severity}</span></div><div className="mt-1 text-[13px] leading-relaxed text-[#D0D0D0]"><span className="font-medium text-[#EDEDED]">{a.title}.</span> {a.body}</div></div>
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[16px] border border-[#1E3A1E] bg-[#0F1A0F] p-4">
                      <div className="flex items-center gap-2 text-[12px] font-medium text-[#A8D8A0]"><span className="h-2 w-2 rounded-full bg-[#A8D8A0]"/> No alerts — clean day</div>
                      <div className="text-[12px] leading-relaxed text-[#8A8A8A] mt-1">This is a streak day. Seatbelt held — keep it armed.</div>
                    </div>
                  )}

                  {/* Smart nudge — habit-aware */}
                  <div className="rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <span className={`h-9 w-9 shrink-0 grid place-items-center rounded-[12px] border ${breaches>0?"bg-[#1A1212] border-[#3A1A1A] text-[#E08A8A]":nudgeGuard?"bg-[#1A1508] border-[#332A10] text-[#ffb000]":"bg-[#1A1A1A] border-[#222] text-[#6A6A6A]"}`}><Shield size={16}/></span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-medium text-[#EDEDED] leading-snug">{nudgeTitle}</div>
                        <div className="text-[12.5px] leading-relaxed text-[#9A9A9A] mt-1">{nudgeDetail}</div>
                        {habitId && <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#0F0F0F] border border-[#1E1E1E] px-2.5 py-1 text-[11px] font-mono text-[#6A6A6A]"><Flame size={11} className="text-[#ffb000]"/> For you: {({a:"chasing losses",b:"overtrading",c:"leverage",d:"giveback"} as any)[habitId]}</div>}
                      </div>
                    </div>
                    {nudgeGuard && (
                      <button
                        onClick={()=>{ setSelectedTrade(null); handleNav("guardrails"); setTimeout(()=> setSelectedGuardrail(nudgeGuard), 150) }}
                        className="mt-4 w-full rounded-[12px] bg-[#EDEDED] py-3 text-[13px] font-medium text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40"
                      >
                        {nudgeCta} →
                      </button>
                    )}
                  </div>
                </div>

                <div className="shrink-0 sticky bottom-0 bg-[#0F0F0F]/95 backdrop-blur-xl border-t border-[#1E1E1E] p-4 sm:px-6 flex gap-2.5">
                  <button onClick={()=>{
                    const iso2=toLocalIso(tr.open_timestamp)
                    setSelectedTrade(null)
                    setCalSelected(iso2)
                    const d=new Date(iso2); setCalMonth(new Date(d.getFullYear(), d.getMonth(), 1))
                    handleNav("calendar")
                  }} className="flex-1 min-h-[44px] rounded-[12px] border border-[#1E1E1E] bg-[#1A1A1A] px-5 py-3 text-[13px] font-medium text-[#9A9A9A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40">
                    See day in Calendar
                  </button>
                  <button onClick={()=> setSelectedTrade(null)} className="flex-1 min-h-[44px] rounded-[12px] bg-[#EDEDED] px-5 py-3 text-[13px] font-medium text-[#0A0A0A] hover:bg-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/40">
                    Done
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )
        })()}
      </AnimatePresence>


      {BILLING_ENABLED && showUpgrade && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-2xl p-4"><div className="w-full max-w-[440px] rounded-[20px] border border-[#1E1E1E] bg-[#121212] p-7 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><h3 className="text-[18px] font-medium leading-tight tracking-tight text-[#EDEDED]">Upgrade to Pro</h3><p className="mt-1.5 text-[13px] text-[#8A8A8A]">Unlock all 7 guards and arm the rules that stop you from giving back your account.</p></div><button onClick={()=>setShowUpgrade(false)} className="h-9 w-9 grid place-items-center rounded-full border border-[#1E1E1E] bg-[#1A1A1A]"><X size={14} className="text-[#6A6A6A]"/></button></div><div className="mt-5 rounded-[14px] border border-[#1E1E1E] bg-[#141414] px-4 py-4"><div className="flex items-center justify-between"><div><div className="text-[14px] font-medium text-[#EDEDED]">Pro</div><div className="text-[11px] font-mono text-[#6A6A6A] mt-1">All 7 guards • Calendar • History • Daily summary</div></div><div className="text-right"><div className="text-[16px] font-mono font-medium text-[#EDEDED]">$9.90<span className="text-[11px] text-[#6A6A6A]">/mo</span></div><div className="text-[10px] font-mono text-[#6A6A6A] mt-0.5">Cancel anytime</div></div></div></div><button disabled={upgradeBusy} onClick={handleStartCheckout} className="mt-6 w-full rounded-[12px] bg-[#EDEDED] py-3.5 text-[14px] font-medium text-[#0A0A0A] disabled:opacity-60 flex items-center justify-center gap-2"><span>Continue to checkout</span>{upgradeBusy && <LoaderMorphing size={12} color="#0A0A0A" />}</button><p className="mt-3 text-[11px] leading-relaxed text-[#6A6A6A]">You'll be redirected to Lemon Squeezy to complete payment securely. Cancel anytime.</p></div></div>}

      {showDiscard && <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-md p-4"><div className="w-full max-w-[380px] rounded-[16px] border border-[#1E1E1E] bg-[#141414] p-6 shadow-2xl"><div className="text-[15px] font-medium tracking-tight text-[#EDEDED]">Unsaved changes</div><div className="text-[13px] text-[#8A8A8A] mt-2 leading-relaxed">Leave without saving?</div><div className="mt-6 flex gap-3"><button onClick={()=>{setShowDiscard(false); setPendingNav(null)}} className="flex-1 rounded-[12px] bg-[#EDEDED] py-3 text-[14px] font-medium text-[#0A0A0A]">Stay</button><button onClick={()=>{setHasUnsaved(false); if(pendingNav){ setRoute(pendingNav); setPendingNav(null)} setShowDiscard(false); setSelectedGuardrail(null)}} className="flex-1 rounded-[12px] border border-[#1E1E1E] bg-[#1A1A1A] py-3 text-[14px] font-medium text-[#9A9A9A]">Discard</button></div></div></div>}

      {/* Connect Binance — modal, single point to connect from topbar / guardrails / settings / profile */}
      <AnimatePresence>
        {showBinanceModal && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-2xl p-4" onClick={closeBinanceModal}>
            <motion.div initial={{y:16, opacity:0, scale:0.98}} animate={{y:0, opacity:1, scale:1}} exit={{y:12, opacity:0}} transition={{type:"spring", stiffness:380, damping:28}} onClick={e=>e.stopPropagation()} className="w-full max-w-[640px] max-h-[92vh] overflow-hidden rounded-[20px] border border-[#1E1E1E] bg-[#121212] shadow-[0_24px_80px_rgba(0,0,0,0.6)] flex flex-col">
              <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[#1E1E1E] bg-[#0F0F0F]/95 backdrop-blur-xl px-6 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-9 w-9 grid place-items-center rounded-[12px] bg-[#1A1508] border border-[#332A10] text-[#ffb000]"><KeyRound size={16}/></span>
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium tracking-tight text-[#EDEDED]">{dash?.binanceConnected ? "Manage Binance" : "Connect Binance Futures"}</div>
                    <div className="text-[11px] font-mono text-[#6A6A6A] truncate">{dash?.binanceConnected ? (dash?.binanceMode==='demo' ? "Demo • Simulated" : "Live • Futures") : "Read-only • Self-generated Ed25519"}</div>
                  </div>
                </div>
                <button onClick={closeBinanceModal} aria-label="Close" className="h-9 w-9 grid place-items-center rounded-full border border-[#1E1E1E] bg-[#1A1A1A] text-[#7A7A7A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb000]/50"><X size={16}/></button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
                {dash?.binanceConnected && (
                  <div className="rounded-[12px] border border-[#1E3A1E] bg-[#0F1A0F] px-4 py-3 flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-[#A8D8A0] animate-pulse" />
                    <span className="text-[13px] font-medium text-[#A8D8A0]">Currently {dash?.binanceMode==='demo' ? "Demo" : "Live"} connected</span>
                    <span className="ml-auto text-[11px] font-mono text-[#6A6A6A]">{dash.lastMessageAt ? `Last ping ${fmtTime(new Date(dash.lastMessageAt).toISOString())}` : "Monitoring"}</span>
                  </div>
                )}
                <div className="rounded-[16px] border border-[#1E1E1E] bg-[#0F0F0F] p-5">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 grid place-items-center rounded-full bg-[#1A1508] border border-[#332A10] text-[#ffb000]"><Info size={12}/></span>
                    <span className="text-[11px] font-mono uppercase tracking-wide font-medium text-[#E8C85A]">Important</span>
                    <span className="ml-auto text-[11px] font-mono text-[#5A5A5A]">Ed25519 • Self-generated</span>
                  </div>
                  <div className="mt-4">
                    <div className="text-[13px] font-medium text-[#EDEDED]">Public Key</div>
                    <div className="text-[11px] text-[#6A6A6A] mt-1">Generated locally. Private key never leaves this device.</div>
                  </div>
                  <div className="mt-5 flex gap-3">
                    <div className="flex-1 min-w-0 rounded-[12px] border border-[#232323] bg-[#0A0A0A] px-4 py-3.5 flex items-center gap-3">
                      <KeyRound size={14} className="text-[#5A5A5A] shrink-0"/>
                      {generatingKey ? (
                        <span className="text-[11px] font-mono text-[#5A5A5A]">Generating…</span>
                      ) : showPublicKey ? (
                        <span className="flex-1 font-mono text-[10px] leading-relaxed text-[#B8B8B8] break-all line-clamp-3">{publicKeyPem || "—"}</span>
                      ) : (
                        <span className="flex-1 font-mono text-[13px] tracking-[0.3em] text-[#5A5A5A] truncate select-none">••••••••••••••••••••••••••••••••••••••</span>
                      )}
                      {publicKeyPem && !generatingKey && (
                        <button onClick={()=> setShowPublicKey(v=>!v)} className="shrink-0 h-7 w-7 grid place-items-center rounded-[8px] bg-[#1A1A1A] border border-[#232323] text-[#6A6A6A] hover:text-[#EDEDED] transition-colors" title={showPublicKey ? "Hide key" : "Reveal key"}>
                          {showPublicKey ? <EyeOff size={12}/> : <Eye size={12}/>}
                        </button>
                      )}
                    </div>
                    <button onClick={()=>{ navigator.clipboard?.writeText(publicKeyPem); pushToast({ id:"pub-copied", title:"Copied", detail:"Public key copied — paste it in Binance.", accent:"green" }) }} disabled={!publicKeyPem || generatingKey} className="shrink-0 inline-flex items-center gap-2 rounded-[12px] bg-[#EDEDED] px-5 py-3.5 text-[13px] font-medium text-[#0A0A0A] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">
                      <Copy size={14}/> Copy
                    </button>
                  </div>
                  <div className="mt-3 flex items-start gap-2 rounded-[10px] bg-[#141414] border border-[#1E1E1E] px-3 py-2.5">
                    <Shield size={12} className="text-[#6A6A6A] shrink-0 mt-0.5"/>
                    <span className="text-[11px] leading-relaxed text-[#8A8A8A]">Hidden for clarity. <span className="text-[#EDEDED]">Copy</span> pastes the exact key with correct format.</span>
                  </div>
                </div>
                <div className="rounded-[14px] border border-[#1E1E1E] bg-[#141414] p-5">
                  <div className="text-[11px] font-mono uppercase tracking-wide text-[#7A7A7A]">How to get your Binance API Key</div>
                  <div className="mt-4 grid gap-4">
                    <div className="flex gap-3">
                      <span className="h-7 w-7 shrink-0 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[11px] font-mono font-bold text-[#ffb000]">1</span>
                      <div>
                        <div className="text-[13px] font-medium text-[#EDEDED]">Create API key</div>
                        <div className="text-[12px] leading-relaxed text-[#8A8A8A] mt-1">Binance → <span className="text-[#EDEDED]">API Management</span> → <span className="text-[#EDEDED]">Create API</span> → Choose <span className="text-[#EDEDED]">Self-generated</span> — no IP needed.</div>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <span className="h-7 w-7 shrink-0 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[11px] font-mono font-bold text-[#ffb000]">2</span>
                      <div>
                        <div className="text-[13px] font-medium text-[#EDEDED]">Paste Public Key & enable permissions</div>
                        <div className="text-[12px] leading-relaxed text-[#8A8A8A] mt-1">Paste the key above into Binance's <span className="text-[#EDEDED]">Public Key</span> field, then enable <span className="text-[#EDEDED]">Reading</span> + <span className="text-[#EDEDED]">Futures</span>. Keep <span className="text-[#EDEDED]">Enable Trading</span> OFF — we are read-only.</div>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <span className="h-7 w-7 shrink-0 grid place-items-center rounded-full bg-[#1A1A1A] border border-[#222] text-[11px] font-mono font-bold text-[#ffb000]">3</span>
                      <div>
                        <div className="text-[13px] font-medium text-[#EDEDED]">Copy API Key back here</div>
                        <div className="text-[12px] leading-relaxed text-[#8A8A8A] mt-1">Binance will show your <span className="text-[#EDEDED]">API Key</span>. Paste it below. We auto-detect <span className="text-[#EDEDED]">Live</span> vs <span className="text-[#EDEDED]">Demo</span> and verify Futures is enabled.</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-[#1A1A1A] border border-[#1E1E1E] px-3 py-2.5">
                    <Info size={14} className="text-[#6A6A6A] shrink-0" />
                    <span className="text-[11px] leading-relaxed text-[#8A8A8A]"><span className="text-[#EDEDED]">Demo?</span> Use <span className="text-[#EDEDED]">demo.binance.com</span> — same steps, simulated funds. Testnet keys are treated as Demo.</span>
                  </div>
                </div>
                <div><label className="text-[11px] font-mono uppercase tracking-wide text-[#7A7A7A]">API Key</label><input value={binanceKey} onChange={e=>{ setBinanceKey(e.target.value); setDetectedMode(null); setBinanceError(""); setBinanceInstruction(""); setBinanceTransferAvailable(false); }} placeholder="Paste your API key from Binance" autoComplete="off" spellCheck={false} className="mt-2.5 w-full rounded-[12px] border border-[#222] bg-[#151515] px-4 py-3.5 text-[14px] font-mono text-[#EDEDED] outline-none focus:border-[#2A2A2A] placeholder:text-[11px] placeholder:text-[#4A4A4A]" /></div>
                {detectedMode && <div className="flex items-center gap-2"><span className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2.5 py-1.5 rounded-full border ${detectedMode==='live'?"bg-[#1A1508] border-[#332A10] text-[#ffb000]":"bg-[#122A12] border-[#1E3A1E] text-[#A8D8A0]"}`}><span className={`h-1.5 w-1.5 rounded-full ${detectedMode==='live'?"bg-[#ffb000]":"bg-[#A8D8A0]"}`} />{detectedMode==='live'?"Live • Binance Futures":"Demo • Simulated"}</span><span className="text-[11px] font-mono text-[#6A6A6A]">Auto-detected • {detectedMode==='live'?"Real account":"Demo funds"}</span></div>}
                <label className="flex gap-3.5 items-start rounded-[12px] border border-[#1E1E1E] bg-[#141414] p-4 cursor-pointer"><input type="checkbox" checked={consent1} onChange={e=>setConsent1(e.target.checked)} className="mt-1 h-[18px] w-[18px] rounded accent-[#ffb000] cursor-pointer" /><span className="text-[13px] leading-relaxed text-[#9A9A9A]">I understand this key is read-only and TradenceLab cannot trade or withdraw.</span></label>
                <label className="flex gap-3.5 items-start rounded-[12px] border border-[#1E1E1E] bg-[#141414] p-4 cursor-pointer"><input type="checkbox" checked={consent2} onChange={e=>setConsent2(e.target.checked)} className="mt-1 h-[18px] w-[18px] rounded accent-[#ffb000] cursor-pointer" /><span className="text-[13px] leading-relaxed text-[#9A9A9A]">I can revoke this key anytime in Binance.</span></label>
                {binanceError && <div className="rounded-[14px] border border-[#2A1A1A] bg-[#1A1212] p-4.5"><div className="flex items-start gap-2.5"><AlertCircle size={16} className="text-[#E08A8A] shrink-0 mt-0.5"/><div className="flex-1 min-w-0"><div className="text-[13px] leading-relaxed text-[#E08A8A]">{binanceError}</div>{binanceInstruction && <div className="mt-2 text-[12px] leading-relaxed text-[#E8C85A] bg-[#1A1508] border border-[#332A10] rounded-[10px] px-3 py-2">{binanceInstruction}</div>}{binanceTransferAvailable && <div className="mt-3 flex flex-col gap-2"><div className="text-[12px] leading-relaxed text-[#9A6A6A]">This key is already linked to another account (strict 1:1). If this is yours, transfer ownership — we verify via your secret and disconnect the old link.</div><button disabled={binanceValidating} onClick={handleTransferBinance} className="self-start inline-flex items-center gap-2 rounded-[10px] bg-[#EDEDED] px-4 py-2 text-[12px] font-medium text-[#0A0A0A] hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"><Shield size={12}/> Transfer to this account {binanceValidating && <LoaderMorphing size={10} color="#0A0A0A"/>}</button></div>}</div></div>{detectedMode && <div className="mt-3 text-[11px] font-mono text-[#6A6A6A]">Detected: <span className="text-[#EDEDED]">{detectedMode}</span> • {detectedMode==='live'?"Monitoring real futures balance":"Monitoring demo balance"} • {detectedMode==='demo'?"Testnet is treated as Demo":""}</div>}</div>}
              </div>
              <div className="shrink-0 border-t border-[#1E1E1E] bg-[#0F0F0F]/95 backdrop-blur-xl px-6 py-4 flex items-center justify-between gap-3">
                <button onClick={closeBinanceModal} className="rounded-[12px] border border-[#1E1E1E] bg-[#1A1A1A] px-5 py-3 text-[13px] font-medium text-[#9A9A9A] hover:text-[#EDEDED] hover:border-[#262626] transition-colors cursor-pointer">Cancel</button>
                <div className="flex items-center gap-2">
                  <button disabled={!consent1||!consent2||!binanceKey||!binanceSecret||binanceValidating} onClick={handleValidateBinance} className="inline-flex items-center gap-2 rounded-[12px] bg-[#EDEDED] px-6 py-3 text-[14px] font-medium text-[#0A0A0A] hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"><span>{dash?.binanceConnected ? "Reconnect" : "Validate key"}</span>{binanceValidating ? <LoaderMorphing size={12} color="#0A0A0A" /> : <ChevronRight size={16}/>}</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete account — double confirm, type email */}
      <AnimatePresence>
        {showDeleteAccount && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-2xl p-4" onClick={()=>{ if(!deletingAccount) setShowDeleteAccount(false) }}>
            <motion.div initial={{y:12, opacity:0, scale:0.98}} animate={{y:0, opacity:1, scale:1}} exit={{y:8, opacity:0}} transition={{type:"spring", stiffness:380, damping:28}} onClick={e=>e.stopPropagation()} className="w-full max-w-[440px] rounded-[20px] border border-[#2A1A1A] bg-[#141414] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
              <div className="flex items-start gap-3">
                <span className="h-9 w-9 shrink-0 grid place-items-center rounded-full bg-[#241414] border border-[#3A1A1A] text-[#E08A8A]"><AlertCircle size={16}/></span>
                <div>
                  <div className="text-[15px] font-medium tracking-tight text-[#EDEDED]">Delete account?</div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#8A8A8A]">This permanently deletes your account and all data — trades, guardrails, equity history, alerts, and Telegram link. Your Binance key is disconnected. This action cannot be undone.</p>
                </div>
              </div>
              <label className="block mt-5">
                <span className="text-[11px] font-mono uppercase tracking-wide font-medium text-[#6A6A6A]">Type your email to confirm</span>
                <input
                  value={deleteConfirmText}
                  onChange={e=> setDeleteConfirmText(e.target.value)}
                  placeholder={user?.email || "your@email.com"}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={deletingAccount}
                  className="mt-2 w-full rounded-[12px] border border-[#2A1A1A] bg-[#0F0F0F] px-4 py-3 text-[14px] text-[#EDEDED] outline-none focus:border-[#4A2222] placeholder:text-[11px] placeholder:text-[#4A4A4A] disabled:opacity-50"
                />
              </label>
              <div className="mt-6 flex gap-3">
                <button onClick={()=> setShowDeleteAccount(false)} disabled={deletingAccount} className="flex-1 rounded-[12px] border border-[#1E1E1E] bg-[#1A1A1A] py-3 text-[14px] font-medium text-[#9A9A9A] hover:text-[#EDEDED] transition-colors disabled:opacity-40">Cancel</button>
                <button
                  onClick={()=> void handleDeleteAccount()}
                  disabled={deletingAccount || deleteConfirmText.trim().toLowerCase() !== (user?.email||"").toLowerCase()}
                  className="flex-1 rounded-[12px] bg-[#E08A8A] py-3 text-[14px] font-medium text-[#0A0A0A] hover:bg-[#E8A8A8] transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {deletingAccount ? <LoaderMorphing size={12} color="#0A0A0A" /> : null}
                  <span>{deletingAccount ? "Deleting…" : "Delete forever"}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  )
}