-- ============================================================
-- TradenceLab — 018: Drop legacy guardrails table + fix violations FK
-- Legacy guardrails table (001_initial_schema) is dead code — app uses
-- guardrail_configs (TEXT guardrail_id like 'daily_loss_limit').
-- violations.guardrail_id was UUID FK → dangling. Fix to TEXT.
-- ============================================================

-- 1. Drop FK if exists (violations_guardrail_id_fkey)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='violations_guardrail_id_fkey') THEN
    ALTER TABLE violations DROP CONSTRAINT violations_guardrail_id_fkey;
  END IF;
END $$;

-- 2. Alter violations.guardrail_id to TEXT (keeps existing TEXT values like 'daily_loss_limit')
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='violations' AND column_name='guardrail_id' AND data_type='uuid') THEN
    ALTER TABLE violations ALTER COLUMN guardrail_id TYPE TEXT USING guardrail_id::TEXT;
  END IF;
END $$;

-- 3. Drop legacy guardrails table (dead code — 001)
DROP TABLE IF EXISTS guardrails CASCADE;

-- 4. Ensure violations still has RLS (re-create policy if needed after type change — policies stay)
-- No new policies needed
