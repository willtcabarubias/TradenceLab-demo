-- Migration 011: Strip to 7 canonical guardrails (long IDs)
-- Deletes all legacy guardrail_configs not in the final 7 and ensures only 7 remain.
-- Final IDs: daily_loss_limit, max_leverage, cooldown_after_loss, max_trades_per_day,
--            daily_profit_target, max_open_positions, position_size_limit

-- 1. Remove legacy rows (28 old short IDs like L1, P3, F5F6 etc.)
DELETE FROM guardrail_configs
WHERE guardrail_id NOT IN (
  'daily_loss_limit',
  'max_leverage',
  'cooldown_after_loss',
  'max_trades_per_day',
  'daily_profit_target',
  'max_open_positions',
  'position_size_limit'
);

-- 2. Also clean legacy violations referencing old rule_type if table exists with that column
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='violations' AND column_name='rule_type') THEN
    DELETE FROM violations WHERE rule_type NOT IN (
      'daily_loss_limit','max_leverage','cooldown_after_loss','max_trades_per_day',
      'daily_profit_target','max_open_positions','position_size_limit'
    );
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='violations' AND column_name='guardrail_id' AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='violations' AND column_name='guardrail_id' AND data_type='uuid')) THEN
    -- violations.guardrail_id was UUID referencing old guardrails table — keep but nothing to migrate
    NULL;
  END IF;
END $$;

-- 3. Optional: ensure RLS still applies (no change, just safety)
-- No schema change — guardrail_id remains TEXT.
