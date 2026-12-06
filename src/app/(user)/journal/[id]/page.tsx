import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/session";
import { JournalEditor } from "@/features/journal/components/JournalEditor";
import { loadJournalEntry } from "@/features/journal/data";
import { getUserTimezone, loadCategories } from "@/features/tasks/data";
import { todayInTimeZone } from "@/features/tasks/time";

export const metadata: Metadata = { title: "Jurnal" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireAuth();
  const { id } = await params;

  const timezone = await getUserTimezone(user.id);
  const today = todayInTimeZone(timezone);

  let entry = null;
  let loadError: string | null = null;
  try { entry = await loadJournalEntry(user.id, id); } catch (e) { loadError = e instanceof Error ? e.message : "Jurnal gagal dimuat."; }

  if (loadError) {
    return <div role="alert" className="mx-auto max-w-3xl rounded-xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger">{loadError}</div>;
  }
  if (!entry) notFound(); // owner-only; no info leak

  let categories: Awaited<ReturnType<typeof loadCategories>> = [];
  try { categories = await loadCategories(user.id); } catch { /* fine */ }

  return (
    
      <JournalEditor mode={entry.entry_type === "brain_dump" ? "brain_dump" : "journal"} initial={entry} entryType={entry.entry_type} categories={categories} today={today} backHref={entry.entry_type === "brain_dump" ? "/journal/brain-dump" : "/journal"} autoSave={entry.entry_type !== "brain_dump"} />
    
  );
}