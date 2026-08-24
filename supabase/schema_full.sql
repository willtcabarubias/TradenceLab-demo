-- ============================================================
-- TradenceLab — Consolidated Schema (for fresh Supabase project)
-- Paste this whole file into the new project's SQL Editor and run.
-- ============================================================

-- ============================================================
-- 001: Core tables (exchange accounts, guardrails, trades, violations)
-- ============================================================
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

ALTER TABLE exchange_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE guardrails ENABLE ROW LEVEL SECURITY;
ALTER TABLE trade_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE violations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own exchange_accounts" ON exchange_accounts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own exchange_accounts" ON exchange_accounts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own exchange_accounts" ON exchange_accounts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own exchange_accounts" ON exchange_accounts FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own guardrails" ON guardrails FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own guardrails" ON guardrails FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own guardrails" ON guardrails FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own guardrails" ON guardrails FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own trade_events" ON trade_events FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own violations" ON violations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own violations" ON violations FOR UPDATE USING (auth.uid() = user_id);

CREATE INDEX idx_exchange_accounts_user ON exchange_accounts(user_id);
CREATE INDEX idx_guardrails_user ON guardrails(user_id);
CREATE INDEX idx_trade_events_user_time ON trade_events(user_id, event_time DESC);
CREATE INDEX idx_trade_events_symbol ON trade_events(user_id, symbol);
CREATE INDEX idx_violations_user_time ON violations(user_id, created_at DESC);
CREATE INDEX idx_violations_status ON violations(user_id, status);

-- ============================================================
-- 003: Engine tables (guardrail configs, daily state, positions, notifications)
-- ============================================================
CREATE TABLE IF NOT EXISTS guardrail_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    guardrail_id TEXT NOT NULL,
    enabled BOOLEAN DEFAULT true,
    value NUMERIC NOT NULL DEFAULT 0,
    value2 NUMERIC,
    source_guards TEXT[] DEFAULT '{}',
    escalation_level INTEGER DEFAULT 0,
    last_violation_time TIMESTAMPTZ,
    last_violation_value TEXT,
    approaching_fired_today BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, guardrail_id)
);

CREATE TABLE IF NOT EXISTS daily_state (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    daily_realized_pnl NUMERIC DEFAULT 0,
    weekly_realized_pnl NUMERIC DEFAULT 0,
    daily_trade_count INTEGER DEFAULT 0,
    consecutive_losses INTEGER DEFAULT 0,
    consecutive_wins INTEGER DEFAULT 0,
    last_loss_timestamp TIMESTAMPTZ,
    last_loss_notional NUMERIC,
    last_loss_leverage INTEGER,
    last_loss_size NUMERIC,
    last_win_timestamp TIMESTAMPTZ,
    session_start_time TIMESTAMPTZ,
    last_trade_timestamp TIMESTAMPTZ,
    last_trade_side TEXT,
    last_trade_symbol TEXT,
    equity NUMERIC,
    total_margin_used NUMERIC DEFAULT 0,
    recent_trade_sizes NUMERIC[] DEFAULT '{}',
    approaching_limits_fired TEXT[] DEFAULT '{}',
    trades_in_last_hour TIMESTAMPTZ[] DEFAULT '{}',
    consecutive_same_direction INTEGER DEFAULT 0,
    last_direction TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
);

CREATE TABLE IF NOT EXISTS open_positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    side TEXT NOT NULL,
    notional NUMERIC NOT NULL,
    leverage INTEGER NOT NULL DEFAULT 1,
    margin_used NUMERIC NOT NULL DEFAULT 0,
    open_timestamp TIMESTAMPTZ NOT NULL,
    entry_price NUMERIC NOT NULL,
    stop_loss_price NUMERIC,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, symbol)
);

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    template_id TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'info',
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    violations JSONB DEFAULT '[]',
    trade_event JSONB,
    buttons JSONB DEFAULT '[]',
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    delivered BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE guardrail_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own guardrail_configs" ON guardrail_configs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own guardrail_configs" ON guardrail_configs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own guardrail_configs" ON guardrail_configs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own guardrail_configs" ON guardrail_configs FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own daily_state" ON daily_state FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own daily_state" ON daily_state FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own daily_state" ON daily_state FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own open_positions" ON open_positions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own open_positions" ON open_positions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own open_positions" ON open_positions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own open_positions" ON open_positions FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own notifications" ON notifications FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_guardrail_configs_user ON guardrail_configs(user_id);
CREATE INDEX idx_daily_state_user_date ON daily_state(user_id, date DESC);
CREATE INDEX idx_open_positions_user ON open_positions(user_id);
CREATE INDEX idx_notifications_user_time ON notifications(user_id, created_at DESC);

-- 014: Trial (3-day Pro from signup)
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    lemon_subscription_id TEXT UNIQUE,
    lemon_customer_id TEXT,
    variant_id TEXT,
    tier TEXT NOT NULL DEFAULT 'free',
    status TEXT NOT NULL DEFAULT 'unknown',
    trial_ends_at TIMESTAMPTZ,
    renews_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_trial ON subscriptions(trial_ends_at) WHERE status = 'on_trial';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS locale TEXT DEFAULT 'en-US';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS timezone_updated_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_user_profiles_timezone ON user_profiles(timezone);
CREATE INDEX IF NOT EXISTS idx_user_profiles_currency ON user_profiles(currency);

-- Fault-tolerant trigger: never blocks auth.users insert (fixes "Database error saving new user")
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user_trial();
CREATE OR REPLACE FUNCTION handle_new_user_trial() RETURNS TRIGGER AS $$
BEGIN
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = NEW.id) THEN
      INSERT INTO public.subscriptions(user_id, tier, status, trial_ends_at) VALUES (NEW.id, 'pro', 'on_trial', NOW() + interval '3 days');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user_trial subscriptions failed for %: %', NEW.id, SQLERRM;
  END;
  BEGIN
    INSERT INTO public.user_profiles(user_id, timezone, currency, locale, created_at)
    VALUES (
      NEW.id,
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'timezone', ''), 'UTC'),
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'currency', ''), 'USD'),
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'locale', ''), 'en-US'),
      NOW()
    ) ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user_trial profiles failed for %: %', NEW.id, SQLERRM;
    -- Fallback if preference columns don't exist yet: create bare profile
    BEGIN
      INSERT INTO public.user_profiles(user_id, created_at) VALUES (NEW.id, NOW()) ON CONFLICT (user_id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'handle_new_user_trial profiles fallback failed for %: %', NEW.id, SQLERRM;
    END;
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user_trial();

-- ============================================================
-- Realtime (live dashboard updates)
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE violations;
ALTER PUBLICATION supabase_realtime ADD TABLE daily_state;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE trade_events;