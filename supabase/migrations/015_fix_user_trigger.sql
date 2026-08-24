-- ============================================================
-- Fix: "Database error saving new user" — make signup never fail
-- handle_new_user_trial previously had no EXCEPTION handling; any
-- insert error (RSL, duplicate, missing column) aborted the whole
-- auth.users transaction and surfaced as the generic 500 message
-- "Database error saving new user" with no detail to the client.
-- This version is fault-tolerant: each insert is wrapped, logs a
-- WARNING, and still returns NEW so the auth user is created.
-- ============================================================

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user_trial();

CREATE OR REPLACE FUNCTION handle_new_user_trial() RETURNS TRIGGER AS $$
BEGIN
  -- 1) subscriptions — create 3-day Pro trial
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = NEW.id) THEN
      INSERT INTO public.subscriptions(user_id, tier, status, trial_ends_at)
      VALUES (NEW.id, 'pro', 'on_trial', NOW() + interval '3 days');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user_trial: subscriptions insert failed for %: % (SQLSTATE %)', NEW.id, SQLERRM, SQLSTATE;
  END;

  -- 2) user_profiles — server-side onboarding state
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
