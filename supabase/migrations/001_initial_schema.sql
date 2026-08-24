-- TradenceLab — Initial Database Schema

CREATE TABLE IF NOT EXISTS exchange_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    exchange TEXT NOT NULL DEFAULT 'binance',
    name TEXT DEFAULT 'Binance Account',
    api_key TEXT NOT NULL,
    api_secret_encrypted TEXT NOT NULL,
    status TEXT DEFAULT 'connected',
    listen_key TEXT,
    connected_at TIMESTAMPTZ DEFAULT NOW(),
    last_ping TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, exchange)
);

CREATE TABLE IF NOT EXISTS guardrails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    rule_type TEXT NOT NULL,
    enabled BOOLEAN DEFAULT true,
    config JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, rule_type)
);

CREATE TABLE IF NOT EXISTS trade_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    exchange_account_id UUID REFERENCES exchange_accounts(id),
    external_trade_id TEXT NOT NULL,
    symbol TEXT NOT NULL,
    side TEXT NOT NULL,
    order_type TEXT,
    quantity DECIMAL NOT NULL,
    price DECIMAL NOT NULL,
    leverage INTEGER,
    realized_pnl DECIMAL DEFAULT 0,
    fees DECIMAL DEFAULT 0,
    status TEXT,
    is_closing_trade BOOLEAN DEFAULT false,
    event_time TIMESTAMPTZ NOT NULL,
    raw_payload JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(exchange_account_id, external_trade_id)
);

CREATE TABLE IF NOT EXISTS violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    guardrail_id UUID REFERENCES guardrails(id),
    rule_type TEXT NOT NULL,
    severity TEXT DEFAULT 'warning',
    status TEXT DEFAULT 'open',
    current_value TEXT,
    threshold_value TEXT,
    message TEXT NOT NULL,
    context JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- RLS Policies
ALTER TABLE exchange_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE guardrails ENABLE ROW LEVEL SECURITY;
ALTER TABLE trade_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE violations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own exchange_accounts" ON exchange_accounts;
CREATE POLICY "Users can view own exchange_accounts" ON exchange_accounts FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own exchange_accounts" ON exchange_accounts;
CREATE POLICY "Users can insert own exchange_accounts" ON exchange_accounts FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own exchange_accounts" ON exchange_accounts;
CREATE POLICY "Users can update own exchange_accounts" ON exchange_accounts FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own exchange_accounts" ON exchange_accounts;
CREATE POLICY "Users can delete own exchange_accounts" ON exchange_accounts FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own guardrails" ON guardrails;
CREATE POLICY "Users can view own guardrails" ON guardrails FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own guardrails" ON guardrails;
CREATE POLICY "Users can insert own guardrails" ON guardrails FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own guardrails" ON guardrails;
CREATE POLICY "Users can update own guardrails" ON guardrails FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own guardrails" ON guardrails;
CREATE POLICY "Users can delete own guardrails" ON guardrails FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own trade_events" ON trade_events;
CREATE POLICY "Users can view own trade_events" ON trade_events FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can view own violations" ON violations;
CREATE POLICY "Users can view own violations" ON violations FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own violations" ON violations;
CREATE POLICY "Users can update own violations" ON violations FOR UPDATE USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_exchange_accounts_user ON exchange_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_guardrails_user ON guardrails(user_id);
CREATE INDEX IF NOT EXISTS idx_trade_events_user_time ON trade_events(user_id, event_time DESC);
CREATE INDEX IF NOT EXISTS idx_trade_events_symbol ON trade_events(user_id, symbol);
CREATE INDEX IF NOT EXISTS idx_violations_user_time ON violations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_violations_status ON violations(user_id, status);

-- Realtime
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='violations') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE violations;
  END IF;
END $$;
