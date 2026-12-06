import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { JournalEditor } from "@/features/journal/components/JournalEditor";
import { BrainDumpHistory } from "@/features/journal/components/BrainDumpHistory";
import { loadJournalEntries } from "@/features/journal/data";
import { getUserTimezone, loadCategories } from "@/features/tasks/data";
import { todayInTimeZone } from "@/features/tasks/time";

export const metadata: Metadata = { title: "Brain Dump" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const { profile, user } = await requireAuth();
  const timezone = await getUserTimezone(user.id);
  const today = todayInTimeZone(timezone);

  let history: Awaited<ReturnType<typeof loadJournalEntries>>["entries"] = [];
  try { history = (await loadJournalEntries(user.id, { entryType: "brain_dump", sort: "newest", page: 1, pageSize: 8 })).entries; } catch { /* migration may not be applied */ }
  let categories: Awaited<ReturnType<typeof loadCategories>> = [];
  try { categories = await loadCategories(user.id); } catch { /* fine */ }

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Brain Dump</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">Kosongkan pikiranmu</h1>
        <div className="mt-5">
          <JournalEditor mode="brain_dump" entryType="brain_dump" categories={categories} today={today} backHref="/journal" autoSave={false} />
        </div>
        <section className="mt-8">
          <h2 className="font-serif text-xl tracking-tight text-ink">Riwayat Brain Dump</h2>
          <BrainDumpHistory entries={history} />
        </section>
      </div>
    </UserShell>
  );
}