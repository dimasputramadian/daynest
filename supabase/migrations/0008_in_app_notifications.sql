-- =====================================================
-- DAYNEST V1.2
-- 0008_in_app_notifications.sql
-- In-App Notification Center
-- Prerequisite: migrations 0001-0007
-- =====================================================

begin;

-- =====================================================
-- 1. NOTIFICATIONS TABLE
-- =====================================================

create table if not exists public.in_app_notifications (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references public.profiles(id) on delete cascade,

  kind text not null,

  title text not null,
  message text not null,
  url text not null,

  entity_id uuid not null,
  dedupe_key text not null,

  read_at timestamptz,
  created_at timestamptz not null default now(),

  constraint in_app_notifications_kind_valid
    check (kind in ('task_deadline', 'feedback_new')),

  constraint in_app_notifications_title_length
    check (char_length(title) between 1 and 200),

  constraint in_app_notifications_message_length
    check (char_length(message) between 1 and 1000),

  constraint in_app_notifications_url_length
    check (char_length(url) between 1 and 500),

  constraint in_app_notifications_url_internal
    check (
      (
        kind = 'task_deadline'
        and url = '/tasks/' || entity_id::text
      )
      or
      (
        kind = 'feedback_new'
        and url = '/admin/feedback?focus='
          || entity_id::text
          || '#feedback-'
          || entity_id::text
      )
    ),

  constraint in_app_notifications_dedupe_key_length
    check (char_length(dedupe_key) between 1 and 300),

  constraint in_app_notifications_dedupe_unique
    unique (user_id, kind, dedupe_key)
);

comment on table public.in_app_notifications is
  'Private in-app notifications with persistent read status.';

comment on column public.in_app_notifications.read_at is
  'NULL means unread.';

comment on column public.in_app_notifications.dedupe_key is
  'Stable notification occurrence identifier.';

-- =====================================================
-- 2. INDEXES
-- =====================================================

create index if not exists
  idx_in_app_notifications_user_created
  on public.in_app_notifications (
    user_id,
    created_at desc
  );

create index if not exists
  idx_in_app_notifications_user_kind_created
  on public.in_app_notifications (
    user_id,
    kind,
    created_at desc
  );

create index if not exists
  idx_in_app_notifications_user_unread
  on public.in_app_notifications (
    user_id,
    kind
  )
  where read_at is null;

create index if not exists
  idx_in_app_notifications_entity
  on public.in_app_notifications (entity_id);

-- =====================================================
-- 3. ROW LEVEL SECURITY
-- =====================================================

alter table public.in_app_notifications
  enable row level security;

revoke all on table public.in_app_notifications
  from public, anon, authenticated;

grant select
  on table public.in_app_notifications
  to authenticated;

grant insert (
  user_id,
  kind,
  title,
  message,
  url,
  entity_id,
  dedupe_key
)
on table public.in_app_notifications
to authenticated;

grant update (read_at)
  on table public.in_app_notifications
  to authenticated;

-- =====================================================
-- 4. SELECT POLICY
-- =====================================================

drop policy if exists "in_app_notifications_select_own"
  on public.in_app_notifications;

create policy "in_app_notifications_select_own"
on public.in_app_notifications
for select
to authenticated
using (
  user_id = (select auth.uid())
  and (
    kind = 'task_deadline'
    or (
      kind = 'feedback_new'
      and (select public.is_admin())
    )
  )
);

-- =====================================================
-- 5. INSERT POLICY
-- Users can request their own task notifications only.
-- Feedback notifications are created by trusted trigger.
-- =====================================================

drop policy if exists "in_app_notifications_insert_own"
  on public.in_app_notifications;

create policy "in_app_notifications_insert_own"
on public.in_app_notifications
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and kind = 'task_deadline'
);

-- =====================================================
-- 6. UPDATE POLICY
-- Only read_at can be updated.
-- =====================================================

drop policy if exists "in_app_notifications_update_own"
  on public.in_app_notifications;

create policy "in_app_notifications_update_own"
on public.in_app_notifications
for update
to authenticated
using (
  user_id = (select auth.uid())
  and (
    kind = 'task_deadline'
    or (
      kind = 'feedback_new'
      and (select public.is_admin())
    )
  )
)
with check (
  user_id = (select auth.uid())
  and (
    kind = 'task_deadline'
    or (
      kind = 'feedback_new'
      and (select public.is_admin())
    )
  )
);

-- No client DELETE grant or policy.

-- =====================================================
-- 7. VALIDATE TASK DEADLINE NOTIFICATION
-- =====================================================

create or replace function
  public.validate_task_deadline_notification()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_task record;
  v_timezone text;
  v_deadline timestamptz;
begin

  -- Feedback notifications are handled by a separate
  -- SECURITY DEFINER trigger and restricted by RLS.
  if new.kind <> 'task_deadline' then
    return new;
  end if;

  -- Prevent cross-user notification creation.
  if auth.uid() is null
    or new.user_id is distinct from auth.uid()
  then
    raise exception 'Unauthorized notification owner'
      using errcode = '42501';
  end if;

  -- Read only a valid, incomplete task owned by the user.
  select
    t.id,
    t.title,
    t.due_date,
    t.due_time
  into v_task
  from public.tasks t
  where t.id = new.entity_id
    and t.user_id = new.user_id
    and t.status in ('pending', 'in_progress')
    and t.due_date is not null;

  -- Missing, completed, deleted, or unauthorized task.
  if not found then
    return null;
  end if;

  -- Resolve the user's timezone.
  select p.timezone
  into v_timezone
  from public.user_preferences p
  where p.user_id = new.user_id;

  v_timezone := coalesce(
    nullif(trim(v_timezone), ''),
    'Asia/Jakarta'
  );

  -- Invalid timezone fallback.
  if not exists (
    select 1
    from pg_catalog.pg_timezone_names
    where name = v_timezone
  ) then
    v_timezone := 'Asia/Jakarta';
  end if;

  -- Date-only task defaults to 23:59 local time.
  v_deadline := (
    v_task.due_date
    + coalesce(v_task.due_time, time '23:59')
  ) at time zone v_timezone;

  -- Never notify before the deadline is exceeded.
  if v_deadline >= now() then
    return null;
  end if;

  -- Generate canonical notification content.
  new.title := 'Tugas melewati deadline';

  new.message :=
    'Tugas "' || left(v_task.title, 900)
    || '" telah melewati deadline.';

  new.url := '/tasks/' || v_task.id::text;

  new.entity_id := v_task.id;

  -- Stable UTC occurrence identifier.
  new.dedupe_key :=
    v_task.id::text || ':' ||
    to_char(
      v_deadline at time zone 'UTC',
      'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'
    );

  new.read_at := null;
  new.created_at := now();

  return new;
end;
$$;

revoke all on function
  public.validate_task_deadline_notification()
  from public, anon, authenticated;

drop trigger if exists
  in_app_validate_task_deadline
  on public.in_app_notifications;

create trigger in_app_validate_task_deadline
before insert on public.in_app_notifications
for each row
execute function public.validate_task_deadline_notification();

-- =====================================================
-- 8. ADMIN FEEDBACK NOTIFICATION
-- =====================================================

create or replace function
  public.notify_admins_new_feedback()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin

  insert into public.in_app_notifications (
    user_id,
    kind,
    title,
    message,
    url,
    entity_id,
    dedupe_key
  )
  select
    p.id,
    'feedback_new',
    'Feedback baru',
    'Ada feedback baru dari pengguna.',
    '/admin/feedback?focus='
      || new.id::text
      || '#feedback-'
      || new.id::text,
    new.id,
    new.id::text
  from public.profiles p
  where p.role = 'admin'
  on conflict (user_id, kind, dedupe_key)
  do nothing;

  return new;
end;
$$;

revoke all on function public.notify_admins_new_feedback()
  from public, anon, authenticated;

drop trigger if exists feedback_notify_admins_in_app
  on public.feedback;

create trigger feedback_notify_admins_in_app
after insert on public.feedback
for each row
execute function public.notify_admins_new_feedback();

-- =====================================================
-- END MIGRATION
-- =====================================================

commit;