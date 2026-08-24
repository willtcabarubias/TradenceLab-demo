// ============================================================
// Guardrail Library — 7 Canonical Guardrails (Final)
// Long IDs for clarity. 1:1 with GuardDefs. No categories.
// Source: AI_BUILD_PROMPT.md B.5 + Phase 3 engine matrix
// ============================================================

export type GuardrailId =
  | "daily_loss_limit"
  | "max_leverage"
  | "cooldown_after_loss"
  | "max_trades_per_day"
  | "daily_profit_target"
  | "max_open_positions"
  | "position_size_limit";

export interface GuardrailDef {
  id: GuardrailId;
  name: string;
  short: string;
  description: string;
  unit: string;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  free: boolean;
  reset: string;
  severity: "critical" | "warning" | "info";
  triggerWhen: "open" | "close";
}

export const GUARDRAILS: GuardrailDef[] = [
  {
    id: "daily_loss_limit",
    name: "Daily Loss Limit",
    short: "Loss Limit",
    description: "Alert when today's loss exceeds your limit. Protects the account from a single bad day.",
    unit: "$",
    defaultValue: 100,
    min: 10,
    max: 5000,
    step: 10,
    free: true,
    reset: "Resets daily at midnight, your timezone",
    severity: "critical",
    triggerWhen: "close",
  },
  {
    id: "max_leverage",
    name: "Max Leverage Cap",
    short: "Leverage",
    description: "Alert when any open position uses more leverage than allowed. Prevents liquidation risk.",
    unit: "x",
    defaultValue: 10,
    min: 2,
    max: 125,
    step: 1,
    free: false,
    reset: "Immediate — on leverage change",
    severity: "critical",
    triggerWhen: "open",
  },
  {
    id: "cooldown_after_loss",
    name: "Cooldown after Loss",
    short: "Cooldown",
    description: "After a losing trade, block new entries until the cooldown elapses. Stops revenge trading.",
    unit: "min",
    defaultValue: 30,
    min: 5,
    max: 120,
    step: 5,
    free: false,
    reset: "After cooldown elapses",
    severity: "warning",
    triggerWhen: "open",
  },
  {
    id: "max_trades_per_day",
    name: "Max Trades per Day",
    short: "Max Trades",
    description: "Alert when you reach today's trade count. Prevents overtrading and fee bleed.",
    unit: "trades",
    defaultValue: 10,
    min: 1,
    max: 100,
    step: 1,
    free: false,
    reset: "Resets daily at midnight, your timezone",
    severity: "warning",
    triggerWhen: "open",
  },
  {
    id: "daily_profit_target",
    name: "Daily Profit Target",
    short: "Profit Target",
    description: "Alert when today's profit hits your target. Helps lock in gains before giving them back.",
    unit: "$",
    defaultValue: 300,
    min: 50,
    max: 10000,
    step: 50,
    free: false,
    reset: "Resets daily at midnight, your timezone",
    severity: "info",
    triggerWhen: "close",
  },
  {
    id: "max_open_positions",
    name: "Max Open Positions",
    short: "Open Positions",
    description: "Alert when you hold too many positions at once. Limits exposure stacking.",
    unit: "positions",
    defaultValue: 3,
    min: 1,
    max: 20,
    step: 1,
    free: false,
    reset: "On position close",
    severity: "warning",
    triggerWhen: "open",
  },
  {
    id: "position_size_limit",
    name: "Position Size Limit",
    short: "Position Size",
    description: "Alert when a new position exceeds % of equity. Prevents single-bet ruin. Fills within 1 minute count as one entry.",
    unit: "%",
    defaultValue: 25,
    min: 5,
    max: 100,
    step: 5,
    free: false,
    reset: "Per trade (1-min aggregation)",
    severity: "critical",
    triggerWhen: "open",
  },
];

export function getGuardrailById(id: string): GuardrailDef | undefined {
  return GUARDRAILS.find(g => g.id === id);
}
