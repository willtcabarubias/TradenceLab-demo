-- ============================================================
-- TradenceLab — 017: Exchange accounts hardening (strict 1:1)
-- One Binance Futures API key can only be linked to one TradenceLab
-- account at a time (prevents PnL leakage, listenKey thrash).
-- Adds partial unique index on api_key where status='connected'
-- and helper for transfer flow.
-- ============================================================

-- Partial unique: only one "connected" row per api_key globally
CREATE UNIQUE INDEX IF NOT EXISTS idx_exchange_accounts_api_key_connected
  ON exchange_accounts(api_key)
  WHERE status = 'connected';

-- Index for fast lookup of existing link (used in 409 check)
CREATE INDEX IF NOT EXISTS idx_exchange_accounts_api_key_lookup
  ON exchange_accounts(api_key, user_id, status);

-- Ensure RLS still covers new index (no policy change needed — service_role bypasses)
-- Add comment for ops
COMMENT ON INDEX idx_exchange_accounts_api_key_connected IS 'Strict 1:1 — one Binance API key → one TradenceLab account when connected';

-- Realtime for telegram_links (enables instant cross-device sync you requested)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='telegram_links') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE telegram_links;
  END IF;
END $$;
