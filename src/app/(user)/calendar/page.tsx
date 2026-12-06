import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { CalendarClient } from "@/features/calendar/components/CalendarClient";
import { getTodayContext, loadCategories, loadTasks } from "@/features/tasks/data";

export const metadata: Metadata = { title: "Calendar" };

/**
 * /calendar — monthly calendar over existing tasks (FR-11). No separate calendar table.
 * Server Component auth + data fetching.
 */
export default async function Page() {
  const { profile, user } = await requireAuth();

  let loadError: string | null = null;
  let tasks: Awaited<ReturnType<typeof loadTasks>> = [];
  let categories: Awaited<ReturnType<typeof loadCategories>> = [];
  let timezone = "Asia/Jakarta";
  let today = "";

  try {
    const [loadedTasks, loadedCategories, ctx] = await Promise.all([
      loadTasks(user.id),
      loadCategories(user.id),
      getTodayContext(user.id),
    ]);
    tasks = loadedTasks;
    categories = loadedCategories;
    timezone = ctx.timezone;
    today = ctx.today;
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Task gagal dimuat.";
  }

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      {loadError ? (
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Calendar</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink">Kalender gagal dimuat</h1>
          <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger">{loadError}</div>
        </div>
      ) : (
        <CalendarClient tasks={tasks} categories={categories} timezone={timezone} today={today} />
      )}
    </UserShell>
  );
}