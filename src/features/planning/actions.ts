"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { trackServerEvent } from "@/lib/analytics-server";
import { addDailyPlanTaskSchema, removeDailyPlanTaskSchema, reorderDailyPlanSchema } from "@/features/planning/schema";
import { getTodayLocal } from "@/features/planning/data";
import type { TaskActionResult } from "@/features/tasks/types";

function invalid(message: string, fieldErrors?: Record<string, string[]>): TaskActionResult {
  return { status: "error", message, fieldErrors };
}
function ok(message: string, id?: string): TaskActionResult {
  return { status: "success", message, id };
}

function revalidatePlanning() {
  revalidatePath("/today");
  revalidatePath("/tasks/matrix");
  revalidatePath("/calendar");
  revalidatePath("/tasks", "layout");
}

/** Friendly mapping; never leak internals. */
function friendlyPlanError(message?: string): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("at most three") || m.includes("daily_plan_items_position_range")) return "Daily Top Three maksimal tiga task per hari.";
  if (m.includes("duplicate") || m.includes("already in daily plan") || m.includes("daily_plan_items_task_unique")) return "Task sudah ada di Daily Top Three.";
  if (m.includes("not owned") || m.includes("same user") || m.includes("not found")) return "Task tidak ditemukan.";
  if (m.includes("daily_plan_position_unique")) return "Urutan bertabrakan. Coba lagi.";
  return "Terjadi kendala menyimpan. Coba lagi.";
}

/**
 * Add a task to today's Daily Top Three (max 3, no duplicates).
 * Plan date = today in the user's timezone. Does NOT change task priority.
 * Uses atomic RPC add_daily_plan_task.
 */
export async function addDailyPlanTask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = addDailyPlanTaskSchema.safeParse(input);
  if (!parsed.success) return invalid("Task tidak valid.");

  const supabase = await createClient();
  const { today } = await getTodayLocal(user.id);

  const { error } = await supabase.rpc("add_daily_plan_task", { p_plan_date: today, p_task_id: parsed.data.taskId });
  if (error) return invalid(friendlyPlanError(error.message));

  revalidatePlanning();
  trackServerEvent({ eventName: "feature_opened", eventId: crypto.randomUUID(), route: "/today", feature: "planning" });
  return ok("Ditambahkan ke Daily Top Three.");
}

/** Remove a task from today's Daily Top Three. Does NOT delete the task. Positions compact atomically. */
export async function removeDailyPlanTask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = removeDailyPlanTaskSchema.safeParse(input);
  if (!parsed.success) return invalid("Task tidak valid.");

  const supabase = await createClient();
  const { today } = await getTodayLocal(user.id);

  const { error } = await supabase.rpc("remove_daily_plan_task", { p_plan_date: today, p_task_id: parsed.data.taskId });
  if (error) return invalid(friendlyPlanError(error.message));

  revalidatePlanning();
  return ok("Dihapus dari Daily Top Three.");
}

/** Reorder today's Daily Top Three. Atomic server-side; max 3; no duplicates. */
export async function reorderDailyPlan(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = reorderDailyPlanSchema.safeParse(input);
  if (!parsed.success) return invalid("Urutan tidak valid.");

  const supabase = await createClient();
  const { today } = await getTodayLocal(user.id);

  // find current plan
  const { data: plan, error: planErr } = await supabase
    .from("daily_plans")
    .select("id")
    .eq("user_id", user.id)
    .eq("plan_date", today)
    .maybeSingle();
  if (planErr) return invalid(friendlyPlanError(planErr.message));
  if (!plan) return invalid("Rencana harian tidak ditemukan.");

  const { error } = await supabase.rpc("reorder_daily_plan_items", {
    p_daily_plan_id: plan.id,
    p_ordered_task_ids: parsed.data.orderedTaskIds,
  });
  if (error) return invalid(friendlyPlanError(error.message));

  revalidatePlanning();
  return ok("Urutan diperbarui.");
}
