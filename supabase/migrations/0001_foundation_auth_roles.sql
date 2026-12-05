-- Daynest Phase 1 foundation: roles, profiles, preferences, RLS.
-- This migration is safe to run in a Supabase Postgres project.

begin;

create extension if not exists pgcrypto;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'app_role' and n.nspname = 'public'
  ) then
    create type public.app_role as enum ('user', 'admin');
  end if;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (display_name is null or char_length(display_name) <= 60),
  constraint profiles_avatar_url_length check (avatar_url is null or char_length(avatar_url) <= 500)
);

comment on table public.profiles is 'Application profile for each authenticated user. Role is server-controlled.';
comment on column public.profiles.role is 'Application authorization role. Never user-editable.';

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  theme text not null default 'system',
  timezone text not null default 'Asia/Jakarta',
  default_focus_minutes integer not null default 25,
  default_short_break_minutes integer not null default 5,
  default_long_break_minutes integer not null default 15,
  timer_sound_enabled boolean not null default true,
  timer_sound_volume numeric(3,2) not null default 0.60,
  reduced_motion text not null default 'system',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_preferences_theme_check check (theme in ('system', 'light', 'dark')),
  constraint user_preferences_reduced_motion_check check (reduced_motion in ('system', 'on', 'off')),
  constraint user_preferences_focus_minutes_check check (default_focus_minutes between 1 and 120),
  constraint user_preferences_short_break_minutes_check check (default_short_break_minutes between 1 and 60),
  constraint user_preferences_long_break_minutes_check check (default_long_break_minutes between 1 and 60),
  constraint user_preferences_timer_sound_volume_check check (timer_sound_volume >= 0 and timer_sound_volume <= 1),
  constraint user_preferences_timezone_length check (char_length(timezone) between 1 and 64)
);

comment on table public.user_preferences is 'Per-user preferences. Owner-only access.';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

drop trigger if exists set_user_preferences_updated_at on public.user_preferences;
create trigger set_user_preferences_updated_at
before update on public.user_preferences
for each row
execute function public.set_updated_at();

-- Creates profile + default preferences after auth signup.
-- Role is always 'user'. Never read role from metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  requested_name text;
  safe_name text;
begin
  requested_name := new.raw_user_meta_data ->> 'display_name';
  if requested_name is not null then
    safe_name := nullif(left(trim(requested_name), 60), '');
  else
    safe_name := null;
  end if;

  insert into public.profiles (id, display_name, role)
  values (new.id, safe_name, 'user')
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Ensure trigger function cannot be executed directly by client roles.
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- Admin check for server-side/RLS use. SECURITY DEFINER bypasses RLS to avoid recursion.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_admin() from anon;
revoke all on function public.is_admin() from authenticated;
grant execute on function public.is_admin() to authenticated;

-- Defensive: updated_at helper is not needed by clients.
revoke all on function public.set_updated_at() from public;
revoke all on function public.set_updated_at() from anon;
revoke all on function public.set_updated_at() from authenticated;

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;

-- Strict privileges. No table-level UPDATE/INSERT/DELETE for client roles.
revoke all on table public.profiles from anon;
revoke all on table public.profiles from authenticated;
revoke all on table public.user_preferences from anon;
revoke all on table public.user_preferences from authenticated;

grant select (id, display_name, avatar_url, role, created_at, updated_at)
  on table public.profiles to authenticated;
grant update (display_name, avatar_url)
  on table public.profiles to authenticated;

grant select (
  user_id, theme, timezone,
  default_focus_minutes, default_short_break_minutes, default_long_break_minutes,
  timer_sound_enabled, timer_sound_volume, reduced_motion,
  created_at, updated_at
) on table public.user_preferences to authenticated;
grant update (
  theme, timezone,
  default_focus_minutes, default_short_break_minutes, default_long_break_minutes,
  timer_sound_enabled, timer_sound_volume, reduced_motion
) on table public.user_preferences to authenticated;

-- Profiles: owner-only read/update. No insert/delete policy for clients.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Preferences: owner-only read/update. Insert is done by trigger.
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
on public.user_preferences
for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
on public.user_preferences
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- No admin read policy for private user preferences/profiles in Phase 1.
-- Service role bypasses RLS for administrative operations when explicitly used server-side.

commit;
