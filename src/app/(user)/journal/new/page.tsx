import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { JournalEditor } from "@/features/journal/components/JournalEditor";
import { getUserTimezone, loadCategories } from "@/features/tasks/data";
import { todayInTimeZone } from "@/features/tasks/time";
import { isJournalType } from "@/features/journal/util";
import type { JournalEntryType } from "@/types/database";

export const metadata: Metadata = { title: "Tulis Journal" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, user } = await requireAuth();
  const sp = await searchParams;
  const raw = Array.isArray(sp.type) ? sp.type[0] : sp.type;
  const entryType: JournalEntryType = raw && isJournalType(raw) ? raw : "free_journal";

  const timezone = await getUserTimezone(user.id);
  const today = todayInTimeZone(timezone);
  let categories: Awaited<ReturnType<typeof loadCategories>> = [];
  try { categories = await loadCategories(user.id); } catch { /* fine */ }

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <JournalEditor mode="journal" entryType={entryType} categories={categories} today={today} backHref="/journal" autoSave />
    </UserShell>
  );
}