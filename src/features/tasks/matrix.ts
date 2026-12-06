import { isOverdue, isTodayTask, compareDateOnly, isDateOnly } from "@/features/tasks/time";
import { PRIORITY_LEVELS, type PriorityLevel, type PriorityValue } from "@/features/tasks/priority";

export type MatrixBucket = PriorityLevel | "unprioritized";

export const MATRIX_BUCKETS: readonly MatrixBucket[] = [...PRIORITY_LEVELS, "unprioritized"];

export type MatrixTask = {
  id: string;
  status: string;
  priority: PriorityValue;
  planned_date: string | null;
  due_date: string | null;
  due_time: string | null;
};

/** Which bucket a task belongs to. Completed tasks keep their priority bucket. */
export function bucketOf(task: Pick<MatrixTask, "priority">): MatrixBucket {
  return task.priority ?? "unprioritized";
}

/** Pure grouping; order inside a bucket preserved by caller. */
export function groupByBucket<T extends MatrixTask>(tasks: readonly T[]): Record<MatrixBucket, T[]> {
  const out: Record<MatrixBucket, T[]> = { P1: [], P2: [], P3: [], P4: [], unprioritized: [] };
  for (const t of tasks) out[bucketOf(t)].push(t);
  return out;
}

// ------------------------- filters -------------------------

export const DATE_FILTERS = ["all", "today", "overdue", "scheduled", "unscheduled"] as const;
export type DateFilter = (typeof DATE_FILTERS)[number] | `date:${string}`;

export function isDateFilter(value: string): value is DateFilter {
  if ((DATE_FILTERS as readonly string[]).includes(value)) return true;
  if (value.startsWith("date:")) return isDateOnly(value.slice(5));
  return false;
}

export function matchesCategoryFilter(task: { category_id: string | null }, filterCategory: string): boolean {
  if (filterCategory === "all") return true;
  if (filterCategory === "none") return task.category_id === null;
  return task.category_id === filterCategory;
}

export function matchesDateFilter(
  task: MatrixTask,
  filter: DateFilter,
  today: string,
  timezone: string,
  now: Date = new Date(),
): boolean {
  if (filter === "all") return true;
  const scheduled = isDateOnly(task.planned_date) || isDateOnly(task.due_date);
  switch (filter) {
    case "today":
      return isTodayTask(task, today);
    case "overdue":
      return isOverdue(task, timezone, now);
    case "scheduled":
      return scheduled;
    case "unscheduled":
      return !scheduled;
    default:
      break;
  }
  if (filter.startsWith("date:")) {
    const day = filter.slice(5);
    return task.planned_date === day || task.due_date === day;
  }
  return true;
}

/** Comparator: planned date asc, then priority, then created_at. */
export function compareMatrixTasks(a: MatrixTask & { created_at?: string }, b: MatrixTask & { created_at?: string }): number {
  const ad = a.planned_date ?? a.due_date ?? null;
  const bd = b.planned_date ?? b.due_date ?? null;
  if (ad && bd) {
    const c = compareDateOnly(ad, bd);
    if (c !== 0) return c;
  } else if (ad) return -1;
  else if (bd) return 1;
  // priority
  const pa = a.priority ? PRIORITY_LEVELS.indexOf(a.priority) : PRIORITY_LEVELS.length;
  const pb = b.priority ? PRIORITY_LEVELS.indexOf(b.priority) : PRIORITY_LEVELS.length;
  if (pa !== pb) return pa - pb;
  return (a.created_at ?? "").localeCompare(b.created_at ?? "");
}
