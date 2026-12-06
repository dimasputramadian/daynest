import { JOURNAL_ENTRY_TYPES } from "@/features/journal/types";
import type { JournalEntryType } from "@/types/database";

export function isJournalType(v: string): v is JournalEntryType {
  return (JOURNAL_ENTRY_TYPES as readonly string[]).includes(v);
}

import type { JournalEntry, JournalListFilters, JournalSort } from "@/features/journal/types";

/** Pure client-side filter + sort mirror (server also filters in DB). No content logging. */
export function applyJournalFilters(entries: readonly JournalEntry[], filters: JournalListFilters): JournalEntry[] {
  const q = (filters.query ?? "").trim().toLowerCase();
  let out = entries.filter((e) => {
    if (q && !(`${e.title ?? ""} ${e.content}`.toLowerCase().includes(q))) return false;
    if (filters.entryType && filters.entryType !== "all" && e.entry_type !== filters.entryType) return false;
    if (filters.fromDate && e.entry_date < filters.fromDate) return false;
    if (filters.toDate && e.entry_date > filters.toDate) return false;
    return true;
  });
  const sort: JournalSort = filters.sort ?? "newest";
  out = [...out].sort((a, b) => (sort === "oldest" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)));
  return out;
}
