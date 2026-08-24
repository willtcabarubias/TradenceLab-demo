// ============================================================
// Guard Definitions — 7 Guards (1:1 with Guardrail Library)
// Each guard maps to exactly one guardrail. No bundling.
// ============================================================

export interface GuardDef {
  id: string;
  name: string;
  icon: string;
  tagline: string;
  description: string;
  ruleIds: string[]; // single entry — mirrors guardrailLibrary.id
  recommended: boolean;
}

export const GUARDS: GuardDef[] = [
  {
    id: "daily_loss_limit",
    name: "Daily Loss Limit",
    icon: "shield",
    tagline: "Stop blowing the account in one day",
    description: "Alert when daily loss exceeds your limit.",
    ruleIds: ["daily_loss_limit"],
    recommended: true,
  },
  {
    id: "max_leverage",
    name: "Max Leverage Cap",
    icon: "zap",
    tagline: "Prevent liquidation risk",
    description: "Alert when leverage exceeds your cap.",
    ruleIds: ["max_leverage"],
    recommended: false,
  },
  {
    id: "cooldown_after_loss",
    name: "Cooldown after Loss",
    icon: "clock",
    tagline: "Stop the revenge spiral",
    description: "Enforce a pause after a losing trade.",
    ruleIds: ["cooldown_after_loss"],
    recommended: false,
  },
  {
    id: "max_trades_per_day",
    name: "Max Trades per Day",
    icon: "hash",
    tagline: "Stop fee bleed and overtrading",
    description: "Alert when trade count hits the daily limit.",
    ruleIds: ["max_trades_per_day"],
    recommended: false,
  },
  {
    id: "daily_profit_target",
    name: "Daily Profit Target",
    icon: "trophy",
    tagline: "Lock in gains, avoid giveback",
    description: "Alert when daily profit hits your target.",
    ruleIds: ["daily_profit_target"],
    recommended: false,
  },
  {
    id: "max_open_positions",
    name: "Max Open Positions",
    icon: "layers",
    tagline: "Prevent position stacking",
    description: "Alert when open positions exceed the limit.",
    ruleIds: ["max_open_positions"],
    recommended: false,
  },
  {
    id: "position_size_limit",
    name: "Position Size Limit",
    icon: "scale",
    tagline: "Prevent single-bet ruin",
    description: "Alert when notional exceeds % of equity (1-min aggregation).",
    ruleIds: ["position_size_limit"],
    recommended: false,
  },
];

export function getGuardById(id: string): GuardDef | undefined {
  return GUARDS.find(g => g.id === id);
}
