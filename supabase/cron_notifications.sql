-- Daynest v1.1 — Supabase Cron configuration for push notifications.
-- Apply in Supabase SQL Editor AFTER migration `0007_push_notifications.sql`
-- and after server env (VAPID_*, NOTIFICATION_CRON_SECRET, app URL) is set.
-- NOT run automatically; no production run without approval.
--
-- Requires Supabase extensions: pg_cron + pg_net.
-- Cron itself is UTC; per-user scheduling happens inside the app using each
-- user's IANA timezone. Running `*/5 * * * *` (every 5 minutes) + server-side
-- per-user checks + unique delivery claims + bounded retries = correct local
-- times, no duplicates, reduced resource usage.
--
-- Recommended: store secrets in Supabase Vault, not in cron command text.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ---------------------------------------------------------------------------
-- Vault secrets (run once; replace placeholders; do NOT commit real secrets)
-- ---------------------------------------------------------------------------
-- select vault.create_secret('https://YOUR_APP_URL', 'daynest_app_url');
-- select vault.create_secret('YOUR_NOTIFICATION_CRON_SECRET', 'daynest_cron_secret');
--
-- If Vault is unavailable in your Supabase plan, replace the `vault...` lookups
-- below with your real URL + secret (be aware cron commands are stored in
-- `cron.job`; Vault is recommended).

-- ---------------------------------------------------------------------------
-- Schedule: every 5 minutes POST /api/notifications/cron with shared secret
-- ---------------------------------------------------------------------------
-- Unschedule any previous registration first (idempotent re-apply):
-- select cron.unschedule('daynest-notifications-every-5-minutes');  -- only if exists

select cron.schedule(
  'daynest-notifications-every-5-minutes',
  '*/5 * * * *',
  $cron$
  select net.http_post(
    url := (
      select rtrim(decrypted_secret, '/')
      from vault.decrypted_secrets
      where name = 'daynest_app_url'
      limit 1
    ) || '/api/notifications/cron',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'daynest_cron_secret'
        limit 1
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $cron$
);

-- ---------------------------------------------------------------------------
-- Verify
-- ---------------------------------------------------------------------------
-- select jobname, schedule, command from cron.job where jobname = 'daynest-notifications-every-5-minutes';
-- select * from cron.job_run_details order by start_time desc limit 10;
-- select * from net._http_response order by created desc limit 10;  -- pg_net table name varies by version

-- ---------------------------------------------------------------------------
-- Simpler no-Vault variant (LESS secure; secret visible in cron.job):
-- ---------------------------------------------------------------------------
-- select cron.schedule(
--   'daynest-notifications-every-5-minutes',
--   '*/5 * * * *',
--   $$
--   select net.http_post(
--     url := 'https://YOUR_APP_URL/api/notifications/cron',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer YOUR_NOTIFICATION_CRON_SECRET'
--     ),
--     body := '{}'::jsonb,
--     timeout_milliseconds := 30000
--   );
--   $$
-- );
