import type { Metadata } from "next";
import { getCurrentUser, getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { FocusShell } from "@/features/focus/components/FocusShell";
import { DEFAULT_POMODORO, type PomodoroSettings } from "@/features/focus/types";
/* timezone not needed: Focus uses local device timestamps */
import type { Task } from "@/features/tasks/types";
import type { TaskPriority, TaskStatus, CategoryColor, ReducedMotionPreference } from "@/types/database";

export const metadata: Metadata = { title: "Focus" };

function toBool(v: unknown, fallback: boolean): boolean { return typeof v === "boolean" ? v : fallback; }
function toNum(v: unknown, fallback: number, min: number, max: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
}

const TASK_STATUSES: readonly TaskStatus[] = ["pending", "in_progress", "completed"];
const TASK_PRIORITIES: readonly TaskPriority[] = ["P1", "P2", "P3", "P4"];
const CATEGORY_COLORS: readonly CategoryColor[] = ["forest-green", "olive-leaf", "warm-paper", "soft-moss", "terracotta", "morning-sun"];
function isTaskStatus(v: string): v is TaskStatus { return (TASK_STATUSES as readonly string[]).includes(v); }
function isTaskPriority(v: string | null): v is TaskPriority { return v !== null && (TASK_PRIORITIES as readonly string[]).includes(v); }
function isCategoryColor(v: string): v is CategoryColor { return (CATEGORY_COLORS as readonly string[]).includes(v); }

/**
 * /focus — Focus Mode. Public timer; authenticated untuk task selection + history + saving.
 * Server Component auth + data; timer state local + timestamp-based. Guest tidak menyimpan history.
 */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const taskParam = Array.isArray(sp.task) ? sp.task[0] : sp.task;

  const user = await getCurrentUser();
  const profile = await getCurrentProfile();
  const isAuthenticated = Boolean(user && profile);

  let sound = { enabled: true, volume: 0.6 };
  let reducedMotion: ReducedMotionPreference = "system";
  let pomodoro: PomodoroSettings = { ...DEFAULT_POMODORO };

  let tasks: Task[] = [];

  if (user && isAuthenticated) {
    try {
      const supabase = await createClient();
      // Parallelize the two independent reads (prefs + owned tasks); categories need task ids first.
      const [prefsRes, taskRowsRes] = await Promise.all([
        supabase
          .from("user_preferences")
          .select("timer_sound_enabled, timer_sound_volume, reduced_motion, timezone, default_focus_minutes, default_short_break_minutes, default_long_break_minutes")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("tasks")
          .select("id, user_id, category_id, title, description, status, priority, planned_date, due_date, due_time, estimated_duration_minutes, completed_at, created_at, updated_at")
          .eq("user_id", user.id)
          .neq("status", "completed")
          .order("updated_at", { ascending: false })
          .limit(200),
      ]);

      const prefs = prefsRes.data;
      sound = { enabled: toBool(prefs?.timer_sound_enabled, true), volume: toNum(prefs?.timer_sound_volume, 0.6, 0, 1) };
      reducedMotion = prefs?.reduced_motion ?? "system";
      pomodoro = {
        focusSeconds: toNum(prefs?.default_focus_minutes, 25, 1, 120) * 60,
        shortBreakSeconds: toNum(prefs?.default_short_break_minutes, 5, 1, 60) * 60,
        longBreakSeconds: toNum(prefs?.default_long_break_minutes, 15, 1, 60) * 60,
        sessionsBeforeLongBreak: DEFAULT_POMODORO.sessionsBeforeLongBreak,
      };

      const taskRows = taskRowsRes.data ?? [];
      const catIds = [...new Set(taskRows.map((t) => t.category_id).filter((x): x is string => Boolean(x)))];
      let categoryById = new Map<string, { id: string; name: string; color: CategoryColor; icon: string | null }>();
      if (catIds.length > 0) {
        const { data: cats } = await supabase.from("categories").select("id, name, color, icon").in("id", catIds);
        categoryById = new Map((cats ?? []).map((c) => [c.id, { id: c.id, name: c.name, color: isCategoryColor(c.color) ? c.color : "olive-leaf", icon: c.icon }]));
      }

      tasks = taskRows.map((t) => ({
        id: t.id, user_id: t.user_id, category_id: t.category_id, title: t.title, description: t.description,
        status: isTaskStatus(t.status) ? t.status : "pending",
        priority: isTaskPriority(t.priority) ? t.priority : null,
        planned_date: t.planned_date, due_date: t.due_date, due_time: t.due_time,
        estimated_duration_minutes: t.estimated_duration_minutes, completed_at: t.completed_at, created_at: t.created_at, updated_at: t.updated_at,
        category: t.category_id ? categoryById.get(t.category_id) ?? null : null, subtasks: [],
      }));
    } catch { /* focus still works without tasks/prefs */ }
  }

  // keep initialTask only if it matches an owned task
  const initialTaskId = taskParam && tasks.some((t) => t.id === taskParam) ? taskParam : null;

  return (
    <FocusShell
      userId={user?.id ?? null}
      isAuthenticated={isAuthenticated}
      sound={sound}
      pomodoro={pomodoro}
      tasks={tasks}
      initialTaskId={initialTaskId}
      reducedMotion={reducedMotion}
    />
  );
}