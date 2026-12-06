// Pure statistics. No DB, no Date.now inside (callers pass tz + range). Never fabricates data.
// NOT a productivity score; no comparison/ranking; nothing about mental health.
import { localDateOf, type PeriodRange } from "@/features/review/review-period";

export type TaskStatus = "pending" | "in_progress" | "completed";
export type Priority = "P1" | "P2" | "P3" | "P4" | null;

export interface TaskRow {
  id: string;
  status: string;
  priority: string | null;
  category_id: string | null;
  created_at: string;
  completed_at: string | null;
}
export interface CategoryRow {
  id: string;
  name: string;
}
export interface FocusRow {
  session_type: string;
  status: string;
  actual_duration_seconds: number | null;
  started_at: string;
  ended_at: string | null;
}
export interface JournalRow {
  entry_date: string; // local `YYYY-MM-DD`
  entry_type: string;
}
export interface PlanRow {
  id: string;
  plan_date: string; // local `YYYY-MM-DD`
}
export interface PlanItemRow {
  daily_plan_id: string;
  task_id: string;
}

// ---- output shapes ----

export interface DayCount {
  date: string;
  count: number;
}
export interface FocusDay {
  date: string;
  minutes: number;
  seconds: number;
  sessions: number;
}
export interface TaskDay {
  date: string;
  created: number;
  completed: number;
}
export interface CategoryCount {
  category: string;
  count: number;
}
export interface PriorityCount {
  priority: string; // P1..P4 | "Tanpa prioritas"
  count: number;
}

export interface TopThreeSummary {
  daysWithTopThree: number;
  slotsFilled: number;
  /** max possible = daysWithTopThree * 3 */
  maxSlots: number;
  /** linked task completed within period */
  completed: number;
  /** no score; raw counts only */
}

export interface ReviewStats {
  period: PeriodRange;
  // tasks
  tasksCompleted: number;
  tasksCreated: number;
  unfinished: number;
  /** tasks created in period OR completed in period */
  considered: number;
  completionRate: number; // 0..1; 0 when considered==0
  completedByCategory: CategoryCount[];
  priorityDistribution: PriorityCount[];
  tasksPerDay: TaskDay[];
  // focus
  totalFocusSeconds: number;
  totalFocusMinutes: number;
  focusSessionCount: number;
  averageFocusSeconds: number;
  focusPerDay: FocusDay[];
  // journaling
  journalCount: number;
  journalByType: CategoryCount[];
  journalPerDay: DayCount[];
  // daily top three
  topThree: TopThreeSummary;
  // distinguish empty vs zero
  hasAnyData: boolean;
}

const PRIORITY_ORDER = ["P1", "P2", "P3", "P4", "Tanpa prioritas"];
const UNCATEGORIZED = "Tanpa kategori";

const COUNTED_FOCUS_STATUSES = new Set(["completed", "stopped"]);
const BREAK_TYPES = new Set(["short_break", "long_break"]);

function inPeriod(localDate: string, range: PeriodRange): boolean {
  return localDate >= range.start && localDate <= range.end;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function computeReviewStats(input: {
  range: PeriodRange;
  tz: string;
  tasks: TaskRow[]; // bounded superset; precise filter applied here
  tasksById: Record<string, TaskRow>; // includes tasks referenced by Top Three
  categories: CategoryRow[];
  focus: FocusRow[]; // bounded superset
  journal: JournalRow[]; // bounded to period
  plans: PlanRow[]; // plan_date in period
  planItems: PlanItemRow[]; // items for plans in period
}): ReviewStats {
  const { range, tz } = input;
  const daySet = new Set(range.days);

  const categoryName = new Map<string, string>();
  for (const c of input.categories) categoryName.set(c.id, c.name.trim() || UNCATEGORIZED);

  // ---- tasks ----
  // tasks created in period (local-date of created_at in tz)
  const createdInPeriod = input.tasks.filter((t) => {
    const ld = localDateOf(t.created_at, tz);
    return inPeriod(ld, range);
  });
  // tasks completed in period (real completed_at, NOT updated_at; only when status=completed + completed_at present)
  const completedInPeriod = input.tasks.filter((t) => {
    if (t.status !== "completed" || !t.completed_at) return false;
    const ld = localDateOf(t.completed_at, tz);
    return inPeriod(ld, range);
  });

  const consideredMap = new Map<string, TaskRow>();
  for (const t of createdInPeriod) consideredMap.set(t.id, t);
  for (const t of completedInPeriod) consideredMap.set(t.id, t);
  const considered = [...consideredMap.values()];

  const tasksCompleted = completedInPeriod.length;
  const tasksCreated = createdInPeriod.length;
  // unfinished: considered tasks not completed (created in period, still pending/in_progress)
  const unfinished = considered.filter((t) => t.status !== "completed").length;
  const completionRate = considered.length > 0 ? tasksCompleted / considered.length : 0;

  // completed by category (PRD FR-21)
  const catCounts = new Map<string, number>();
  for (const t of completedInPeriod) {
    const name = t.category_id ? categoryName.get(t.category_id) ?? UNCATEGORIZED : UNCATEGORIZED;
    catCounts.set(name, (catCounts.get(name) ?? 0) + 1);
  }
  const completedByCategory = [...catCounts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category, "id"));

  // priority distribution over considered tasks
  const priCounts = new Map<string, number>();
  for (const t of considered) {
    const key = t.priority && PRIORITY_ORDER.includes(t.priority) ? t.priority : "Tanpa prioritas";
    priCounts.set(key, (priCounts.get(key) ?? 0) + 1);
  }
  const priorityDistribution = PRIORITY_ORDER.filter((p) => priCounts.has(p)).map((p) => ({ priority: p, count: priCounts.get(p)! }));

  // tasks per day
  const tasksPerDay: TaskDay[] = range.days.map((date) => ({ date, created: 0, completed: 0 }));
  const taskDayIndex = new Map(tasksPerDay.map((d, i) => [d.date, i]));
  for (const t of createdInPeriod) {
    const i = taskDayIndex.get(localDateOf(t.created_at, tz));
    if (i !== undefined) tasksPerDay[i].created += 1;
  }
  for (const t of completedInPeriod) {
    const i = taskDayIndex.get(localDateOf(t.completed_at!, tz));
    if (i !== undefined) tasksPerDay[i].completed += 1;
  }

  // ---- focus ----
  // count real focus time only: session_type='focus', status completed|stopped, actual_duration_seconds>0.
  // exclude breaks; exclude cancelled/skipped/active/paused. Period bucket = local date of ended_at (fallback started_at).
  const countedFocus = input.focus.filter((f) => {
    if (BREAK_TYPES.has(f.session_type) || f.session_type !== "focus") return false;
    if (!COUNTED_FOCUS_STATUSES.has(f.status)) return false;
    const secs = f.actual_duration_seconds ?? 0;
    if (!(secs > 0)) return false;
    const anchor = f.ended_at ?? f.started_at;
    if (!anchor) return false;
    const ld = localDateOf(anchor, tz);
    return inPeriod(ld, range) && daySet.has(ld);
  });

  const totalFocusSeconds = countedFocus.reduce((sum, f) => sum + Math.max(0, Math.round(f.actual_duration_seconds ?? 0)), 0);
  const focusSessionCount = countedFocus.length;
  const averageFocusSeconds = focusSessionCount > 0 ? Math.round(totalFocusSeconds / focusSessionCount) : 0;

  const focusPerDay: FocusDay[] = range.days.map((date) => ({ date, minutes: 0, seconds: 0, sessions: 0 }));
  const focusDayIndex = new Map(focusPerDay.map((d, i) => [d.date, i]));
  for (const f of countedFocus) {
    const anchor = f.ended_at ?? f.started_at;
    const i = focusDayIndex.get(localDateOf(anchor, tz));
    if (i === undefined) continue;
    const secs = Math.max(0, Math.round(f.actual_duration_seconds ?? 0));
    focusPerDay[i].seconds += secs;
    focusPerDay[i].sessions += 1;
  }
  for (const d of focusPerDay) d.minutes = round1(d.seconds / 60);

  // ---- journaling ----
  const journal = input.journal.filter((j) => inPeriod(j.entry_date, range) && daySet.has(j.entry_date));
  const journalCount = journal.length;
  const jType = new Map<string, number>();
  for (const j of journal) jType.set(j.entry_type, (jType.get(j.entry_type) ?? 0) + 1);
  const journalByType = [...jType.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count);
  const journalPerDay: DayCount[] = range.days.map((date) => ({ date, count: 0 }));
  const jDayIndex = new Map(journalPerDay.map((d, i) => [d.date, i]));
  for (const j of journal) {
    const i = jDayIndex.get(j.entry_date);
    if (i !== undefined) journalPerDay[i].count += 1;
  }

  // ---- daily top three ----
  const planDates = new Set<string>();
  const planIds = new Set<string>();
  for (const p of input.plans) {
    if (inPeriod(p.plan_date, range) && daySet.has(p.plan_date)) {
      planDates.add(p.plan_date);
      planIds.add(p.id);
    }
  }
  const items = input.planItems.filter((it) => planIds.has(it.daily_plan_id));
  // group items per plan to count filled slots (no duplicate task per plan in schema; clamp to 3)
  const itemsPerPlan = new Map<string, number>();
  for (const it of items) itemsPerPlan.set(it.daily_plan_id, (itemsPerPlan.get(it.daily_plan_id) ?? 0) + 1);

  let slotsFilled = 0;
  let daysWithTopThree = 0;
  for (const count of itemsPerPlan.values()) {
    const filled = Math.min(3, count);
    slotsFilled += filled;
    if (filled > 0) daysWithTopThree += 1;
  }

  // achieved: linked task completed within period (real completed_at), not a score
  let completedTopThree = 0;
  for (const it of items) {
    const task = input.tasksById[it.task_id];
    if (!task || task.status !== "completed" || !task.completed_at) continue;
    if (inPeriod(localDateOf(task.completed_at, tz), range)) completedTopThree += 1;
  }
  void completedTopThree; // available; UI shows raw slot counts

  const topThree: TopThreeSummary = {
    daysWithTopThree,
    slotsFilled,
    maxSlots: daysWithTopThree * 3,
    completed: completedTopThree,
  };

  const hasAnyData =
    tasksCompleted > 0 || tasksCreated > 0 || unfinished > 0 || totalFocusSeconds > 0 || focusSessionCount > 0 || journalCount > 0 || slotsFilled > 0;

  return {
    period: range,
    tasksCompleted,
    tasksCreated,
    unfinished,
    considered: considered.length,
    completionRate,
    completedByCategory,
    priorityDistribution,
    tasksPerDay,
    totalFocusSeconds,
    totalFocusMinutes: round1(totalFocusSeconds / 60),
    focusSessionCount,
    averageFocusSeconds,
    focusPerDay,
    journalCount,
    journalByType,
    journalPerDay,
    topThree,
    hasAnyData,
  };
}
