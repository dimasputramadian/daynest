import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { JournalEntry, JournalListFilters, JournalListResult } from "@/features/journal/types";
import type { JournalEntryType } from "@/types/database";

export class JournalLoadError extends Error {
  constructor(message: string) { super(message); this.name = "JournalLoadError"; }
}

const JOURNAL_TYPES: readonly JournalEntryType[] = ["free_journal", "morning_reflection", "evening_reflection", "brain_dump"];
function isJournalType(v: string): v is JournalEntryType { return (JOURNAL_TYPES as readonly string[]).includes(v); }

function mapRow(r: { id: string; user_id: string; title: string | null; content: string; entry_date: string; entry_type: string; created_at: string; updated_at: string }): JournalEntry {
  return {
    id: r.id, user_id: r.user_id, title: r.title, content: r.content, entry_date: r.entry_date,
    entry_type: isJournalType(r.entry_type) ? r.entry_type : "free_journal", created_at: r.created_at, updated_at: r.updated_at,
  };
}

/** Escape ilike wildcards + separators to avoid pattern injection. */
function escapeIlike(q: string): string { return q.replace(/[\\%_(),.]/g, " ").trim(); }

/** Owner-scoped + RLS; paginated; search title/content; filter type + date; sort. */
export async function loadJournalEntries(userId: string, filters: JournalListFilters = {}): Promise<JournalListResult> {
  const supabase = await createClient();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 10));
  const sortAscending = filters.sort === "oldest";

  let query = supabase
    .from("journal_entries")
    .select("id, user_id, title, content, entry_date, entry_type, created_at, updated_at", { count: "exact" })
    .eq("user_id", userId);

  if (filters.entryType && filters.entryType !== "all") query = query.eq("entry_type", filters.entryType);
  if (filters.fromDate) query = query.gte("entry_date", filters.fromDate);
  if (filters.toDate) query = query.lte("entry_date", filters.toDate);

  const q = escapeIlike(filters.query ?? "");
  if (q) query = query.or(`title.ilike.%${q}%,content.ilike.%${q}%`);

  query = query.order("created_at", { ascending: sortAscending }).range((page - 1) * pageSize, page * pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw new JournalLoadError(`Jurnal gagal dimuat: ${error.message}`);

  const total = count ?? 0;
  return { entries: (data ?? []).map(mapRow), total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Single owned entry or null. Throws on read error. */
export async function loadJournalEntry(userId: string, id: string): Promise<JournalEntry | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("journal_entries")
    .select("id, user_id, title, content, entry_date, entry_type, created_at, updated_at")
    .eq("id", id).eq("user_id", userId).maybeSingle();
  if (error) throw new JournalLoadError(`Jurnal gagal dimuat: ${error.message}`);
  return data ? mapRow(data) : null;
}
