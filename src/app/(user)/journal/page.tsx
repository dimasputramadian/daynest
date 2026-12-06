import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { JournalPageClient } from "@/features/journal/components/JournalPageClient";
import { loadJournalEntries } from "@/features/journal/data";
import { getUserTimezone } from "@/features/tasks/data";
import { todayInTimeZone } from "@/features/tasks/time";
import { isJournalType } from "@/features/journal/util";
import type { JournalSort } from "@/features/journal/types";

export const metadata: Metadata = { title: "Journal" };
export const dynamic = "force-dynamic"; // private; no shared cache

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, user } = await requireAuth();
  const sp = await searchParams;

  const query = single(sp.q) ?? "";
  const rawType = single(sp.type) ?? "all";
  const entryType = rawType === "all" || isJournalType(rawType) ? rawType : "all";
  const fromDate = single(sp.from) ?? "";
  const toDate = single(sp.to) ?? "";
  const sort: JournalSort = single(sp.sort) === "oldest" ? "oldest" : "newest";
  const page = Math.max(1, Number(single(sp.page) ?? "1") || 1);

  const timezone = await getUserTimezone(user.id);
  const today = todayInTimeZone(timezone);

  let result: Awaited<ReturnType<typeof loadJournalEntries>> = { entries: [], total: 0, page, pageSize: 10, pageCount: 1 };
  let loadError: string | null = null;
  try {
    result = await loadJournalEntries(user.id, {
      query, entryType, fromDate: fromDate || null, toDate: toDate || null, sort, page, pageSize: 10,
    });
  } catch (e) { loadError = e instanceof Error ? e.message : "Jurnal gagal dimuat."; }

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <JournalPageClient
        entries={result.entries} total={result.total} page={result.page} pageCount={result.pageCount}
        query={query} entryType={entryType} fromDate={fromDate} toDate={toDate} sort={sort}
        today={today} loadError={loadError}
      />
    </UserShell>
  );
}

function single(v: string | string[] | undefined): string | undefined { return Array.isArray(v) ? v[0] : v; }