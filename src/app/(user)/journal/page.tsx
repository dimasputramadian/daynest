import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { JournalPageClient } from "@/features/journal/components/JournalPageClient";
import { loadJournalEntries } from "@/features/journal/data";
import { getUserTimezone } from "@/features/tasks/data";
import { todayInTimeZone } from "@/features/tasks/time";
import { isJournalType } from "@/features/journal/util";
import type { JournalSort } from "@/features/journal/types";
import { PageEnter } from "@/components/motion/page-enter";

export const metadata: Metadata = { title: "Journal" };
export const dynamic = "force-dynamic"; // private; no shared cache

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { user } = await requireAuth();
  const sp = await searchParams;

  const query = single(sp.q) ?? "";
  const rawType = single(sp.type) ?? "all";
  const entryType = rawType === "all" || isJournalType(rawType) ? rawType : "all";
  const fromDate = single(sp.from) ?? "";
  const toDate = single(sp.to) ?? "";
  const sort: JournalSort = single(sp.sort) === "oldest" ? "oldest" : "newest";
  const page = Math.max(1, Number(single(sp.page) ?? "1") || 1);

  const [timezoneResult, entriesResult] = await Promise.allSettled([
    getUserTimezone(user.id),
    loadJournalEntries(user.id, {
      query, entryType, fromDate: fromDate || null, toDate: toDate || null, sort, page, pageSize: 10,
    }),
  ]);

  const timezone = timezoneResult.status === "fulfilled" ? timezoneResult.value : "Asia/Jakarta";
  const today = todayInTimeZone(timezone);

  let result: Awaited<ReturnType<typeof loadJournalEntries>> = { entries: [], total: 0, page, pageSize: 10, pageCount: 1 };
  let loadError: string | null = null;
  if (entriesResult.status === "fulfilled") {
    result = entriesResult.value;
  } else {
    loadError = entriesResult.reason instanceof Error ? entriesResult.reason.message : "Jurnal gagal dimuat.";
  }

  return (
    
      <PageEnter immediate>
      <JournalPageClient
        entries={result.entries} total={result.total} page={result.page} pageCount={result.pageCount}
        query={query} entryType={entryType} fromDate={fromDate} toDate={toDate} sort={sort}
        today={today} loadError={loadError}
      />
      </PageEnter>
    
  );
}

function single(v: string | string[] | undefined): string | undefined { return Array.isArray(v) ? v[0] : v; }
