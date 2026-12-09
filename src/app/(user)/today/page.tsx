import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { TodayTasks } from "@/features/tasks/components/TodayTasks";
import { DailyTopThree } from "@/features/planning/components/DailyTopThree";
import { loadDailyPlan } from "@/features/planning/data";
import type { DailyPlan } from "@/features/planning/types";
import { getTodayContext, loadTasks } from "@/features/tasks/data";
import { isOverdue, isTodayTask, isInboxTask, todayInTimeZone, compareDateOnly } from "@/features/tasks/time";
import type { Task } from "@/features/tasks/types";
import { PageEnter, StaggerGroup, StaggerItem } from "@/components/motion/page-enter";
import { FeatureIntro } from "@/components/layout/feature-intro";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const { profile, user } = await requireAuth();
  const name = profile.display_name?.trim() || user.email?.split("@")[0] || "di sana";

  // Parallelize independent reads (owner-scoped). Context is resolved once (no duplicate timezone query).
  const [ctxResult, tasksResult] = await Promise.allSettled([
    getTodayContext(user.id),
    loadTasks(user.id),
  ]);

  const ctx = ctxResult.status === "fulfilled" ? ctxResult.value : { timezone: "Asia/Jakarta", today: todayInTimeZone("Asia/Jakarta") };
  const { timezone, today } = ctx;

  let tasks: Task[] = [];
  let loadError: string | null = ctxResult.status === "rejected"
    ? (ctxResult.reason instanceof Error ? ctxResult.reason.message : "Konteks hari ini gagal dimuat.")
    : null;
  if (tasksResult.status === "fulfilled") {
    tasks = tasksResult.value;
  } else {
    loadError = tasksResult.reason instanceof Error ? tasksResult.reason.message : "Task gagal dimuat.";
  }

  // Daily Top Three (Phase 3). Isolated so task UI still renders on plan failure.
  const [planResult] = await Promise.allSettled([loadDailyPlan(user.id, today)]);
  let dailyPlan: DailyPlan = { id: null, plan_date: today, items: [] };
  let planError: string | null = null;
  if (planResult.status === "fulfilled") {
    dailyPlan = planResult.value;
  } else {
    planError = planResult.reason instanceof Error ? planResult.reason.message : "Rencana harian gagal dimuat.";
  }

  const todayTasks = tasks.filter((t) => isTodayTask(t, today));
  const overdue = tasks.filter((t) => t.status !== "completed" && isOverdue(t, timezone));
  const completedToday = tasks.filter((t) => isCompletedOn(t, today, timezone));
  const inboxCount = tasks.filter((t) => isInboxTask(t)).length;

  return (
    
      <PageEnter className="mx-auto max-w-4xl" immediate>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Today</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">{getGreeting(timezone)}, {name}.</h1>
        <p className="mt-3 text-base text-muted-foreground">{formatLongDate(today)} · <span className="text-xs">{timezone}</span></p>
        <FeatureIntro className="mt-2 max-w-2xl">
          Ruang tenang untuk melihat yang penting hari ini. Pilih satu fokus kecil, lanjutkan yang tertunda, dan beristirahatlah tanpa tekanan.
        </FeatureIntro>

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

        <StaggerGroup className="mt-8 grid gap-6" delay={0.02}>
          {!planError ? <StaggerItem><DailyTopThree plan={dailyPlan} allTasks={tasks} timezone={timezone} today={today} /></StaggerItem> : null}
          <StaggerItem><TodayTasks today={today} todayTasks={todayTasks} overdue={overdue} completedToday={completedToday} inboxCount={inboxCount} /></StaggerItem>
        </StaggerGroup>
      </PageEnter>
    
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
