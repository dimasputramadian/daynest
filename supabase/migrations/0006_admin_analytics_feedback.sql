-- DAYNEST PHASE 8 — ADMIN DASHBOARD, ANALYTICS & FEEDBACK
-- Corrected first-install migration 0006. DOES NOT modify 0001–0005.
-- Apply only after confirming 0006 has not previously been applied; test in staging first.
-- Server integration: analytics RPCs require a server-only service_role client.
-- Derive p_user_id from verified authentication, never from the request body.
-- Guest p_rate_key: server-derived stable lowercase 64-hex HMAC; never a raw IP or event ID.
-- Missing/invalid guest keys use one shared fallback bucket, not a fresh key per event.
-- p_occurred_at is retained for RPC compatibility; the DB records server receipt time.
-- Prerequisite: 0001..0005 applied (profiles, app_role, is_admin(), set_updated_at, RLS).
--
-- SECURITY MODEL
--  * RLS enabled on every new table; deny-by-default; strict revoke + grant.
--  * No raw INSERT/UPDATE/DELETE for anon or authenticated on analytics_events / audit_logs.
--  * Analytics writes ONLY via SECURITY DEFINER RPCs (validated whitelist, no private payload, dedup, size limits).
--  * Admin reads/mutations ONLY via RLS is_admin() and/or SECURITY DEFINER admin RPCs that re-verify is_admin().
--  * Admin is NOT granted access to private user tables (tasks, journal_entries, focus_sessions, daily_*, user_preferences).
--  * Role is server-controlled (profiles.role); not readable-for-write; no privilege escalation; role not taken from user metadata.
--  * Fixed search_path = pg_catalog, public on all SECURITY DEFINER functions; execute revoked from public/anon; granted narrowly.

begin;

-- =====================================================================
-- ANALYTICS EVENTS (PRD FR-26). Privacy-friendly, aggregate-only for admin.
-- =====================================================================
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,                         -- client idempotency key (dedup); NOT a secret
  event_name text not null,                       -- WHITELIST
  occurred_at timestamptz not null default now(),
  route text,                                     -- sanitized path, NO query string / sensitive params
  feature text,                                   -- feature category only
  device_category text,                           -- mobile|tablet|desktop|unknown
  user_id uuid references public.profiles(id) on delete set null,  -- pseudonymous owner; NULL for guest
  is_guest boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,    -- minimal allowed keys only; size-limited
  created_at timestamptz not null default now(),

  constraint analytics_event_name_valid check (event_name in (
    'page_view','signup_completed','feature_opened','task_created','task_completed',
    'focus_session_started','focus_session_completed','journal_feature_opened',
    'breathing_started','feedback_submitted','pwa_install_completed'
  )),
  constraint analytics_event_id_length check (char_length(event_id) between 1 and 128),
  constraint analytics_route_length check (route is null or char_length(route) <= 512),
  constraint analytics_feature_length check (feature is null or char_length(feature) <= 64),
  constraint analytics_device_valid check (device_category is null or device_category in ('mobile','tablet','desktop','unknown')),
  constraint analytics_metadata_is_object check (jsonb_typeof(metadata) = 'object'),
  constraint analytics_metadata_size check (pg_column_size(metadata) <= 2048),
  -- prohibited private keys can never be stored
  constraint analytics_metadata_no_private check (
    not (metadata ?| array[
      'title','name','description','content','task_title','journal','brain_dump','reflection',
      'email','password','token','secret','query','query_string','access_token','refresh_token','credential'
    ])
  ),
  -- idempotency: one event_name + event_id
  constraint analytics_event_dedup unique (event_name, event_id)
);

comment on table public.analytics_events is 'Privacy-friendly internal analytics. NO private task/journal/brain-dump content; aggregate admin read only; inserts only via SECURITY DEFINER RPC.';
comment on column public.analytics_events.user_id is 'Pseudonymous owner (profiles.id); NULL for guest. Separated from registered-user stats.';
comment on column public.analytics_events.route is 'Sanitized route path; query string stripped.';
comment on column public.analytics_events.metadata is 'Minimal allowed keys only; <=2KB; no private data.';

create index if not exists idx_analytics_events_name_occurred on public.analytics_events (event_name, occurred_at desc);
create index if not exists idx_analytics_events_occurred on public.analytics_events (occurred_at desc);
create index if not exists idx_analytics_events_route on public.analytics_events (route);
create index if not exists idx_analytics_events_user on public.analytics_events (user_id);
create index if not exists idx_analytics_events_feature on public.analytics_events (feature);
create index if not exists idx_analytics_events_guest on public.analytics_events (is_guest);

alter table public.analytics_events enable row level security;
revoke all on table public.analytics_events from public, anon, authenticated;
-- No table-level SELECT/INSERT/UPDATE/DELETE for clients. Admin reads via RLS policy + RPC only.

drop policy if exists "analytics_select_admin" on public.analytics_events;
create policy "analytics_select_admin" on public.analytics_events for select to authenticated
using ((select public.is_admin()));

-- =====================================================================
-- =====================================================================
-- Analytics write RPCs.
--  * SECURITY DEFINER + fixed search_path.
--  * NOT callable by anon/authenticated; EXECUTE granted ONLY to service_role.
--  * The single supported ingestion path is the validated + rate-limited server endpoint
--    (/api/analytics) and server-side recordAnalyticsEvent(); a client cannot bypass validation.
--  * RPC itself re-validates: whitelist, route allowlist, metadata allowlist, no private data,
--    dedup, size, AND database-level rate limiting. user identity is supplied by trusted server
--    (p_user_id) because service role has no auth.uid(); it can never be forged by a browser.
-- =====================================================================

-- ---- STRICT route allowlist (mirrors app). No private IDs; normalized [id]. ----
create or replace function public.is_allowed_analytics_route(p text)
returns boolean
language sql
immutable
set search_path = pg_catalog, public
as $$
  select p is not null and p in (
    '/','/breathe','/focus','/login','/register','/forgot-password','/reset-password','/auth/callback',
    '/privacy','/terms','/support','/offline',
    '/today','/tasks','/tasks/inbox','/tasks/upcoming','/tasks/completed','/tasks/matrix','/tasks/[id]',
    '/calendar','/focus/history','/journal','/journal/new','/journal/[id]','/journal/brain-dump','/review','/settings','/feedback',
    '/admin','/admin/traffic','/admin/users','/admin/features','/admin/feedback','/admin/system'
  );
$$;

-- ---- normalize route inside DB too: strip query/hash, cap, drop if not allowed ----
create or replace function public.sanitize_analytics_route(p text)
returns text
language plpgsql
immutable
set search_path = pg_catalog, public
as $$
declare v text;
begin
  if p is null then return null; end if;
  v := split_part(split_part(p, '?', 1), '#', 1);
  v := left(v, 512);
  v := rtrim(v, '/');
  if v = '' then v := '/'; end if;
  if public.is_allowed_analytics_route(v) then return v; end if;
  return null;
end;
$$;

-- ---- rate limit table (no client access) ----
create table if not exists public.analytics_rate_limits (
  key text primary key,
  count integer not null default 0,
  window_start timestamptz not null default now()
);
alter table public.analytics_rate_limits enable row level security;
revoke all on table public.analytics_rate_limits from public, anon, authenticated;
create index if not exists idx_analytics_rate_limits_window on public.analytics_rate_limits (window_start);
-- Optional scheduled maintenance (trusted DB job, not browser):
-- delete from public.analytics_rate_limits where window_start < now() - interval '1 day';

create or replace function public.analytics_check_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_count integer;
begin
  if p_key is null or length(p_key) = 0 or char_length(p_key) > 200
     or p_limit is null or p_limit < 1 or p_limit > 10000
     or p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400
  then return false; end if;

  -- Bounded opportunistic cleanup of idle buckets; index supports the age scan.
  -- Also schedule an explicit periodic cleanup in staging/production if traffic is low.
  if random() < 0.01 then
    delete from public.analytics_rate_limits r
    where r.key in (
      select expired.key from public.analytics_rate_limits expired
      where expired.window_start < now() - interval '1 day'
      order by expired.window_start
      limit 200 for update skip locked
    );
  end if;
  with upsert as (
    insert into public.analytics_rate_limits(key, count, window_start)
    values (left(p_key, 200), 1, now())
    on conflict (key) do update set
      count = case when public.analytics_rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
                   then 1 else public.analytics_rate_limits.count + 1 end,
      window_start = case when public.analytics_rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
                          then now() else public.analytics_rate_limits.window_start end
    returning count
  )
  select count into v_count from upsert;
  return coalesce(v_count, 1) <= greatest(1, p_limit);
end;
$$;
revoke all on function public.analytics_check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.analytics_check_rate_limit(text, integer, integer) to service_role;

-- ---- Strict finite feature values. No arbitrary text is stored. ----
-- Recognized values are preserved to avoid changing existing chart labels.
create or replace function public.sanitize_analytics_feature(p text)
returns text
language sql
immutable
set search_path = pg_catalog, public
as $$
  select case when p in (
    'today','tasks','task','task_management','Task Management',
    'matrix','priority_matrix','Priority Matrix','daily_planning','Daily Planning',
    'daily_plan','calendar','Calendar','focus','focus_timer','Focus Timer',
    'journal','journaling','Journaling','brain_dump','Brain Dump',
    'breathe','breathing','breathing_exercise','Breathing','Breathing Exercise',
    'review','productivity_review','Productivity Review','feedback','Feedback',
    'auth','settings','pwa','landing','admin'
  ) then p else null end;
$$;

-- Strict event-scoped metadata. Only known enum values are stored.
-- Missing/unknown fields are dropped. Do not store free-form strings, nested data,
-- identifiers, journal content, task contents, user details, or feedback messages.
create or replace function public.sanitize_analytics_metadata(p_event_name text, p jsonb)
returns jsonb
language plpgsql
immutable
set search_path = pg_catalog, public
as $$
declare v jsonb := '{}'::jsonb; value_text text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return v; end if;

  if p_event_name = 'feedback_submitted' and jsonb_typeof(p->'category') = 'string' then
    value_text := p->>'category';
    if value_text in ('General Feedback','Bug Report','Feature Request','UI/UX Suggestion','Performance Issue','Other') then
      v := jsonb_build_object('category', value_text);
    end if;
  elsif p_event_name in ('focus_session_started','focus_session_completed') and jsonb_typeof(p->'mode') = 'string' then
    value_text := p->>'mode';
    if value_text in ('pomodoro','custom','stopwatch') then
      v := jsonb_build_object('mode', value_text);
    end if;
  elsif p_event_name = 'feature_opened' and jsonb_typeof(p->'feature') = 'string' then
    value_text := public.sanitize_analytics_feature(p->>'feature');
    if value_text is not null then v := jsonb_build_object('feature', value_text); end if;
  end if;
  return v;
end;
$$;

-- Helpers are internal to the ingestion functions.
revoke all on function public.is_allowed_analytics_route(text) from public, anon, authenticated;
revoke all on function public.sanitize_analytics_route(text) from public, anon, authenticated;
revoke all on function public.sanitize_analytics_feature(text) from public, anon, authenticated;
revoke all on function public.sanitize_analytics_metadata(text, jsonb) from public, anon, authenticated;

create or replace function public.record_analytics_event(
  p_event_name text,
  p_event_id text,
  p_occurred_at timestamptz default now(),
  p_route text default null,
  p_feature text default null,
  p_device_category text default null,
  p_metadata jsonb default '{}'::jsonb,
  p_user_id uuid default null,
  p_rate_key text default null
) returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_uid uuid := p_user_id;  -- trusted server-supplied; service role has no auth.uid(); cannot be forged by browser
  v_event_id text;
  v_meta jsonb;
  v_route text;
  v_device text;
begin
  if p_event_name is null or p_event_name not in (
    'page_view','signup_completed','feature_opened','task_created','task_completed',
    'focus_session_started','focus_session_completed','journal_feature_opened',
    'breathing_started','feedback_submitted','pwa_install_completed'
  ) then raise exception 'invalid analytics event' using errcode = '22023'; end if;

  if v_uid is null then raise exception 'authenticated analytics requires verified user' using errcode = '22023'; end if;
  if p_event_id is null or char_length(trim(p_event_id)) not between 1 and 128 then
    raise exception 'invalid analytics event id' using errcode = '22023';
  end if;
  -- Hash the idempotency key with the verified user to avoid storing arbitrary text
  -- and to prevent cross-user dedup collisions. A retry retains the same hash.
  v_event_id := encode(sha256(convert_to(v_uid::text || ':' || trim(p_event_id), 'UTF8')), 'hex');

  -- Rate bucket for an authenticated account is fixed, not request-controlled.
  -- Return normally on throttling so the increment persists in the transaction.
  if not public.analytics_check_rate_limit('user:' || v_uid::text, 120, 60) then return; end if;

  v_route := public.sanitize_analytics_route(p_route);
  v_device := p_device_category;
  if v_device is not null and v_device not in ('mobile','tablet','desktop','unknown') then v_device := 'unknown'; end if;
  v_meta := public.sanitize_analytics_metadata(p_event_name, p_metadata);

  insert into public.analytics_events(event_name, event_id, occurred_at, route, feature, device_category, user_id, is_guest, metadata)
  values(p_event_name, v_event_id, now(), v_route, public.sanitize_analytics_feature(p_feature), v_device,
         v_uid, false, v_meta)
  on conflict (event_name, event_id) do nothing;
end;
$$;

revoke all on function public.record_analytics_event(text, text, timestamptz, text, text, text, jsonb, uuid, text) from public, anon, authenticated;
grant execute on function public.record_analytics_event(text, text, timestamptz, text, text, text, jsonb, uuid, text) to service_role;

create or replace function public.record_guest_analytics_event(
  p_event_name text,
  p_event_id text,
  p_occurred_at timestamptz default now(),
  p_route text default null,
  p_feature text default null,
  p_device_category text default null,
  p_rate_key text default null
) returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_event_id text;
  v_route text;
  v_device text;
begin
  if p_event_name is null or p_event_name not in ('page_view','feature_opened','breathing_started','pwa_install_completed') then
    raise exception 'invalid guest analytics event' using errcode = '22023';
  end if;
  if p_event_id is null or char_length(trim(p_event_id)) not between 1 and 128 then
    raise exception 'invalid analytics event id' using errcode = '22023';
  end if;
  -- Only a stable, server-derived HMAC is accepted. A missing or invalid key
  -- uses a common bucket; it cannot create a new rate window per event.
  v_event_id := encode(sha256(convert_to('guest:' || coalesce(case when p_rate_key ~ '^[0-9a-f]{64}$' then p_rate_key end, 'unknown') || ':' || trim(p_event_id), 'UTF8')), 'hex');
  if not public.analytics_check_rate_limit(
    'guest:' || coalesce(case when p_rate_key ~ '^[0-9a-f]{64}$' then p_rate_key end, 'unknown'), 60, 60
  ) then return; end if;
  v_route := public.sanitize_analytics_route(p_route);
  v_device := p_device_category;
  if v_device is not null and v_device not in ('mobile','tablet','desktop','unknown') then v_device := 'unknown'; end if;
  insert into public.analytics_events(event_name, event_id, occurred_at, route, feature, device_category, user_id, is_guest, metadata)
  values(p_event_name, v_event_id, now(), v_route, public.sanitize_analytics_feature(p_feature), v_device, null, true, '{}'::jsonb)
  on conflict (event_name, event_id) do nothing;
end;
$$;
revoke all on function public.record_guest_analytics_event(text, text, timestamptz, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_guest_analytics_event(text, text, timestamptz, text, text, text, text) to service_role;

-- FEEDBACK (PRD FR-24/FR-27). Owner + admin. No private data beyond what user submits.
-- =====================================================================
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer,
  category text not null default 'General Feedback',
  message text not null,
  status text not null default 'new',
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint feedback_rating_range check (rating is null or (rating between 1 and 5)),
  constraint feedback_category_valid check (category in (
    'General Feedback','Bug Report','Feature Request','UI/UX Suggestion','Performance Issue','Other'
  )),
  constraint feedback_message_length check (char_length(trim(message)) between 1 and 4000),
  constraint feedback_admin_note_length check (admin_note is null or char_length(admin_note) <= 2000),
  constraint feedback_status_valid check (status in ('new','reviewed','in_progress','resolved'))
);

comment on table public.feedback is 'User-submitted feedback. Owner reads own; admin reads/manages status; no raw HTML; render as safe text.';

create index if not exists idx_feedback_user on public.feedback (user_id);
create index if not exists idx_feedback_status on public.feedback (status);
create index if not exists idx_feedback_category on public.feedback (category);
create index if not exists idx_feedback_created on public.feedback (created_at desc);
create index if not exists idx_feedback_user_created on public.feedback (user_id, created_at desc);

drop trigger if exists feedback_update_on_change on public.feedback;
create trigger feedback_update_on_change before update on public.feedback for each row execute function public.set_updated_at();

alter table public.feedback enable row level security;
revoke all on table public.feedback from public, anon, authenticated;

grant select, insert on table public.feedback to authenticated;          -- own insert; read own
-- Column grants must be revoked separately; table-level REVOKE does not remove them.
revoke update (status, admin_note) on table public.feedback from public, anon, authenticated;
-- Status/note changes must use update_feedback_status() so they cannot bypass audit.

-- owner reads own
drop policy if exists "feedback_select_own" on public.feedback;
create policy "feedback_select_own" on public.feedback for select to authenticated
using ((select auth.uid()) = user_id);

-- admin reads all (administrative only; NOT private task/journal/focus data)
drop policy if exists "feedback_select_admin" on public.feedback;
create policy "feedback_select_admin" on public.feedback for select to authenticated
using ((select public.is_admin()));

-- owner inserts own; status must start 'new'; no admin_note by owner
drop policy if exists "feedback_insert_own" on public.feedback;
create policy "feedback_insert_own" on public.feedback for insert to authenticated
with check ((select auth.uid()) = user_id and status = 'new' and admin_note is null);

-- No direct UPDATE policy, even for an admin browser session.
-- The SECURITY DEFINER RPC below checks admin status and updates + audits atomically.
drop policy if exists "feedback_update_admin" on public.feedback;

-- =====================================================================
-- ADMIN AUDIT LOGS (PRD §15.1 audit_logs; FR-27 administrative audit event)
-- =====================================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_action_length check (char_length(action) between 1 and 128),
  constraint audit_target_type_length check (char_length(target_type) between 1 and 64),
  constraint audit_metadata_is_object check (jsonb_typeof(metadata) = 'object'),
  constraint audit_metadata_size check (pg_column_size(metadata) <= 2048)
);

comment on table public.audit_logs is 'Administrative audit. Admin read; inserts only via SECURITY DEFINER RPC; no client write.';

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_admin on public.audit_logs (admin_user_id, created_at desc);
create index if not exists idx_audit_logs_target on public.audit_logs (target_type, target_id);

alter table public.audit_logs enable row level security;
revoke all on table public.audit_logs from public, anon, authenticated;

drop policy if exists "audit_logs_select_admin" on public.audit_logs;
create policy "audit_logs_select_admin" on public.audit_logs for select to authenticated
using ((select public.is_admin()));

-- =====================================================================
-- update_feedback_status RPC (admin-only; status + optional note + audit event; no other fields touched)
-- =====================================================================
create or replace function public.update_feedback_status(
  p_feedback_id uuid,
  p_status text,
  p_admin_note text default null
) returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_admin uuid := auth.uid();
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('new','reviewed','in_progress','resolved') then
    raise exception 'invalid status' using errcode = 'check_violation';
  end if;

  update public.feedback
     set status = p_status,
         admin_note = case when p_admin_note is null then admin_note else left(p_admin_note, 2000) end,
         updated_at = now()
   where id = p_feedback_id;

  if not found then
    raise exception 'feedback not found' using errcode = 'no_data_found';
  end if;

  insert into public.audit_logs(admin_user_id, action, target_type, target_id, metadata)
  values (v_admin, 'feedback_status_update', 'feedback', p_feedback_id, jsonb_build_object('status', p_status));
end;
$$;

revoke all on function public.update_feedback_status(uuid, text, text) from public, anon;
grant execute on function public.update_feedback_status(uuid, text, text) to authenticated;

-- =====================================================================
-- PROFILES: admin reads minimum account identity (NOT private user data; no password). Owner-only still applies.
-- =====================================================================
drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles for select to authenticated
using ((select public.is_admin()));

-- =====================================================================
-- ADMIN USER LISTING RPC (minimum fields; incl email from auth.users; NO password; admin-only; paginated; search; sort)
-- =====================================================================
create or replace function public.admin_list_users(
  p_search text default null,
  p_limit integer default 20,
  p_offset integer default 0,
  p_sort text default 'created_desc'
) returns table (
  id uuid,
  display_name text,
  email text,
  role public.app_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_limit integer := greatest(1, least(100, coalesce(p_limit, 20)));
  v_offset integer := greatest(0, coalesce(p_offset, 0));
  v_sort text := coalesce(p_sort, 'created_desc');
  v_search text;
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  v_search := nullif(trim(coalesce(p_search, '')), '');

  return query
  with base as (
    select p.id, p.display_name, u.email::text as email, p.role, p.created_at,
           u.last_sign_in_at, u.email_confirmed_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where v_search is null
       or p.display_name ilike '%' || replace(replace(v_search, '%', '\%'), '_', '\_') || '%'
       or u.email::text ilike '%' || replace(replace(v_search, '%', '\%'), '_', '\_') || '%'
  ), counted as (
    select *, count(*) over () as total_count from base
  )
  select c.id, c.display_name, c.email, c.role, c.created_at, c.last_sign_in_at, c.email_confirmed_at, c.total_count
  from counted c
  order by
    case when v_sort = 'created_asc' then c.created_at end asc,
    case when v_sort = 'created_desc' then c.created_at end desc,
    case when v_sort = 'email_asc' then c.email end asc,
    case when v_sort = 'email_desc' then c.email end desc,
    case when v_sort = 'last_sign_in' then c.last_sign_in_at end desc nulls last,
    c.id
  limit v_limit offset v_offset;
end;
$$;

revoke all on function public.admin_list_users(text, integer, integer, text) from public, anon;
grant execute on function public.admin_list_users(text, integer, integer, text) to authenticated;

-- =====================================================================
-- ADMIN OVERVIEW RPC (aggregate counts only; no private content; admin-only; period filter)
-- p_from/p_to are timestamptz window; totals separated; active = distinct user_id with valid event; guest separated.
-- =====================================================================
create or replace function public.admin_overview(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;

  select jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'new_users', (select count(*) from public.profiles where created_at >= p_from and created_at < p_to),
    'page_views', (select count(*) from public.analytics_events where event_name='page_view' and occurred_at >= p_from and occurred_at < p_to),
    'guest_visits', (select count(*) from public.analytics_events where event_name='page_view' and is_guest and occurred_at >= p_from and occurred_at < p_to),
    'registered_visits', (select count(*) from public.analytics_events where event_name='page_view' and not is_guest and occurred_at >= p_from and occurred_at < p_to),
    'active_users', (select count(distinct user_id) from public.analytics_events where user_id is not null and occurred_at >= p_from and occurred_at < p_to),
    'feature_events', (select count(*) from public.analytics_events where event_name <> 'page_view' and occurred_at >= p_from and occurred_at < p_to),
    'feedback_total', (select count(*) from public.feedback where created_at >= p_from and created_at < p_to),
    'feedback_unreviewed', (select count(*) from public.feedback where status='new' and created_at >= p_from and created_at < p_to),
    'sanitized_errors', null::bigint  -- unavailable (not zero): no error data source
  ) into v;

  return v;
end;
$$;

revoke all on function public.admin_overview(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_overview(timestamptz, timestamptz) to authenticated;

-- =====================================================================
-- ADMIN TRAFFIC RPC (per-day series + top routes + active + guest; aggregate only)
-- =====================================================================
create or replace function public.admin_traffic(p_from timestamptz, p_to timestamptz, p_tz text default 'Asia/Jakarta')
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;

  select jsonb_build_object(
    'per_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', d, 'page_views', pv, 'active_users', au, 'guest_visits', gv, 'registered_visits', rv) order by d)
      from (
        select (occurred_at at time zone p_tz)::date as d,
               count(*) filter (where event_name='page_view') as pv,
               count(distinct user_id) filter (where user_id is not null) as au,
               count(*) filter (where event_name='page_view' and is_guest) as gv,
               count(*) filter (where event_name='page_view' and not is_guest) as rv
        from public.analytics_events
        where occurred_at >= p_from and occurred_at < p_to
        group by (occurred_at at time zone p_tz)::date
      ) s
    ), '[]'::jsonb),
    'top_routes', coalesce((
      select jsonb_agg(jsonb_build_object('route', route, 'count', c) order by c desc)
      from (
        select route, count(*) as c
        from public.analytics_events
        where event_name='page_view' and route is not null and occurred_at >= p_from and occurred_at < p_to
        group by route
        order by c desc
        limit 15
      ) s
    ), '[]'::jsonb),
    'total_page_views', (select count(*) from public.analytics_events where event_name='page_view' and occurred_at >= p_from and occurred_at < p_to),
    'active_users', (select count(distinct user_id) from public.analytics_events where user_id is not null and occurred_at >= p_from and occurred_at < p_to),
    'guest_visits', (select count(*) from public.analytics_events where event_name='page_view' and is_guest and occurred_at >= p_from and occurred_at < p_to),
    'registered_visits', (select count(*) from public.analytics_events where event_name='page_view' and not is_guest and occurred_at >= p_from and occurred_at < p_to)
  ) into v;

  return v;
end;
$$;

revoke all on function public.admin_traffic(timestamptz, timestamptz, text) from public, anon;
grant execute on function public.admin_traffic(timestamptz, timestamptz, text) to authenticated;

-- =====================================================================
-- ADMIN FEATURE USAGE RPC (aggregate per event/feature; no content)
-- =====================================================================
create or replace function public.admin_feature_usage(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'not authorized' using errcode = '42501'; end if;

  select jsonb_build_object(
    'by_event', coalesce((
      select jsonb_agg(jsonb_build_object('event_name', event_name, 'count', c, 'unique_users', uu) order by c desc)
      from (select event_name, count(*) as c, count(distinct user_id) as uu
            from public.analytics_events
            where event_name <> 'page_view' and occurred_at >= p_from and occurred_at < p_to
            group by event_name) s
    ), '[]'::jsonb),
    'by_feature', coalesce((
      select jsonb_agg(jsonb_build_object('feature', feature, 'count', c) order by c desc)
      from (select feature, count(*) as c
            from public.analytics_events
            where feature is not null and occurred_at >= p_from and occurred_at < p_to
            group by feature) s
    ), '[]'::jsonb)
  ) into v;

  return v;
end;
$$;

revoke all on function public.admin_feature_usage(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_feature_usage(timestamptz, timestamptz) to authenticated;

commit;
