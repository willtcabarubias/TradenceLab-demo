import type { ApiDashboard, ApiTrade, ApiGuardrailConfig, ApiEquityHistory } from "@/lib/api";

export const mockUser = {
  id: "demo-user-tradencelab",
  email: "demo@tradencelab.com",
  user_metadata: { full_name: "Demo Trader" },
} as any;

export const mockSession = {
  access_token: "demo-token",
  user: mockUser,
} as any;

export const mockGuardrails: ApiGuardrailConfig[] = [
  { id: "1", guardrail_id: "daily_loss_limit", enabled: true, value: 50, escalation_level: 0, approaching_fired_today: false },
  { id: "2", guardrail_id: "max_leverage", enabled: true, value: 10, escalation_level: 0, approaching_fired_today: false },
  { id: "3", guardrail_id: "cooldown_after_loss", enabled: true, value: 30, escalation_level: 0, approaching_fired_today: false },
  { id: "4", guardrail_id: "max_trades_day", enabled: false, value: 10, escalation_level: 0, approaching_fired_today: false },
  { id: "5", guardrail_id: "daily_profit_target", enabled: false, value: 100, escalation_level: 0, approaching_fired_today: false },
  { id: "6", guardrail_id: "max_open_positions", enabled: true, value: 3, escalation_level: 0, approaching_fired_today: false },
  { id: "7", guardrail_id: "position_size_limit", enabled: false, value: 5, escalation_level: 0, approaching_fired_today: false },
];

export const mockTrades: ApiTrade[] = Array.from({ length: 24 }, (_, i) => {
  const symbols = ["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT"];
  const sym = symbols[i % symbols.length];
  const isClose = true;
  const pnl = (Math.random() * 60 - 30);
  const side = Math.random()>0.5 ? "LONG" as const : "SHORT" as const;
  const notional = 500 + Math.random()*1500;
  const lev = [5,10,15,20][Math.floor(Math.random()*4)];
  const open = new Date(Date.now() - (24 - i)*3*60*60*1000).toISOString();
  const close = new Date(Date.now() - (24 - i)*3*60*60*1000 + 60*60*1000).toISOString();
  return {
    id: `trade-mock-${i+1}`,
    symbol: sym,
    side,
    notional,
    leverage: lev,
    realized_pnl: parseFloat(pnl.toFixed(2)),
    entry_price: 50000 + Math.random()*5000,
    exit_price: 50000 + Math.random()*5000,
    open_timestamp: open,
    close_timestamp: close,
    is_open: false,
    is_close: true,
    close_reason: null,
  };
});

export const mockDashboard: ApiDashboard = {
  equity: 10342.50,
  dailyRealizedPnl: -42.30,
  weeklyRealizedPnl: 128.40,
  dailyTradeCount: 6,
  consecutiveLosses: 2,
  consecutiveWins: 0,
  totalMarginUsed: 1200,
  openPositions: [
    { id: "pos1", symbol: "BTCUSDT", side: "LONG", notional: 1200, leverage: 10, margin_used: 120, entry_price: 68200, open_timestamp: new Date(Date.now()-2*60*60*1000).toISOString() },
  ],
  notifications: [
    { id: "n1", template_id: "T1", severity: "critical", title: "Daily Loss Limit hit", body: "Daily Loss Limit hit. Loss: $58 / limit $50. Trading is done for today.", violations: [], trade_event: null, buttons: [], sent_at: new Date(Date.now()-60*60*1000).toISOString(), created_at: new Date(Date.now()-60*60*1000).toISOString() },
    { id: "n2", template_id: "T3", severity: "warning", title: "Cooldown active", body: "You just took a loss. Cooldown is active for 30m.", violations: [], trade_event: null, buttons: [], sent_at: new Date(Date.now()-2*60*60*1000).toISOString(), created_at: new Date(Date.now()-2*60*60*1000).toISOString() },
  ],
  recentTrades: mockTrades.slice(0,5),
  armedGuardrailCount: 4,
  binanceConnected: true,
  binanceMode: "demo",
  lastMessageAt: Date.now(),
};

export function mockEquityHistory(range: string): ApiEquityHistory {
  const now = Date.now();
  const points: { t:number, v:number }[] = [];
  let v = 10000;
  const count = range==="1D" ? 24 : range==="7D" ? 7 : range==="1M" ? 30 : 12;
  const step = range==="1D" ? 60*60*1000 : range==="7D" ? 24*60*60*1000 : range==="1M" ? 24*60*60*1000 : 30*24*60*60*1000;
  for (let i=0;i<count;i++) {
    v += (Math.random()*40 - 15);
    points.push({ t: now - (count - i)*step, v: Math.max(9000, v) });
  }
  points.push({ t: now, v: mockDashboard.equity! });
  return { series: points, range: range as any, intervalMs: step, synthetic: true, generatedAt: now };
}
