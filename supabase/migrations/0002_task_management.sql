-- Daynest Phase 2: Task Management Migration
-- Adds categories, tasks, subtasks with constraints, indexes, triggers,
-- ownership protection, and Row Level Security (owner-only access).
-- Safe to run once in the Supabase SQL Editor. Does NOT modify migration 0001.
--
-- Prerequisite: migration 0001_foundation_auth_roles.sql has been applied
-- (public.profiles, public.set_updated_at(), public.app_role exist).

begin;

-- =============================================
-- CATEGORIES TABLE
-- =============================================

-- Category color enum (approved Daynest palette accents).
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'category_color' and n.nspname = 'public'
  ) then
    create type public.category_color as enum (
      'forest-green',
      'olive-leaf',
      'warm-paper',
      'soft-moss',
      'terracotta',
      'morning-sun'
    );
  end if;
end
$$;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  color public.category_color not null default 'olive-leaf',
  icon text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_name_not_empty check (char_length(trim(name)) > 0),
  constraint categories_name_length check (char_length(name) <= 80),
  constraint categories_icon_length check (icon is null or char_length(icon) <= 64)
);

comment on table public.categories is 'User categories for task organization. Owner-only access.';
comment on column public.categories.user_id is 'Owning profile. Cascade delete on profile removal.';
comment on column public.categories.name is 'Category display name. Case-insensitive unique per user.';
comment on column public.categories.color is 'Assigned color from approved palette (category_color enum).';
comment on column public.categories.icon is 'Optional icon identifier for UI.';

-- Case-insensitive uniqueness of category name per user (expression index).
create unique index if not exists categories_name_user_unique
  on public.categories (user_id, lower(name));

drop trigger if exists categories_update_on_change on public.categories;
create trigger categories_update_on_change
before update on public.categories
for each row
execute function public.set_updated_at();

-- =============================================
-- TASKS TABLE
-- =============================================

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  title text not null,
  description text,
  status text not null default 'pending',
  priority text,
  planned_date date,
  due_date date,
  due_time time,
  estimated_duration_minutes integer,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_not_empty check (char_length(trim(title)) > 0),
  constraint tasks_title_length check (char_length(title) <= 500),
  constraint tasks_description_length check (description is null or char_length(description) <= 10000),
  constraint tasks_status_valid check (status in ('pending', 'in_progress', 'completed')),
  constraint tasks_priority_valid check (priority is null or priority in ('P1', 'P2', 'P3', 'P4')),
  constraint tasks_estimated_positive check (estimated_duration_minutes is null or estimated_duration_minutes > 0),
  constraint tasks_due_time_only_with_date check (due_time is null or due_date is not null),
  constraint tasks_completed_consistent check (
    (status = 'completed' and completed_at is not null)
    or (status <> 'completed' and completed_at is null)
  )
);

comment on table public.tasks is 'User task management. Owner-only access via RLS.';
comment on column public.tasks.user_id is 'Owning profile. Cascade delete on profile removal.';
comment on column public.tasks.category_id is 'Nullable FK to categories. SET NULL on category delete (task becomes uncategorized).';
comment on column public.tasks.title is 'Task title. Required.';
comment on column public.tasks.description is 'Optional task details.';
comment on column public.tasks.status is 'Task lifecycle: pending | in_progress | completed.';
comment on column public.tasks.priority is 'Optional priority: P1..P4 or NULL.';
comment on column public.tasks.planned_date is 'Calendar date planned for the task. Tasks without planned date can land in Inbox.';
comment on column public.tasks.due_date is 'Optional deadline date.';
comment on column public.tasks.due_time is 'Optional deadline time of day (requires due_date).';
comment on column public.tasks.estimated_duration_minutes is 'Optional estimated effort in minutes (positive).';
comment on column public.tasks.completed_at is 'Timestamp when marked completed. NULL unless status = completed.';
comment on column public.tasks.created_at is 'Creation timestamp.';
comment on column public.tasks.updated_at is 'Last modification timestamp (set by trigger).';

drop trigger if exists tasks_update_on_change on public.tasks;
create trigger tasks_update_on_change
before update on public.tasks
for each row
execute function public.set_updated_at();

-- =============================================
-- SUBTASKS TABLE
-- =============================================

create table if not exists public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subtasks_title_not_empty check (char_length(trim(title)) > 0),
  constraint subtasks_title_length check (char_length(title) <= 500),
  constraint subtasks_sort_nonnegative check (sort_order >= 0)
);

comment on table public.subtasks is 'Sub-items within a task. Ownership follows parent task. Cascades on parent delete.';
comment on column public.subtasks.task_id is 'FK to tasks. Cascade delete removes all subtasks of the parent.';
comment on column public.subtasks.title is 'Subtask title. Required.';
comment on column public.subtasks.is_completed is 'Completion flag per subtask.';
comment on column public.subtasks.sort_order is 'Order index for display / reorder. Lower sorts first.';

drop trigger if exists subtasks_update_on_change on public.subtasks;
create trigger subtasks_update_on_change
before update on public.subtasks
for each row
execute function public.set_updated_at();

-- =============================================
-- OWNERSHIP PROTECTION
-- =============================================

-- A task's category must belong to the same user as the task.
create or replace function public.enforce_task_category_ownership()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if new.category_id is not null then
    if not exists (
      select 1
      from public.categories c
      where c.id = new.category_id
        and c.user_id = new.user_id
    ) then
      raise exception 'category_id must reference a category owned by the task owner'
        using errcode = 'foreign_key_violation';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_task_category_ownership() from public;
revoke all on function public.enforce_task_category_ownership() from anon;
revoke all on function public.enforce_task_category_ownership() from authenticated;

drop trigger if exists tasks_enforce_category_ownership on public.tasks;
create trigger tasks_enforce_category_ownership
before insert or update of category_id, user_id on public.tasks
for each row
execute function public.enforce_task_category_ownership();

-- Ownership of a task cannot be transferred to another user.
create or replace function public.prevent_task_owner_change()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.user_id <> old.user_id then
    raise exception 'task owner cannot be changed' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_task_owner_change() from public;
revoke all on function public.prevent_task_owner_change() from anon;
revoke all on function public.prevent_task_owner_change() from authenticated;

drop trigger if exists tasks_prevent_owner_change on public.tasks;
create trigger tasks_prevent_owner_change
before update of user_id on public.tasks
for each row
execute function public.prevent_task_owner_change();

-- =============================================
-- INDEXES
-- =============================================

create index if not exists idx_categories_user_id on public.categories (user_id);
create index if not exists idx_tasks_user_id on public.tasks (user_id);
create index if not exists idx_tasks_category_id on public.tasks (category_id);
create index if not exists idx_tasks_status on public.tasks (status);
create index if not exists idx_tasks_planned_date on public.tasks (planned_date);
create index if not exists idx_tasks_due_date on public.tasks (due_date);
create index if not exists idx_tasks_user_status on public.tasks (user_id, status);
create index if not exists idx_tasks_user_planned_date on public.tasks (user_id, planned_date);
create index if not exists idx_subtasks_task_id on public.subtasks (task_id);
create index if not exists idx_subtasks_task_sort on public.subtasks (task_id, sort_order);

-- =============================================
-- ROW LEVEL SECURITY (owner-only; admins get NO access to private data)
-- =============================================

alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;

-- Strict privileges. RLS policies below restrict rows.
revoke all on table public.categories from anon;
revoke all on table public.tasks from anon;
revoke all on table public.subtasks from anon;
revoke all on table public.categories from authenticated;
revoke all on table public.tasks from authenticated;
revoke all on table public.subtasks from authenticated;

grant select, insert, update, delete on table public.categories to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;
grant select, insert, update, delete on table public.subtasks to authenticated;

-- ---- categories ----

drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own"
on public.categories for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own"
on public.categories for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own"
on public.categories for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own"
on public.categories for delete to authenticated
using ((select auth.uid()) = user_id);

-- ---- tasks ----

drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own"
on public.tasks for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own"
on public.tasks for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own"
on public.tasks for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own"
on public.tasks for delete to authenticated
using ((select auth.uid()) = user_id);

-- ---- subtasks (ownership follows parent task) ----

drop policy if exists "subtasks_select_own" on public.subtasks;
create policy "subtasks_select_own"
on public.subtasks for select to authenticated
using (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id
      and t.user_id = (select auth.uid())
  )
);

drop policy if exists "subtasks_insert_own" on public.subtasks;
create policy "subtasks_insert_own"
on public.subtasks for insert to authenticated
with check (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id
      and t.user_id = (select auth.uid())
  )
);

drop policy if exists "subtasks_update_own" on public.subtasks;
create policy "subtasks_update_own"
on public.subtasks for update to authenticated
using (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id
      and t.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id
      and t.user_id = (select auth.uid())
  )
);

drop policy if exists "subtasks_delete_own" on public.subtasks;
create policy "subtasks_delete_own"
on public.subtasks for delete to authenticated
using (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id
      and t.user_id = (select auth.uid())
  )
);

commit;
