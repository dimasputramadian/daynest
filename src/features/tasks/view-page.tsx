import "server-only";

import type { Metadata } from "next";
import { UserShell } from "@/components/layout/user-shell";
import { requireAuth } from "@/lib/auth/session";
import { TasksClient } from "@/features/tasks/components/TasksClient";
import { getTodayContext, loadCategories, loadTasks } from "@/features/tasks/data";
import type { TaskView } from "@/features/tasks/types";

const TITLES: Record<TaskView, string> = {
  all: "Tasks",
  inbox: "Inbox",
  upcoming: "Mendatang",
  completed: "Selesai",
};

export function tasksViewMetadata(view: TaskView): Metadata {
  return { title: TITLES[view] };
}

export async function TasksViewPage({ view }: { view: TaskView }) {
  const { profile, user } = await requireAuth();

  // Server-side initial data (owner-scoped + RLS). All serializable.
  let loadError: string | null = null;
  let tasks: Awaited<ReturnType<typeof loadTasks>> = [];
  let categories: Awaited<ReturnType<typeof loadCategories>> = [];
  let ctx = { timezone: "Asia/Jakarta", today: "" };

  try {
    const [loadedTasks, loadedCategories, loadedCtx] = await Promise.all([
      loadTasks(user.id),
      loadCategories(user.id),
      getTodayContext(user.id),
    ]);
    tasks = loadedTasks;
    categories = loadedCategories;
    ctx = loadedCtx;
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Task gagal dimuat.";
  }

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      {loadError ? (
        <TasksError message={loadError} />
      ) : (
        <TasksClient view={view} tasks={tasks} categories={categories} timezone={ctx.timezone} today={ctx.today} />
      )}
    </UserShell>
  );
}

function TasksError({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Tasks</p>
      <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink">Task gagal dimuat</h1>
      <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger">
        <p className="font-semibold">Tidak dapat memuat data task.</p>
        <p className="mt-1 text-danger/90">{message}</p>
        <p className="mt-2 text-muted-foreground">Pastikan migration <code className="rounded bg-muted px-1 py-0.5">supabase/migrations/0002_task_management.sql</code> sudah dijalankan di Supabase SQL Editor, lalu muat ulang halaman.</p>
      </div>
    </div>
  );
}
