-- ============================================================
-- TradenceLab — 016: User preferences (timezone, currency)
-- Store user timezone and currency for per-user local-day logic
-- ============================================================

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS locale TEXT DEFAULT 'en-US';
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS timezone_updated_at TIMESTAMPTZ;

-- Backfill already handled by DEFAULT, but ensure existing rows have values
UPDATE user_profiles SET timezone = 'UTC' WHERE timezone IS NULL;
UPDATE user_profiles SET currency = 'USD' WHERE currency IS NULL;

-- Index for frequent lookup
CREATE INDEX IF NOT EXISTS idx_user_profiles_timezone ON user_profiles(timezone);
CREATE INDEX IF NOT EXISTS idx_user_profiles_currency ON user_profiles(currency);

-- Update trigger function to include defaults on new user creation
-- FAULT-TOLERANT: never blocks auth.users insert — signup must always succeed.
-- Each insert is wrapped; failures log a warning instead of erroring the signup.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user_trial() CASCADE;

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
    -- Fallback if preference columns don't exist yet (016 partially applied): create bare profile
    BEGIN
      INSERT INTO public.user_profiles(user_id, created_at) VALUES (NEW.id, NOW()) ON CONFLICT (user_id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'handle_new_user_trial profiles fallback failed for %: %', NEW.id, SQLERRM;
    END;
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user_trial();
