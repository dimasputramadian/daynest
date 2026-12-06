import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getUserTimezone } from "@/features/tasks/data";
import type { CategoryRow, FocusRow, JournalRow, PlanItemRow, PlanRow, TaskRow } from "@/features/review/compute";
import type { PeriodRange } from "@/features/review/review-period";

export interface Section<T> {
  ok: boolean;
  data: T;
  error?: string;
}

export interface TopThreeRaw {
  plans: PlanRow[];
  items: PlanItemRow[];
  /** tasks referenced by Top Three items (for completion status); NOT merged into `tasks` */
  tasksById: Record<string, TaskRow>;
}

export interface ReviewRaw {
  tz: string;
  tasks: Section<TaskRow[]>;
  focus: Section<FocusRow[]>;
  journal: Section<JournalRow[]>;
  categories: Section<CategoryRow[]>;
  topThree: Section<TopThreeRaw>;
}

const TASK_COLS = "id, status, priority, category_id, created_at, completed_at";
const FOCUS_COLS = "session_type, status, actual_duration_seconds, started_at, ended_at";
const JOURNAL_COLS = "entry_date, entry_type";

export class ReviewLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReviewLoadError";
  }
}

function ok<T>(data: T): Section<T> {
  return { ok: true, data };
}
function fail<T>(data: T, error: unknown): Section<T> {
  const msg = error instanceof Error ? error.message : String(error ?? "unknown");
  return { ok: false, data, error: msg };
}

/** owner-scoped (explicit filter) + RLS; bounded to period (±1d buffer + precise JS filter later); no N+1. */
export async function loadReviewRaw(userId: string, range: PeriodRange): Promise<ReviewRaw> {
  const supabase = await createClient();
  const tz = await getUserTimezone(userId); // request-scoped cache; owner
  const u0 = range.utcStartBuffer;
  const u1 = range.utcEndBuffer;

  // ---- parallel independent queries ----
  const tasksPromise = (async (): Promise<Section<TaskRow[]>> => {
    try {
      const { data, error } = await supabase
        .from("tasks")
        .select(TASK_COLS)
        .eq("user_id", userId)
        // created in window OR completed in window
        .or(`and(created_at.gte.${u0},created_at.lte.${u1}),and(completed_at.gte.${u0},completed_at.lte.${u1})`)
        .limit(5000);
      if (error) throw new ReviewLoadError(error.message);
      return ok((data ?? []) as TaskRow[]);
    } catch (e) {
      return fail<TaskRow[]>([], e);
    }
  })();

  const focusPromise = (async (): Promise<Section<FocusRow[]>> => {
    try {
      const { data, error } = await supabase
        .from("focus_sessions")
        .select(FOCUS_COLS)
        .eq("user_id", userId)
        .eq("session_type", "focus")
        .in("status", ["completed", "stopped"])
        .gt("actual_duration_seconds", 0)
        // started in window OR ended in window
        .or(`and(started_at.gte.${u0},started_at.lte.${u1}),and(ended_at.gte.${u0},ended_at.lte.${u1})`)
        .limit(5000);
      if (error) throw new ReviewLoadError(error.message);
      return ok((data ?? []) as FocusRow[]);
    } catch (e) {
      return fail<FocusRow[]>([], e);
    }
  })();

  const journalPromise = (async (): Promise<Section<JournalRow[]>> => {
    try {
      const { data, error } = await supabase
        .from("journal_entries")
        .select(JOURNAL_COLS)
        .eq("user_id", userId)
        .gte("entry_date", range.start)
        .lte("entry_date", range.end)
        .limit(5000);
      if (error) throw new ReviewLoadError(error.message);
      return ok((data ?? []) as JournalRow[]);
    } catch (e) {
      return fail<JournalRow[]>([], e);
    }
  })();

  const categoriesPromise = (async (): Promise<Section<CategoryRow[]>> => {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name")
        .eq("user_id", userId)
        .order("name", { ascending: true });
      if (error) throw new ReviewLoadError(error.message);
      return ok((data ?? []).map((c) => ({ id: c.id, name: c.name })));
    } catch (e) {
      return fail<CategoryRow[]>([], e);
    }
  })();

  const plansPromise = (async (): Promise<Section<TopThreeRaw>> => {
    try {
      const { data: planData, error: planErr } = await supabase
        .from("daily_plans")
        .select("id, plan_date")
        .eq("user_id", userId)
        .gte("plan_date", range.start)
        .lte("plan_date", range.end);
      if (planErr) throw new ReviewLoadError(planErr.message);
      const plans = (planData ?? []) as PlanRow[];

      const planIds = plans.map((p) => p.id);
      let items: PlanItemRow[] = [];
      if (planIds.length > 0) {
        const { data: itemData, error: itemErr } = await supabase
          .from("daily_plan_items")
          .select("daily_plan_id, task_id")
          .in("daily_plan_id", planIds);
        if (itemErr) throw new ReviewLoadError(itemErr.message);
        items = (itemData ?? []) as PlanItemRow[];
      }

      const taskIds = [...new Set(items.map((i) => i.task_id))];
      const tasksById: Record<string, TaskRow> = {};
      if (taskIds.length > 0) {
        const { data: taskData, error: taskErr } = await supabase.from("tasks").select(TASK_COLS).eq("user_id", userId).in("id", taskIds);
        if (taskErr) throw new ReviewLoadError(taskErr.message);
        for (const t of (taskData ?? []) as TaskRow[]) tasksById[t.id] = t;
      }

      return ok<TopThreeRaw>({ plans, items, tasksById });
    } catch (e) {
      return fail<TopThreeRaw>({ plans: [], items: [], tasksById: {} }, e);
    }
  })();

  const [tasks, focus, journal, categories, topThree] = await Promise.all([
    tasksPromise,
    focusPromise,
    journalPromise,
    categoriesPromise,
    plansPromise,
  ]);

  return { tz, tasks, focus, journal, categories, topThree };
}
