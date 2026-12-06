import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Category, Subtask, Task, TaskCategoryRef } from "@/features/tasks/types";
import type { CategoryColor, TaskPriority, TaskStatus } from "@/types/database";
import { isValidTimeZone, todayInTimeZone } from "@/features/tasks/time";

const DEFAULT_TIMEZONE = "Asia/Jakarta";

export const TASK_LIMIT = 1000;

const TASK_STATUSES: readonly TaskStatus[] = ["pending", "in_progress", "completed"];
const TASK_PRIORITIES: readonly TaskPriority[] = ["P1", "P2", "P3", "P4"];
const CATEGORY_COLORS: readonly CategoryColor[] = [
  "forest-green",
  "olive-leaf",
  "warm-paper",
  "soft-moss",
  "terracotta",
  "morning-sun",
];

function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}
function isTaskPriority(value: string): value is TaskPriority {
  return (TASK_PRIORITIES as readonly string[]).includes(value);
}
function isCategoryColor(value: string): value is CategoryColor {
  return (CATEGORY_COLORS as readonly string[]).includes(value);
}
function toStatus(value: string): TaskStatus {
  return isTaskStatus(value) ? value : "pending";
}
function toPriority(value: string | null): TaskPriority | null {
  return value !== null && isTaskPriority(value) ? value : null;
}
function toColor(value: string): CategoryColor {
  return isCategoryColor(value) ? value : "olive-leaf";
}

/** Thrown when a read fails (e.g. DB error, missing migration). Surfaced as an error state, never silently empty. */
export class TasksLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TasksLoadError";
  }
}

/** User timezone from preferences; falls back to Asia/Jakarta. */
export async function getUserTimezone(userId: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("user_preferences").select("timezone").eq("user_id", userId).maybeSingle();
  const tz = data?.timezone;
  if (tz && isValidTimeZone(tz)) return tz;
  return DEFAULT_TIMEZONE;
}

export async function loadCategories(userId: string): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, user_id, name, color, icon, created_at, updated_at")
    .eq("user_id", userId)
    .order("name", { ascending: true });

  if (error) throw new TasksLoadError(`Kategori gagal dimuat: ${error.message}`);
  const rows = data ?? [];
  return rows.map((c) => ({
    id: c.id,
    user_id: c.user_id,
    name: c.name,
    color: toColor(c.color),
    icon: c.icon,
    created_at: c.created_at,
    updated_at: c.updated_at,
  }));
}

/**
 * Load all tasks for a user (bounded), joined with category + subtasks.
 * Ownership is enforced by RLS; we additionally filter by user_id.
 * Throws TasksLoadError on read failure.
 */
export async function loadTasks(userId: string): Promise<Task[]> {
  const supabase = await createClient();

  const tasksRes = await supabase
    .from("tasks")
    .select("id, user_id, category_id, title, description, status, priority, planned_date, due_date, due_time, estimated_duration_minutes, completed_at, created_at, updated_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(TASK_LIMIT);

  if (tasksRes.error) throw new TasksLoadError(`Task gagal dimuat: ${tasksRes.error.message}`);
  const rawTasks = tasksRes.data ?? [];
  if (rawTasks.length === 0) return [];

  const taskIds = rawTasks.map((t) => t.id);
  const [categories, subtasksRes] = await Promise.all([
    loadCategories(userId),
    supabase
      .from("subtasks")
      .select("id, task_id, title, is_completed, sort_order, created_at, updated_at")
      .in("task_id", taskIds)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  if (subtasksRes.error) throw new TasksLoadError(`Subtask gagal dimuat: ${subtasksRes.error.message}`);
  const rawSubtasks = subtasksRes.data ?? [];

  const categoryById = new Map<string, TaskCategoryRef>(
    categories.map((c) => [c.id, { id: c.id, name: c.name, color: c.color, icon: c.icon }]),
  );
  const subtasksByTask = new Map<string, Subtask[]>();
  for (const s of rawSubtasks) {
    const list = subtasksByTask.get(s.task_id) ?? [];
    list.push({
      id: s.id,
      task_id: s.task_id,
      title: s.title,
      is_completed: s.is_completed,
      sort_order: s.sort_order,
      created_at: s.created_at,
      updated_at: s.updated_at,
    });
    subtasksByTask.set(s.task_id, list);
  }

  return rawTasks.map((t) => ({
    id: t.id,
    user_id: t.user_id,
    category_id: t.category_id,
    title: t.title,
    description: t.description,
    status: toStatus(t.status),
    priority: toPriority(t.priority),
    planned_date: t.planned_date,
    due_date: t.due_date,
    due_time: t.due_time,
    estimated_duration_minutes: t.estimated_duration_minutes,
    completed_at: t.completed_at,
    created_at: t.created_at,
    updated_at: t.updated_at,
    category: t.category_id ? categoryById.get(t.category_id) ?? null : null,
    subtasks: subtasksByTask.get(t.id) ?? [],
  }));
}

/** Load a single task owned by user, with subtasks. Returns null if not found / not owned. Throws TasksLoadError on read error. */
export async function loadTask(userId: string, taskId: string): Promise<Task | null> {
  const tasks = await loadTasks(userId);
  return tasks.find((t) => t.id === taskId) ?? null;
}

/** `today` (YYYY-MM-DD) in the user's timezone + the timezone itself. */
export async function getTodayContext(userId: string): Promise<{ timezone: string; today: string }> {
  const timezone = await getUserTimezone(userId);
  return { timezone, today: todayInTimeZone(timezone) };
}
