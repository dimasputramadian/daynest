-- RLS Policies for Phase 2 tables (categories, tasks, subtasks).
--
-- NOTE: migration `supabase/migrations/0002_task_management.sql` already
-- enables RLS, sets privileges, and creates these policies. This file is a
-- standalone, idempotent re-application for reference / repair only.
-- Do NOT need to run this after applying migration 0002.
-- Owner-only access. Admins receive NO access to other users' private data.

begin;

alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;

-- =============================================
-- CATEGORIES
-- =============================================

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

-- =============================================
-- TASKS
-- =============================================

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

-- =============================================
-- SUBTASKS (ownership follows parent task)
-- =============================================

drop policy if exists "subtasks_select_own" on public.subtasks;
create policy "subtasks_select_own"
on public.subtasks for select to authenticated
using (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id and t.user_id = (select auth.uid())
  )
);

drop policy if exists "subtasks_insert_own" on public.subtasks;
create policy "subtasks_insert_own"
on public.subtasks for insert to authenticated
with check (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id and t.user_id = (select auth.uid())
  )
);

drop policy if exists "subtasks_update_own" on public.subtasks;
create policy "subtasks_update_own"
on public.subtasks for update to authenticated
using (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id and t.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id and t.user_id = (select auth.uid())
  )
);

drop policy if exists "subtasks_delete_own" on public.subtasks;
create policy "subtasks_delete_own"
on public.subtasks for delete to authenticated
using (
  exists (
    select 1 from public.tasks t
    where t.id = subtasks.task_id and t.user_id = (select auth.uid())
  )
);

commit;
