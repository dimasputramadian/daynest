import type { Task } from "@/features/tasks/types";

export const DAILY_PLAN_MAX_ITEMS = 3;

/** A single Daily Top Three slot. */
export type DailyPlanItem = {
  id: string;
  daily_plan_id: string;
  task_id: string;
  position: number; // 1..3
  task: Task | null; // joined task (null if unavailable)
};

/** A user's daily plan for one local date. */
export type DailyPlan = {
  id: string | null; // null when no plan exists yet for the date
  plan_date: string; // YYYY-MM-DD local
  items: DailyPlanItem[]; // sorted by position, 0..3 entries
};

/** Pure: can another task be added? (max 3, no duplicate) */
export function canAddToPlan(items: ReadonlyArray<{ task_id: string }>, taskId: string): boolean {
  if (items.length >= DAILY_PLAN_MAX_ITEMS) return false;
  return !items.some((i) => i.task_id === taskId);
}

/** Pure reorder; returns new ordered task ids or null if invalid. */
export function reorderTaskIds(orderedTaskIds: readonly string[], fromIndex: number, toIndex: number): string[] | null {
  const n = orderedTaskIds.length;
  if (fromIndex < 0 || fromIndex >= n) return null;
  if (toIndex < 0 || toIndex >= n) return null;
  if (fromIndex === toIndex) return [...orderedTaskIds];
  const next = [...orderedTaskIds];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) return null;
  next.splice(toIndex, 0, moved);
  return next;
}

/** Move a task id to a specific 1-based slot. */
export function moveTaskToPosition(orderedTaskIds: readonly string[], taskId: string, position: number): string[] | null {
  const from = orderedTaskIds.indexOf(taskId);
  if (from === -1) return null;
  return reorderTaskIds(orderedTaskIds, from, position - 1);
}
