-- Daynest Phase 3: Priority Management + Daily Planning Migration
-- Adds daily_plans + daily_plan_items (Daily Top Three) with integrity,
-- ownership protection, serialized RPC mutations, indexes, and owner-only RLS.
-- Hardened: authenticated clients read plans directly; all writes use the three RPCs.
-- Does NOT modify migrations 0001 or 0002. Safe to run once in Supabase SQL Editor.
--
-- Prerequisite: 0001 + 0002 applied (public.profiles, public.tasks, public.set_updated_at()).
-- tasks.priority already exists (P1..P4 | NULL) from migration 0002; no change needed.
--
-- =====================================================================
-- SQL EDITOR INSTRUCTIONS (Supabase):
--   1. Open your project -> SQL Editor -> New query.
--   2. Paste this entire file and click "Run".
--   3. Confirm no errors. Then re-run the app; /tasks/matrix, /today, /calendar
--      should load. Re-running this migration on its original schema is supported.
-- =====================================================================

begin;

-- =============================================
-- PRIORITY INDEX (optional accelerator; constraint already on tasks.priority from 0002)
-- =============================================
create index if not exists idx_tasks_user_priority on public.tasks (user_id, priority);

-- =============================================
-- DAILY_PLANS
-- =============================================
create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_date date not null,                 -- local calendar date in user's timezone
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_plans_user_date_unique unique (user_id, plan_date)
);

comment on table public.daily_plans is 'Per-user daily plan keyed by local date. Owner-only. Max 3 tasks via daily_plan_items.';
comment on column public.daily_plans.plan_date is 'Local calendar date (YYYY-MM-DD) in the user timezone. Unique per user.';

drop trigger if exists daily_plans_update_on_change on public.daily_plans;
create trigger daily_plans_update_on_change
before update on public.daily_plans
for each row
execute function public.set_updated_at();

-- =============================================
-- DAILY_PLAN_ITEMS  (Daily Top Three)
-- =============================================
create table if not exists public.daily_plan_items (
  id uuid primary key default gen_random_uuid(),
  daily_plan_id uuid not null references public.daily_plans (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,   -- task deleted => item removed
  position integer not null,                                              -- 1..3, unique within plan
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_plan_items_task_unique unique (daily_plan_id, task_id), -- no duplicate task per plan
  constraint daily_plan_items_position_range check (position between 1 and 3),
  constraint daily_plan_position_unique unique (daily_plan_id, position) deferrable initially deferred
);

comment on table public.daily_plan_items is 'Daily Top Three membership. No duplicates. Max 3. Does NOT change task priority.';
comment on column public.daily_plan_items.task_id is 'FK to tasks. Cascade delete removes the reference when task is deleted.';
comment on column public.daily_plan_items.position is '1..3 order within the plan; unique per plan; deferrable for atomic reorder.';

drop trigger if exists daily_plan_items_update_on_change on public.daily_plan_items;
create trigger daily_plan_items_update_on_change
before update on public.daily_plan_items
for each row
execute function public.set_updated_at();

-- =============================================
-- CROSS-OWNER PROTECTION
-- =============================================
-- A daily plan item's task must be owned by the SAME user as the daily plan.
create or replace function public.enforce_daily_plan_item_ownership()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_plan_user uuid;
  v_task_user uuid;
begin
  select dp.user_id into v_plan_user
  from public.daily_plans dp
  where dp.id = new.daily_plan_id;

  if v_plan_user is null then
    raise exception 'daily_plan_id must reference an existing daily plan' using errcode = 'foreign_key_violation';
  end if;

  select t.user_id into v_task_user
  from public.tasks t
  where t.id = new.task_id;

  if v_task_user is null then
    raise exception 'task_id must reference an existing task' using errcode = 'foreign_key_violation';
  end if;

  if v_plan_user <> v_task_user then
    raise exception 'daily plan and task must be owned by the same user' using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_daily_plan_item_ownership() from public;
revoke all on function public.enforce_daily_plan_item_ownership() from anon;
revoke all on function public.enforce_daily_plan_item_ownership() from authenticated;

drop trigger if exists daily_plan_items_enforce_ownership on public.daily_plan_items;
create trigger daily_plan_items_enforce_ownership
before insert or update of daily_plan_id, task_id on public.daily_plan_items
for each row
execute function public.enforce_daily_plan_item_ownership();

-- A daily plan's owner cannot be changed.
create or replace function public.prevent_daily_plan_owner_change()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.user_id <> old.user_id then
    raise exception 'daily plan owner cannot be changed' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_daily_plan_owner_change() from public;
revoke all on function public.prevent_daily_plan_owner_change() from anon;
revoke all on function public.prevent_daily_plan_owner_change() from authenticated;

drop trigger if exists daily_plans_prevent_owner_change on public.daily_plans;
create trigger daily_plans_prevent_owner_change
before update of user_id on public.daily_plans
for each row
execute function public.prevent_daily_plan_owner_change();

-- =============================================
-- DATABASE-LEVEL MAXIMUM THREE ITEMS
-- (positions 1..3 + unique position already imply <=3; explicit guard for defense in depth)
-- =============================================
create or replace function public.enforce_daily_plan_max_three()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  v_count integer;
begin
  select count(*) into v_count
  from public.daily_plan_items dpi
  where dpi.daily_plan_id = new.daily_plan_id
    and dpi.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if v_count >= 3 then
    raise exception 'daily plan supports at most three tasks' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_daily_plan_max_three() from public;
revoke all on function public.enforce_daily_plan_max_three() from anon;
revoke all on function public.enforce_daily_plan_max_three() from authenticated;

drop trigger if exists daily_plan_items_enforce_max_three on public.daily_plan_items;
create trigger daily_plan_items_enforce_max_three
before insert or update of daily_plan_id, position on public.daily_plan_items
for each row
execute function public.enforce_daily_plan_max_three();

-- =============================================
-- INDEXES
-- =============================================
create index if not exists idx_daily_plans_user_id on public.daily_plans (user_id);
create index if not exists idx_daily_plans_user_date on public.daily_plans (user_id, plan_date);
create index if not exists idx_daily_plan_items_plan on public.daily_plan_items (daily_plan_id, position);
create index if not exists idx_daily_plan_items_task on public.daily_plan_items (task_id);

-- =============================================
-- ATOMIC REORDER (RPC)
-- Re-stamps positions 1..n atomically in ONE transaction; no intermediate conflicts.
-- Verifies caller owns the plan; verifies exact membership; rejects duplicates; max 3.
-- =============================================
create or replace function public.reorder_daily_plan_items(
  p_daily_plan_id uuid,
  p_ordered_task_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := auth.uid();
  v_count integer;
  v_len integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  -- Lock the parent before reading membership or changing positions.
  -- All three mutation RPCs take this same lock.
  perform 1
  from public.daily_plans dp
  where dp.id = p_daily_plan_id and dp.user_id = v_user
  for update;

  if not found then
    raise exception 'daily plan not found' using errcode = 'no_data_found';
  end if;

  if p_ordered_task_ids is null then
    p_ordered_task_ids := '{}'::uuid[];
  end if;

  if coalesce(array_ndims(p_ordered_task_ids), 1) <> 1 then
    raise exception 'daily plan order must be a one-dimensional array' using errcode = 'check_violation';
  end if;

  v_len := cardinality(p_ordered_task_ids);
  if v_len > 3 then
    raise exception 'daily plan supports at most three tasks' using errcode = 'check_violation';
  end if;

  -- No duplicates or NULL task IDs in requested order.
  if v_len <> (select count(distinct t.task_id) from unnest(p_ordered_task_ids) as t(task_id)) then
    raise exception 'duplicate task in daily plan order' using errcode = 'check_violation';
  end if;

  -- requested order must match current membership exactly
  select count(*) into v_count from public.daily_plan_items where daily_plan_id = p_daily_plan_id;
  if v_count <> v_len then
    raise exception 'ordered task ids must match current daily plan membership' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from public.daily_plan_items dpi
    where dpi.daily_plan_id = p_daily_plan_id
      and not (dpi.task_id = any (p_ordered_task_ids))
  ) then
    raise exception 'ordered task ids must match current daily plan membership' using errcode = 'check_violation';
  end if;

  -- atomic re-stamp; defer uniqueness to end of transaction
  set constraints public.daily_plan_position_unique deferred;

  update public.daily_plan_items dpi
  set position = s.ord::int, updated_at = now()
  from (
    select t.task_id, t.ord
    from unnest(p_ordered_task_ids) with ordinality as t(task_id, ord)
  ) s
  where dpi.daily_plan_id = p_daily_plan_id
    and dpi.task_id = s.task_id;
end;
$$;

revoke all on function public.reorder_daily_plan_items(uuid, uuid[]) from public;
revoke all on function public.reorder_daily_plan_items(uuid, uuid[]) from anon;
revoke all on function public.reorder_daily_plan_items(uuid, uuid[]) from authenticated;
grant execute on function public.reorder_daily_plan_items(uuid, uuid[]) to authenticated;

-- =============================================
-- ATOMIC ADD (RPC): get-or-create plan + insert at lowest free slot, one transaction.
-- =============================================
create or replace function public.add_daily_plan_task(
  p_plan_date date,
  p_task_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := auth.uid();
  v_plan uuid;
  v_pos integer;
  v_item uuid;
  v_count integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_plan_date is null then
    raise exception 'plan_date is required' using errcode = 'check_violation';
  end if;

  -- task must exist and belong to caller (cross-owner protection)
  if not exists (select 1 from public.tasks t where t.id = p_task_id and t.user_id = v_user) then
    raise exception 'task not found or not owned by caller' using errcode = 'no_data_found';
  end if;

  insert into public.daily_plans (user_id, plan_date)
  values (v_user, p_plan_date)
  on conflict (user_id, plan_date) do nothing;

  -- Serialize add, remove, and reorder on the same parent row.
  select dp.id into v_plan
  from public.daily_plans dp
  where dp.user_id = v_user and dp.plan_date = p_plan_date
  for update;

  if not found then
    raise exception 'daily plan not found' using errcode = 'no_data_found';
  end if;

  -- no duplicate task in one daily plan
  if exists (select 1 from public.daily_plan_items where daily_plan_id = v_plan and task_id = p_task_id) then
    raise exception 'task already in daily plan' using errcode = 'unique_violation';
  end if;

  select count(*) into v_count from public.daily_plan_items where daily_plan_id = v_plan;
  if v_count >= 3 then
    raise exception 'daily plan supports at most three tasks' using errcode = 'check_violation';
  end if;

  -- lowest free slot in 1..3
  select min(p) into v_pos
  from generate_series(1, 3) p
  where not exists (
    select 1 from public.daily_plan_items dpi
    where dpi.daily_plan_id = v_plan and dpi.position = p
  );

  insert into public.daily_plan_items (daily_plan_id, task_id, position)
  values (v_plan, p_task_id, v_pos)
  returning id into v_item;

  return v_item;
end;
$$;

revoke all on function public.add_daily_plan_task(date, uuid) from public;
revoke all on function public.add_daily_plan_task(date, uuid) from anon;
revoke all on function public.add_daily_plan_task(date, uuid) from authenticated;
grant execute on function public.add_daily_plan_task(date, uuid) to authenticated;

-- =============================================
-- SAFE REMOVAL (RPC): remove item; compact remaining positions atomically.
-- =============================================
create or replace function public.remove_daily_plan_task(
  p_plan_date date,
  p_task_id uuid
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user uuid := auth.uid();
  v_plan uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  -- Lock before removing or compacting items.
  select dp.id into v_plan
  from public.daily_plans dp
  where dp.user_id = v_user and dp.plan_date = p_plan_date
  for update;

  if not found then
    return; -- nothing to remove
  end if;

  delete from public.daily_plan_items where daily_plan_id = v_plan and task_id = p_task_id;

  -- compact remaining positions to 1..n atomically (deferred uniqueness)
  set constraints public.daily_plan_position_unique deferred;
  update public.daily_plan_items dpi
  set position = s.ord::int, updated_at = now()
  from (
    select d.task_id, row_number() over (order by d.position) as ord
    from public.daily_plan_items d
    where d.daily_plan_id = v_plan
  ) s
  where dpi.daily_plan_id = v_plan and dpi.task_id = s.task_id;
end;
$$;

revoke all on function public.remove_daily_plan_task(date, uuid) from public;
revoke all on function public.remove_daily_plan_task(date, uuid) from anon;
revoke all on function public.remove_daily_plan_task(date, uuid) from authenticated;
grant execute on function public.remove_daily_plan_task(date, uuid) to authenticated;

-- =============================================
-- ROW LEVEL SECURITY (owner-only; NO admin read of other users' plans)
-- =============================================
alter table public.daily_plans enable row level security;
alter table public.daily_plan_items enable row level security;

-- Direct writes would bypass parent row locking and RPC validation.
-- Keep direct reads; mutations must go through authorized RPCs.
revoke all on table public.daily_plans from public, anon, authenticated;
revoke all on table public.daily_plan_items from public, anon, authenticated;

grant select on table public.daily_plans to authenticated;
grant select on table public.daily_plan_items to authenticated;

-- ---- daily_plans ----
drop policy if exists "daily_plans_select_own" on public.daily_plans;
create policy "daily_plans_select_own" on public.daily_plans for select to authenticated
using ((select auth.uid()) = user_id);

-- Remove any legacy write policies. No direct client writes.
drop policy if exists "daily_plans_insert_own" on public.daily_plans;

drop policy if exists "daily_plans_update_own" on public.daily_plans;

drop policy if exists "daily_plans_delete_own" on public.daily_plans;

-- ---- daily_plan_items (owner-only reads; mutations via RPC + triggers) ----
drop policy if exists "daily_plan_items_select_own" on public.daily_plan_items;
create policy "daily_plan_items_select_own" on public.daily_plan_items for select to authenticated
using (exists (
  select 1 from public.daily_plans dp
  where dp.id = daily_plan_items.daily_plan_id and dp.user_id = (select auth.uid())
));

drop policy if exists "daily_plan_items_insert_own" on public.daily_plan_items;

drop policy if exists "daily_plan_items_update_own" on public.daily_plan_items;

drop policy if exists "daily_plan_items_delete_own" on public.daily_plan_items;

commit;
