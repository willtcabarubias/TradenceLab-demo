-- ============================================================
-- TradenceLab — 009: Drop dormant push notification infra
-- Telegram-only delivery in v1; push_subscriptions + trigger are dead code.
-- ============================================================

DROP TRIGGER IF EXISTS on_violation_created ON violations;
DROP FUNCTION IF EXISTS notify_violation();

DROP TABLE IF EXISTS push_subscriptions;