-- ============================================================
-- TradenceLab — 007: E2E pipeline alignment
-- 1. trade_events: match engine insert columns (backend/src/engine/eventProcessor.ts)
-- 2. telegram_links: persistent Telegram link storage (in-memory map lost on restart)
-- 3. exchange_accounts.mode: live | paper (paper = Binance testnet)
-- 4. Drop push notification trigger (Telegram-only delivery in v1)
-- ============================================================

-- 1. trade_events columns the engine writes
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS order_id TEXT;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS trade_id TEXT;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS notional NUMERIC DEFAULT 0;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS leverage INTEGER DEFAULT 1;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS margin_used NUMERIC DEFAULT 0;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS entry_price NUMERIC DEFAULT 0;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS exit_price NUMERIC;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS is_open BOOLEAN DEFAULT true;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS is_close BOOLEAN DEFAULT false;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS open_timestamp TIMESTAMPTZ;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS close_timestamp TIMESTAMPTZ;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'binance_api';
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS close_reason TEXT;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS stop_loss_price NUMERIC;
ALTER TABLE trade_events ADD COLUMN IF NOT EXISTS take_profit_price NUMERIC;

CREATE UNIQUE INDEX IF NOT EXISTS idx_trade_events_user_trade ON trade_events(user_id, trade_id);

-- 2. Telegram links (persistent)
CREATE TABLE IF NOT EXISTS telegram_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    telegram_user_id BIGINT NOT NULL,
    chat_id BIGINT NOT NULL,
    linked_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id),
    UNIQUE(chat_id)
);

ALTER TABLE telegram_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own telegram_links" ON telegram_links;
CREATE POLICY "Users can view own telegram_links" ON telegram_links FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own telegram_links" ON telegram_links;
CREATE POLICY "Users can insert own telegram_links" ON telegram_links FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own telegram_links" ON telegram_links;
CREATE POLICY "Users can delete own telegram_links" ON telegram_links FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_telegram_links_user ON telegram_links(user_id);

-- 3. Account mode (live | paper)
ALTER TABLE exchange_accounts ADD COLUMN IF NOT EXISTS mode TEXT DEFAULT 'live';

-- 4. Remove push delivery trigger (Telegram-only v1; push_subscriptions table kept dormant)
DROP TRIGGER IF EXISTS on_violation_created ON violations;
DROP FUNCTION IF EXISTS notify_violation();

-- Realtime for dashboard positions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='open_positions') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE open_positions;
  END IF;
END $$;