-- ============================================================
-- TradenceLab Equity History
-- Time-series of account equity snapshots used to render the
-- dashboard equity curve with real, interval-bucketed data.
-- ============================================================

CREATE TABLE IF NOT EXISTS equity_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    equity NUMERIC NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast windowed queries + retention trim
CREATE INDEX IF NOT EXISTS idx_equity_history_user_time ON equity_history(user_id, recorded_at DESC);

-- Enable RLS (backend uses service role, but policies keep the
-- anon/auth path safe if ever used)
ALTER TABLE equity_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own equity_history" ON equity_history;
CREATE POLICY "Users can view own equity_history" ON equity_history
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own equity_history" ON equity_history;
CREATE POLICY "Users can insert own equity_history" ON equity_history
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Retention helper: keep only the most recent p_keep snapshots per user.
-- Called sparingly from the backend after recording a snapshot so the
-- table cannot grow unbounded.
CREATE OR REPLACE FUNCTION trim_equity_history(p_user UUID, p_keep INT)
RETURNS void
LANGUAGE sql
AS $$
    DELETE FROM equity_history
    WHERE user_id = p_user
      AND id IN (
        SELECT id FROM equity_history
        WHERE user_id = p_user
        ORDER BY recorded_at DESC
        OFFSET p_keep
      );
$$;
