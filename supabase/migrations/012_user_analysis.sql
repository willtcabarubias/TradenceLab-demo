-- ============================================================
-- TradenceLab — 012: User analysis (hybrid silent analyze, cap 100)
-- One-time per user, stores templated AI analysis + preset
-- ============================================================

CREATE TABLE IF NOT EXISTS user_analysis (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id TEXT NOT NULL DEFAULT 'a',
  trade_count INTEGER DEFAULT 0,
  has_enough_data BOOLEAN DEFAULT false,
  analysis JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_analysis ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own analysis" ON user_analysis;
CREATE POLICY "Users can view own analysis" ON user_analysis FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own analysis" ON user_analysis;
CREATE POLICY "Users can insert own analysis" ON user_analysis FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own analysis" ON user_analysis;
CREATE POLICY "Users can update own analysis" ON user_analysis FOR UPDATE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_user_analysis_user ON user_analysis(user_id);
