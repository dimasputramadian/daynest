-- DAYNEST PHASE 5 — JOURNALING & BRAIN DUMP

begin;

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  content text not null,
  entry_date date not null default current_date,
  entry_type text not null default 'free_journal',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint journal_title_length
    check (title is null or char_length(title) <= 200),

  constraint journal_content_not_empty
    check (content ~ '[^[:space:]]'),

  constraint journal_content_length
    check (char_length(content) <= 50000),

  constraint journal_entry_type_valid
    check (
      entry_type in (
        'free_journal',
        'morning_reflection',
        'evening_reflection',
        'brain_dump'
      )
    ),

  constraint journal_title_not_only_spaces
    check (
      title is null or title ~ '[^[:space:]]'
    )
);

comment on table public.journal_entries is
  'Private journal and Brain Dump. Owner-only access.';

comment on column public.journal_entries.title is
  'Optional title, maximum 200 characters.';

comment on column public.journal_entries.content is
  'Private plain text, maximum 50000 characters.';

comment on column public.journal_entries.entry_date is
  'Local calendar date selected by user.';

comment on column public.journal_entries.updated_at is
  'Last modification used for optimistic concurrency.';

-- Automatically update modification timestamp.

drop trigger if exists journal_entries_update_on_change
on public.journal_entries;

create trigger journal_entries_update_on_change
before update on public.journal_entries
for each row
execute function public.set_updated_at();

-- Prevent identity and ownership changes.

create or replace function public.prevent_journal_owner_change()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'journal owner cannot be changed'
      using errcode = 'check_violation';
  end if;

  if new.id is distinct from old.id then
    raise exception 'journal id cannot be changed'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_journal_owner_change()
from public, anon, authenticated;

drop trigger if exists journal_entries_prevent_owner_change
on public.journal_entries;

create trigger journal_entries_prevent_owner_change
before update of id, user_id
on public.journal_entries
for each row
execute function public.prevent_journal_owner_change();

-- Query indexes.

create index if not exists idx_journal_user_id
on public.journal_entries (user_id);

create index if not exists idx_journal_user_date
on public.journal_entries (user_id, entry_date desc);

create index if not exists idx_journal_user_created
on public.journal_entries (user_id, created_at desc);

create index if not exists idx_journal_user_updated
on public.journal_entries (user_id, updated_at desc);

create index if not exists idx_journal_user_type
on public.journal_entries (user_id, entry_type);

create index if not exists idx_journal_user_type_date
on public.journal_entries (user_id, entry_type, entry_date desc);

-- Row Level Security.

alter table public.journal_entries
enable row level security;

revoke all on table public.journal_entries
from public, anon, authenticated;

grant select, insert, update, delete
on table public.journal_entries
to authenticated;

-- Owner-only read.

drop policy if exists "journal_select_own"
on public.journal_entries;

create policy "journal_select_own"
on public.journal_entries
for select
to authenticated
using ((select auth.uid()) = user_id);

-- Owner-only insert.

drop policy if exists "journal_insert_own"
on public.journal_entries;

create policy "journal_insert_own"
on public.journal_entries
for insert
to authenticated
with check ((select auth.uid()) = user_id);

-- Owner-only update.

drop policy if exists "journal_update_own"
on public.journal_entries;

create policy "journal_update_own"
on public.journal_entries
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- Owner-only delete.

drop policy if exists "journal_delete_own"
on public.journal_entries;

create policy "journal_delete_own"
on public.journal_entries
for delete
to authenticated
using ((select auth.uid()) = user_id);

commit;