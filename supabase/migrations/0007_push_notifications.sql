-- Daynest v1.1: Web Push notifications (task deadlines + daily planning).
-- Safe to run once in a Supabase Postgres project after migration 0001 + 0002.
-- Do NOT run against production without approval. No secrets are stored in app
-- code; VAPID + cron secrets live in server environment / Supabase Vault only.
--
-- Timezone: reminders are evaluated per user in `user_preferences.timezone`
-- (IANA name); `daily_planning_reminder_time` is local wall-clock `time`.
-- Duplicate prevention: `notification_deliveries` unique claim per
-- (user, kind, occurrence key, subscription); inserts are claimed atomically.
-- `sent` can never re-claim; failed `retryable` claims can re-claim only when
-- `next_retry_at` has arrived; re-claim increments `attempts`; `max_attempts`
-- bounds retries; concurrent re-claims are safe via conditional atomic updates.
-- Account isolation: every row is keyed by `user_id`; RLS owner-only; cron reads
-- use the service role server-side after verifying a shared secret; push keys
-- are never returned to clients.

begin;

-- =============================================
-- USER PREFERENCES: notification toggles + reminder time
-- =============================================

alter table public.user_preferences
  add column if not exists push_deadline_reminders boolean not null default false,
  add column if not exists push_daily_planning boolean not null default false,
  add column if not exists daily_planning_reminder_time time not null default '08:00';

comment on column public.user_preferences.push_deadline_reminders is
  'Opt-in: Web Push when an incomplete task reaches its deadline.';
comment on column public.user_preferences.push_daily_planning is
  'Opt-in: daily Web Push reminder for daily planning.';
comment on column public.user_preferences.daily_planning_reminder_time is
  'Local wall-clock reminder time in user_preferences.timezone; default 08:00.';

grant select (push_deadline_reminders, push_daily_planning, daily_planning_reminder_time)
  on table public.user_preferences to authenticated;
grant update (push_deadline_reminders, push_daily_planning, daily_planning_reminder_time)
  on table public.user_preferences to authenticated;

-- =============================================
-- PUSH SUBSCRIPTIONS (Web Push / VAPID)
-- =============================================

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Browser-provided push service endpoint. One active registration per endpoint.
  endpoint text not null,
  -- RFC 8291 keys returned by PushSubscription; server-only, never readable by clients.
  p256dh text not null,
  auth text not null,
  user_agent text,
  expiration_time timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  constraint push_subscriptions_endpoint_not_empty check (char_length(trim(endpoint)) > 0),
  constraint push_subscriptions_endpoint_length check (char_length(endpoint) <= 2000),
  constraint push_subscriptions_p256dh_length check (char_length(p256dh) between 1 and 512),
  constraint push_subscriptions_auth_length check (char_length(auth) between 1 and 512),
  constraint push_subscriptions_user_agent_length check (user_agent is null or char_length(user_agent) <= 512)
);

comment on table public.push_subscriptions is 'Web Push subscriptions per user/device. Server-validated registration; keys are secrets; owner-only reads; service-role sender.';
comment on column public.push_subscriptions.endpoint is 'Push service URL. Unique per device; another account''s endpoint is never re-pointed.';
comment on column public.push_subscriptions.p256dh is 'Client public key (base64url). Never expose to clients in SELECT.';
comment on column public.push_subscriptions.auth is 'Client auth secret (base64url). Never expose to clients in SELECT.';

create unique index if not exists push_subscriptions_endpoint_unique
  on public.push_subscriptions (endpoint);
create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);

drop trigger if exists push_subscriptions_update_on_change on public.push_subscriptions;
create trigger push_subscriptions_update_on_change
before update on public.push_subscriptions
for each row
execute function public.set_updated_at();

alter table public.push_subscriptions enable row level security;
revoke all on table public.push_subscriptions from anon;
revoke all on table public.push_subscriptions from authenticated;

-- Owner-only reads. Column-level grants deliberately EXCLUDE `p256dh` + `auth`.
-- NO client INSERT / UPDATE grants or policies: writes go only through verified
-- server-side `/api/notifications/subscribe`, which validates `endpoint`
-- (HTTPS, no credentials/custom ports, public DNS, SSRF / private-IP blocks)
-- before INSERT/UPDATE. Service-role server writes are scoped to auth.uid()
-- supplied by the verified session; clients cannot choose `user_id`.
grant select (id, user_id, endpoint, user_agent, expiration_time, created_at, updated_at, last_seen_at)
  on table public.push_subscriptions to authenticated;
grant delete on table public.push_subscriptions to authenticated; -- own-row convenience; app uses verified server DELETE

-- Idempotent cleanup if re-applying after an earlier draft.
drop policy if exists "push_subscriptions_insert_own" on public.push_subscriptions;
drop policy if exists "push_subscriptions_update_own" on public.push_subscriptions;

drop policy if exists "push_subscriptions_select_own" on public.push_subscriptions;
create policy "push_subscriptions_select_own"
on public.push_subscriptions
for select
to authenticated
using (user_id = (select auth.uid()));

-- Defensive cleanup policy for any explicitly granted owner DELETE.
drop policy if exists "push_subscriptions_delete_own" on public.push_subscriptions;
create policy "push_subscriptions_delete_own"
on public.push_subscriptions
for delete
to authenticated
using (user_id = (select auth.uid()));

-- =============================================
-- NOTIFICATION DELIVERIES (duplicate prevention + audit, no secrets)
-- =============================================

create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  dedupe_key text not null,
  task_id uuid references public.tasks (id) on delete cascade,
  subscription_id uuid not null references public.push_subscriptions (id) on delete cascade,
  occurrence_at timestamptz,
  status text not null default 'pending',
  status_code integer,
  error_code text,
  attempts integer not null default 0,
  max_attempts integer not null default 3,
  retryable boolean not null default false,
  next_retry_at timestamptz,
  last_attempt_at timestamptz,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  constraint notification_deliveries_kind_valid check (kind in ('task_deadline', 'daily_planning')),
  constraint notification_deliveries_status_valid check (status in ('pending', 'sent', 'failed')),
  constraint notification_deliveries_dedupe_key_length check (char_length(dedupe_key) between 1 and 500),
  constraint notification_deliveries_error_code_length check (error_code is null or char_length(error_code) <= 64),
  constraint notification_deliveries_attempts_nonnegative check (attempts >= 0),
  constraint notification_deliveries_attempts_bounded check (attempts <= max_attempts),
  constraint notification_deliveries_max_attempts_valid check (max_attempts between 1 and 10),
  -- The atomic claim: one delivery per user + kind + occurrence + device.
  constraint notification_deliveries_dedupe_unique
    unique (user_id, kind, dedupe_key, subscription_id)
);

comment on table public.notification_deliveries is
  'Atomic per-recipient/per-subscription send log. Unique claim prevents duplicate notifications across repeated or overlapping cron runs.';
comment on column public.notification_deliveries.dedupe_key is
  'Stable occurrence id. Tasks: task id + scheduled occurrence UTC. Daily: daily_planning + local date.';

create index if not exists notification_deliveries_user_id_created_at_idx
  on public.notification_deliveries (user_id, created_at desc);
create index if not exists notification_deliveries_task_id_idx
  on public.notification_deliveries (task_id);

alter table public.notification_deliveries enable row level security;
revoke all on table public.notification_deliveries from anon;
revoke all on table public.notification_deliveries from authenticated;

-- Server-only (service role). RLS enabled with no client policies/grants:
-- no account can read or write another user's (or its own) delivery audit rows.
-- Owner-scoped history can be added later; nothing here weakens isolation.

commit;
