import type { Metadata } from "next";
import { UserShell } from "@/components/layout/user-shell";
import { requireAuth } from "@/lib/auth/session";
import { EisenhowerMatrix } from "@/features/tasks/components/EisenhowerMatrix";
import { getTodayContext, loadCategories, loadTasks } from "@/features/tasks/data";

export const metadata: Metadata = { title: "Eisenhower Matrix" };

/**
 * /tasks/matrix — Eisenhower Matrix (FR-08). Server Component auth + data fetching.
 */
export default async function MatrixPage() {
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
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Eisenhower Matrix</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">Task gagal dimuat</h1>
          <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger">
            <p className="font-semibold">Tidak dapat memuat data task.</p>
            <p className="mt-1">{loadError}</p>
            <p className="mt-2 text-muted-foreground">
              Pastikan migration <code className="rounded bg-muted px-1 py-0.5">0002</code> &amp; <code className="rounded bg-muted px-1 py-0.5">0003</code> sudah dijalankan, lalu muat ulang.
            </p>
          </div>
        </div>
      ) : (
        <EisenhowerMatrix initialTasks={tasks} categories={categories} timezone={timezone} today={today} />
      )}
    </UserShell>
  );
}
