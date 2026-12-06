begin;

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  task_title text,
  mode text not null,
  session_type text not null default 'focus',
  planned_duration_seconds integer,
  actual_duration_seconds integer not null default 0,
  started_at timestamptz not null,
  ended_at timestamptz,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint focus_sessions_mode_valid
    check (mode in ('pomodoro', 'custom', 'stopwatch')),

  constraint focus_sessions_type_valid
    check (session_type in ('focus', 'short_break', 'long_break')),

  constraint focus_sessions_status_valid
    check (status in (
      'active', 'paused', 'completed',
      'stopped', 'skipped', 'cancelled'
    )),

  constraint focus_sessions_planned_nonnegative
    check (
      planned_duration_seconds is null
      or planned_duration_seconds >= 0
    ),

  constraint focus_sessions_actual_nonnegative
    check (actual_duration_seconds >= 0),

  constraint focus_sessions_ended_after_start
    check (ended_at is null or ended_at >= started_at),

  constraint focus_sessions_task_title_length
    check (task_title is null or char_length(task_title) <= 500)
);

-- Additional integrity constraints.

alter table public.focus_sessions
  drop constraint if exists focus_sessions_duration_consistency;

alter table public.focus_sessions
  add constraint focus_sessions_duration_consistency
  check (
    (mode = 'stopwatch' and planned_duration_seconds is null)
    or
    (
      mode in ('pomodoro', 'custom')
      and planned_duration_seconds is not null
      and planned_duration_seconds > 0
    )
  );

alter table public.focus_sessions
  drop constraint if exists focus_sessions_type_consistency;

alter table public.focus_sessions
  add constraint focus_sessions_type_consistency
  check (
    mode = 'pomodoro' or session_type = 'focus'
  );

alter table public.focus_sessions
  drop constraint if exists focus_sessions_status_consistency;

alter table public.focus_sessions
  add constraint focus_sessions_status_consistency
  check (
    (
      status in ('active', 'paused')
      and ended_at is null
    )
    or
    (
      status in ('completed', 'stopped', 'skipped', 'cancelled')
      and ended_at is not null
    )
  );

comment on table public.focus_sessions is
  'Private focus history. One active or paused session per user.';

-- Updated timestamp.

drop trigger if exists focus_sessions_update_on_change
  on public.focus_sessions;

create trigger focus_sessions_update_on_change
before update on public.focus_sessions
for each row
execute function public.set_updated_at();

-- Prevent simultaneous active sessions.

create unique index if not exists focus_sessions_one_active_per_user
on public.focus_sessions (user_id)
where status in ('active', 'paused');

-- Prevent cross-user task associations.

create or replace function public.enforce_focus_task_ownership()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if new.task_id is not null then
    if not exists (
      select 1
      from public.tasks t
      where t.id = new.task_id
        and t.user_id = new.user_id
    ) then
      raise exception
        'task_id must reference a task owned by the session owner'
        using errcode = 'foreign_key_violation';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_focus_task_ownership()
from public, anon, authenticated;

drop trigger if exists focus_sessions_enforce_task_ownership
on public.focus_sessions;

create trigger focus_sessions_enforce_task_ownership
before insert or update of task_id, user_id
on public.focus_sessions
for each row
execute function public.enforce_focus_task_ownership();

-- Prevent session identity and ownership changes.

create or replace function public.prevent_focus_session_owner_change()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'focus session owner cannot be changed'
      using errcode = 'check_violation';
  end if;

  if new.id is distinct from old.id then
    raise exception 'focus session id cannot be changed'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_focus_session_owner_change()
from public, anon, authenticated;

drop trigger if exists focus_sessions_prevent_owner_change
on public.focus_sessions;

create trigger focus_sessions_prevent_owner_change
before update of id, user_id
on public.focus_sessions
for each row
execute function public.prevent_focus_session_owner_change();

-- Query indexes.

create index if not exists idx_focus_sessions_user_id
on public.focus_sessions (user_id);

create index if not exists idx_focus_sessions_user_started
on public.focus_sessions (user_id, started_at desc);

create index if not exists idx_focus_sessions_user_ended
on public.focus_sessions (user_id, ended_at desc);

create index if not exists idx_focus_sessions_user_status
on public.focus_sessions (user_id, status);

create index if not exists idx_focus_sessions_user_mode
on public.focus_sessions (user_id, mode);

create index if not exists idx_focus_sessions_user_type_status
on public.focus_sessions (user_id, session_type, status);

create index if not exists idx_focus_sessions_task
on public.focus_sessions (task_id);

-- Row level security.

alter table public.focus_sessions enable row level security;

revoke all on table public.focus_sessions
from public, anon, authenticated;

grant select, insert, update, delete
on table public.focus_sessions
to authenticated;

-- Owner-only read.

drop policy if exists "focus_sessions_select_own"
on public.focus_sessions;

create policy "focus_sessions_select_own"
on public.focus_sessions
for select
to authenticated
using ((select auth.uid()) = user_id);

-- Owner-only insert.

drop policy if exists "focus_sessions_insert_own"
on public.focus_sessions;

create policy "focus_sessions_insert_own"
on public.focus_sessions
for insert
to authenticated
with check ((select auth.uid()) = user_id);

-- Owner-only update.

drop policy if exists "focus_sessions_update_own"
on public.focus_sessions;

create policy "focus_sessions_update_own"
on public.focus_sessions
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- Owner-only delete.

drop policy if exists "focus_sessions_delete_own"
on public.focus_sessions;

create policy "focus_sessions_delete_own"
on public.focus_sessions
for delete
to authenticated
using ((select auth.uid()) = user_id);

commit;