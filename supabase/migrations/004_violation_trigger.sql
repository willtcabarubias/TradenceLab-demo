-- Trigger: call Edge Function when a new violation is created (removed by 007/009)
CREATE OR REPLACE FUNCTION notify_violation()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object('record', row_to_json(NEW))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_violation_created ON violations;
CREATE TRIGGER on_violation_created
  AFTER INSERT ON violations
  FOR EACH ROW
  EXECUTE FUNCTION notify_violation();
