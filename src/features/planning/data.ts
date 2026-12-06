import "server-only";

import { createClient } from "@/lib/supabase/server";
import { loadTasks } from "@/features/tasks/data";
import { todayInTimeZone, isValidTimeZone } from "@/features/tasks/time";
import { DAILY_PLAN_MAX_ITEMS, type DailyPlan, type DailyPlanItem } from "@/features/planning/types";

export class DailyPlanLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DailyPlanLoadError";
  }
}

/** Today (YYYY-MM-DD) in the user's timezone + tz. */
export async function getTodayLocal(userId: string, timezone?: string): Promise<{ timezone: string; today: string }> {
  const supabase = await createClient();
  let tz = timezone;
  if (!tz) {
    const { data } = await supabase.from("user_preferences").select("timezone").eq("user_id", userId).maybeSingle();
    tz = data?.timezone ?? "Asia/Jakarta";
  }
  if (!isValidTimeZone(tz)) tz = "Asia/Jakarta";
  return { timezone: tz, today: todayInTimeZone(tz) };
}

/**
 * Load the user's daily plan for a local date, with tasks joined.
 * Ownership enforced by RLS + explicit user filter. Throws DailyPlanLoadError on read failure
 * (e.g. migration 0003 not applied) — never silently returns empty.
 */
export async function loadDailyPlan(userId: string, planDate: string): Promise<DailyPlan> {
  const supabase = await createClient();

  const planRes = await supabase
    .from("daily_plans")
    .select("id, plan_date")
    .eq("user_id", userId)
    .eq("plan_date", planDate)
    .maybeSingle();

  if (planRes.error) throw new DailyPlanLoadError(`Rencana harian gagal dimuat: ${planRes.error.message}`);

  const base: DailyPlan = { id: planRes.data?.id ?? null, plan_date: planDate, items: [] };
  if (!planRes.data) return base;

  const itemsRes = await supabase
    .from("daily_plan_items")
    .select("id, daily_plan_id, task_id, position")
    .eq("daily_plan_id", planRes.data.id)
    .order("position", { ascending: true });

  if (itemsRes.error) throw new DailyPlanLoadError(`Item rencana harian gagal dimuat: ${itemsRes.error.message}`);

  const tasks = await loadTasks(userId);
  const taskById = new Map(tasks.map((t) => [t.id, t]));

  const items: DailyPlanItem[] = (itemsRes.data ?? [])
    .slice(0, DAILY_PLAN_MAX_ITEMS)
    .map((row) => ({
      id: row.id,
      daily_plan_id: row.daily_plan_id,
      task_id: row.task_id,
      position: row.position,
      task: taskById.get(row.task_id) ?? null,
    }));

  return { id: planRes.data.id, plan_date: planRes.data.plan_date, items };
}
