-- ============================================================
-- TradenceLab Engine Tables
-- Adds tables needed for the guardrail engine
-- ============================================================

-- 1. Guardrail Configs (replaces old guardrails table with new schema)
CREATE TABLE IF NOT EXISTS guardrail_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    guardrail_id TEXT NOT NULL,  -- L1, P3, F5F6, V1V2, etc.
    enabled BOOLEAN DEFAULT true,
    value NUMERIC NOT NULL DEFAULT 0,
    value2 NUMERIC,  -- For paired guardrails (F5F6, V1V2)
    source_guards TEXT[] DEFAULT '{}',  -- Which guards use this
    escalation_level INTEGER DEFAULT 0,  -- 0=none, 1=warned, 2=escalated, 3=nuclear
    last_violation_time TIMESTAMPTZ,
    last_violation_value TEXT,
    approaching_fired_today BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, guardrail_id)
);

-- 2. Daily State (tracks daily PnL, streaks, cooldowns)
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

-- 3. Open Positions (tracks current open positions)
CREATE TABLE IF NOT EXISTS open_positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    side TEXT NOT NULL,  -- LONG or SHORT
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

-- 4. Notifications (stores sent notifications)
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    template_id TEXT NOT NULL,  -- S1-S6, SY1-SY17, etc.
    severity TEXT NOT NULL DEFAULT 'info',  -- positive, info, warning, critical, nuclear
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    violations JSONB DEFAULT '[]',
    trade_event JSONB,
    buttons JSONB DEFAULT '[]',
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    delivered BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE guardrail_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for guardrail_configs
DROP POLICY IF EXISTS "Users can view own guardrail_configs" ON guardrail_configs;
CREATE POLICY "Users can view own guardrail_configs" ON guardrail_configs FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own guardrail_configs" ON guardrail_configs;
CREATE POLICY "Users can insert own guardrail_configs" ON guardrail_configs FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own guardrail_configs" ON guardrail_configs;
CREATE POLICY "Users can update own guardrail_configs" ON guardrail_configs FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own guardrail_configs" ON guardrail_configs;
CREATE POLICY "Users can delete own guardrail_configs" ON guardrail_configs FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for daily_state
DROP POLICY IF EXISTS "Users can view own daily_state" ON daily_state;
CREATE POLICY "Users can view own daily_state" ON daily_state FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own daily_state" ON daily_state;
CREATE POLICY "Users can insert own daily_state" ON daily_state FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own daily_state" ON daily_state;
CREATE POLICY "Users can update own daily_state" ON daily_state FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for open_positions
DROP POLICY IF EXISTS "Users can view own open_positions" ON open_positions;
CREATE POLICY "Users can view own open_positions" ON open_positions FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own open_positions" ON open_positions;
CREATE POLICY "Users can insert own open_positions" ON open_positions FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own open_positions" ON open_positions;
CREATE POLICY "Users can update own open_positions" ON open_positions FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own open_positions" ON open_positions;
CREATE POLICY "Users can delete own open_positions" ON open_positions FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for notifications
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own notifications" ON notifications;
CREATE POLICY "Users can insert own notifications" ON notifications FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_guardrail_configs_user ON guardrail_configs(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_state_user_date ON daily_state(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_open_positions_user ON open_positions(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_time ON notifications(user_id, created_at DESC);

-- Enable Realtime for live dashboard updates
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='daily_state') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE daily_state;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='notifications') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='trade_events') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE trade_events;
  END IF;
END $$;