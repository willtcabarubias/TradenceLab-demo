-- ============================================================
-- TradenceLab — 014: 3-day Pro trial from account creation
-- New account = pro for 3 days (NOW + 3 days), then free
-- ============================================================

-- 1. Add trial columns
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_subscriptions_trial ON subscriptions(trial_ends_at) WHERE status = 'on_trial';
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON subscriptions(user_id, status);

-- Backfill null created_at
UPDATE user_profiles SET created_at = NOW() WHERE created_at IS NULL;

-- 2. Trigger: new auth.users → pro trial + profile (fault-tolerant — never blocks signup)
CREATE OR REPLACE FUNCTION handle_new_user_trial() RETURNS TRIGGER AS $$
BEGIN
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = NEW.id) THEN
      INSERT INTO public.subscriptions(user_id, tier, status, trial_ends_at)
      VALUES (NEW.id, 'pro', 'on_trial', NOW() + interval '3 days');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user_trial: subscriptions insert failed for %: % (SQLSTATE %)', NEW.id, SQLERRM, SQLSTATE;
  END;
  BEGIN
    INSERT INTO public.user_profiles(user_id, created_at)
    VALUES (NEW.id, NOW())
    ON CONFLICT (user_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user_trial: user_profiles insert failed for %: % (SQLSTATE %)', NEW.id, SQLERRM, SQLSTATE;
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user_trial();

-- 3. Nightly expiry (pg_cron if available; no error if not)
DO $do_expire$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'expire-trials-daily',
      '0 0 * * *',
      $cron$UPDATE subscriptions SET status = 'expired', tier = 'free', updated_at = NOW() WHERE status = 'on_trial' AND trial_ends_at < NOW()$cron$
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron not available, skipping expire-trials schedule: %', SQLERRM;
END $do_expire$;
