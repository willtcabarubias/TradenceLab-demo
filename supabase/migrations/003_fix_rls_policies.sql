-- Fix: Add INSERT policies for trade_events and violations
DROP POLICY IF EXISTS "Users can insert own trade_events" ON trade_events;
CREATE POLICY "Users can insert own trade_events" ON trade_events FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own violations" ON violations;
CREATE POLICY "Users can insert own violations" ON violations FOR INSERT WITH CHECK (auth.uid() = user_id);
