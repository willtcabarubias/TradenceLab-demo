-- ============================================================
-- Remove mock equity default (strip 10k fake data)
-- Honest empty state: equity is NULL until Binance connects
-- ============================================================

-- Drop the fake 10k default — equity is now nullable, no mock
ALTER TABLE daily_state ALTER COLUMN equity DROP DEFAULT;
-- Ensure existing columns allow null (already does, but be explicit)
-- Keep the column type as NUMERIC, now nullable without default

-- Backfill: existing mock 10k rows where user never connected Binance
-- and has no equity history / no trades should become NULL for
-- honest empty state. Only touch rows that are exactly 10000 and
-- belong to users with zero equity_history and zero trade_events.

-- This is safe to run idempotently; it will not touch users who
-- genuinely have $10k equity (they will have connected Binance and
-- have real snapshots — those rows are left alone if they have history).
DO $$
BEGIN
  UPDATE daily_state ds
  SET equity = NULL
  WHERE ds.equity = 10000
    AND NOT EXISTS (
      SELECT 1 FROM equity_history eh WHERE eh.user_id = ds.user_id
    )
    AND NOT EXISTS (
      SELECT 1 FROM trade_events te WHERE te.user_id = ds.user_id
    )
    AND NOT EXISTS (
      SELECT 1 FROM exchange_accounts ea
      WHERE ea.user_id = ds.user_id AND ea.status = 'connected'
    );
END $$;
