import type { Metadata } from "next";
import { UserShell } from "@/components/layout/user-shell";
import { requireAuth } from "@/lib/auth/session";
import { TodayTasks } from "@/features/tasks/components/TodayTasks";
import { DailyTopThree } from "@/features/planning/components/DailyTopThree";
import { loadDailyPlan } from "@/features/planning/data";
import type { DailyPlan } from "@/features/planning/types";
import { getTodayContext, loadTasks } from "@/features/tasks/data";
import { isOverdue, isTodayTask, isInboxTask, todayInTimeZone, compareDateOnly } from "@/features/tasks/time";
import type { Task } from "@/features/tasks/types";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const { profile, user } = await requireAuth();
  const name = profile.display_name?.trim() || user.email?.split("@")[0] || "di sana";

  const ctx = await getTodayContext(user.id);
  const { timezone, today } = ctx;

  let tasks: Task[] = [];
  let loadError: string | null = null;
  try {
    tasks = await loadTasks(user.id);
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Task gagal dimuat.";
  }

  // Daily Top Three (Phase 3). Separate failure: still render tasks if plan table unavailable.
  let dailyPlan: DailyPlan = { id: null, plan_date: today, items: [] };
  let planError: string | null = null;
  try {
    dailyPlan = await loadDailyPlan(user.id, today);
  } catch (error) {
    planError = error instanceof Error ? error.message : "Rencana harian gagal dimuat.";
  }

  const todayTasks = tasks.filter((t) => isTodayTask(t, today));
  const overdue = tasks.filter((t) => t.status !== "completed" && isOverdue(t, timezone));
  const completedToday = tasks.filter((t) => isCompletedOn(t, today, timezone));
  const inboxCount = tasks.filter((t) => isInboxTask(t)).length;

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Today</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">{getGreeting(timezone)}, {name}.</h1>
        <p className="mt-3 text-base text-muted-foreground">{formatLongDate(today)} · <span className="text-xs">{timezone}</span></p>

        {loadError ? (
          <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger">
            <p className="font-semibold">Task hari ini gagal dimuat.</p>
            <p className="mt-1">{loadError}</p>
            <p className="mt-2 text-muted-foreground">Pastikan migration <code className="rounded bg-muted px-1 py-0.5">0002_task_management.sql</code> sudah dijalankan, lalu muat ulang.</p>
          </div>
        ) : null}

        {planError ? (
          <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger">
            <p className="font-semibold">Daily Top Three gagal dimuat.</p>
            <p className="mt-1">{planError}</p>
            <p className="mt-2 text-muted-foreground">Pastikan migration <code className="rounded bg-muted px-1 py-0.5">0003_priority_daily_planning.sql</code> sudah dijalankan, lalu muat ulang.</p>
          </div>
        ) : null}

        <div className="mt-8 grid gap-6">
          {!planError ? <DailyTopThree plan={dailyPlan} allTasks={tasks} timezone={timezone} today={today} /> : null}
          <TodayTasks todayTasks={todayTasks} overdue={overdue} completedToday={completedToday} inboxCount={inboxCount} />
        </div>
      </div>
    </UserShell>
  );
}

function isCompletedOn(task: Task, todayISO: string, timezone: string): boolean {
  if (task.status !== "completed" || !task.completed_at) return false;
  // completed today in the user's timezone
  const completedDay = todayInTimeZone(timezone, new Date(task.completed_at));
  return compareDateOnly(completedDay, todayISO) === 0;
}

function getGreeting(timezone: string) {
  const now = new Date();
  const hourStr = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", hour12: false }).format(now);
  let hour = Number(hourStr);
  if (hour === 24) hour = 0;
  if (Number.isNaN(hour)) hour = now.getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function formatLongDate(dateOnlyISO: string) {
  const d = new Date(`${dateOnlyISO}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
}
