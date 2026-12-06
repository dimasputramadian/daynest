import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { JournalEditor } from "@/features/journal/components/JournalEditor";
import { getUserTimezone, loadCategories } from "@/features/tasks/data";
import { todayInTimeZone } from "@/features/tasks/time";
import { isJournalType } from "@/features/journal/util";
import type { JournalEntryType } from "@/types/database";

export const metadata: Metadata = { title: "Tulis Journal" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { user } = await requireAuth();
  const sp = await searchParams;
  const raw = Array.isArray(sp.type) ? sp.type[0] : sp.type;
  const entryType: JournalEntryType = raw && isJournalType(raw) ? raw : "free_journal";

  const timezone = await getUserTimezone(user.id);
  const today = todayInTimeZone(timezone);
  let categories: Awaited<ReturnType<typeof loadCategories>> = [];
  try { categories = await loadCategories(user.id); } catch { /* fine */ }

  return (
    
      <JournalEditor mode="journal" entryType={entryType} categories={categories} today={today} backHref="/journal" autoSave />
    
  );
}