-- Fix: Drop the trigger that's blocking user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS create_default_guardrails();
