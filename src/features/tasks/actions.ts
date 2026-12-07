"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  categoryFormSchema,
  categoryIdSchema,
  categoryUpdateSchema,
  subtaskCreateSchema,
  subtaskIdSchema,
  subtaskReorderSchema,
  subtaskTitleSchema,
  taskFormSchema,
  taskIdSchema,
  taskStatusChangeSchema,
  type TaskFormOutput,
} from "@/features/tasks/schema";
import { setTaskPrioritySchema } from "@/features/tasks/priority-schema";
import { trackServerEvent } from "@/lib/analytics-server";
import type { TaskActionResult } from "@/features/tasks/types";
import type { TaskStatus } from "@/types/database";

// ---------- helpers ----------

function fieldErrorsFrom(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

function invalid(message: string, fieldErrors?: Record<string, string[]>): TaskActionResult {
  return { status: "error", message, fieldErrors };
}

function ok(message: string, id?: string): TaskActionResult {
  return { status: "success", message, id };
}

function revalidateTasks(taskId?: string) {
  revalidatePath("/tasks", "layout");
  revalidatePath("/today");
  revalidatePath("/tasks/matrix");
  revalidatePath("/calendar");
  if (taskId) revalidatePath(`/tasks/${taskId}`);
}

const nowIso = () => new Date().toISOString();

// Derived completed_at maintaining DB invariant `tasks_completed_consistent`.
function completedAtFor(status: TaskStatus, currentCompletedAt: string | null): string | null {
  if (status === "completed") return currentCompletedAt ?? nowIso();
  return null;
}

// ---------- TASKS ----------

export async function createTask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = taskFormSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali data task.", fieldErrorsFrom(parsed.error));

  const v: TaskFormOutput = parsed.data;
  const status: TaskStatus = v.status ?? "pending";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      category_id: v.category_id,
      title: v.title,
      description: v.description?.trim() ? v.description : null,
      status,
      priority: v.priority,
      planned_date: v.planned_date,
      due_date: v.due_date,
      due_time: v.due_date ? v.due_time : null,
      estimated_duration_minutes: v.estimated_duration_minutes,
      completed_at: status === "completed" ? nowIso() : null,
    })
    .select("id")
    .single();

  if (error || !data) return invalid(friendlyDbError(error?.message));
  revalidateTasks(data.id);
  trackServerEvent({ eventName: "task_created", eventId: crypto.randomUUID(), route: "/tasks", feature: "tasks" });
  return ok("Task dibuat.", data.id);
}

/** Quick add: only a title is required. */
export async function quickAddTask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const titleSchema = taskFormSchema.pick({ title: true });
  const parsed = titleSchema.safeParse(
    typeof input === "string" ? { title: input } : input,
  );
  if (!parsed.success) return invalid("Judul task wajib diisi.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({ user_id: user.id, title: parsed.data.title, status: "pending" })
    .select("id")
    .single();

  if (error || !data) return invalid(friendlyDbError(error?.message));
  revalidateTasks(data.id);
  trackServerEvent({ eventName: "task_created", eventId: crypto.randomUUID(), route: "/tasks", feature: "tasks" });
  return ok("Task ditambahkan.", data.id);
}

export async function updateTask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const schema = taskFormSchema.extend({ id: taskIdSchema.shape.id });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali data task.", fieldErrorsFrom(parsed.error));

  const { id, ...v } = parsed.data;
  const status: TaskStatus = v.status ?? "pending";

  const supabase = await createClient();

  // Read current completed_at to preserve original completion time on unrelated edits.
  const { data: existing } = await supabase
    .from("tasks")
    .select("status, completed_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) return invalid("Task tidak ditemukan.");

  const prevCompletedAt = existing.completed_at ?? null;

  const { error } = await supabase
    .from("tasks")
    .update({
      category_id: v.category_id,
      title: v.title,
      description: v.description?.trim() ? v.description : null,
      status,
      priority: v.priority,
      planned_date: v.planned_date,
      due_date: v.due_date,
      due_time: v.due_date ? v.due_time : null,
      estimated_duration_minutes: v.estimated_duration_minutes,
      completed_at: completedAtFor(status, prevCompletedAt),
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return invalid(friendlyDbError(error.message));
  revalidateTasks(id);
  if (status === "completed" && existing.status !== "completed") {
    trackServerEvent({ eventName: "task_completed", eventId: crypto.randomUUID(), route: `/tasks/[id]`, feature: "tasks" });
  }
  return ok("Task disimpan.", id);
}

export async function setTaskStatus(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = taskStatusChangeSchema.safeParse(input);
  if (!parsed.success) return invalid("Status tidak valid.", fieldErrorsFrom(parsed.error));

  const { id, status } = parsed.data;
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("tasks")
    .select("status, completed_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) return invalid("Task tidak ditemukan.");

  const prevCompletedAt = existing.completed_at ?? null;

  const { error } = await supabase
    .from("tasks")
    .update({ status, completed_at: completedAtFor(status, prevCompletedAt) })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return invalid(friendlyDbError(error.message));
  revalidateTasks(id);
  if (status === "completed" && existing.status !== "completed") {
    trackServerEvent({ eventName: "task_completed", eventId: crypto.randomUUID(), route: `/tasks/[id]`, feature: "tasks" });
  }
  return ok(status === "completed" ? "Task ditandai selesai." : "Task diperbarui.", id);
}

/** Convenience toggles built on setTaskStatus. */
export async function completeTask(input: unknown): Promise<TaskActionResult> {
  const parsed = taskIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Task tidak valid.");
  return setTaskStatus({ id: parsed.data.id, status: "completed" });
}

export async function reopenTask(input: unknown): Promise<TaskActionResult> {
  const parsed = taskIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Task tidak valid.");
  return setTaskStatus({ id: parsed.data.id, status: "pending" });
}

export async function deleteTask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = taskIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Task tidak valid.");

  const supabase = await createClient();
  const { error, data } = await supabase.from("tasks").delete().eq("id", parsed.data.id).eq("user_id", user.id).select("id");
  if (error) return invalid(friendlyDbError(error.message));
  if (!data || data.length === 0) return invalid("Task tidak ditemukan.");
  revalidateTasks(parsed.data.id);
  return ok("Task dihapus.");
}

/** Reschedule planned date (and keep due_time/due_date invariants intact). */
export async function rescheduleTask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const schema = taskIdSchema.extend({
    planned_date: taskFormSchema.shape.planned_date,
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid("Tanggal tidak valid.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ planned_date: parsed.data.planned_date })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id);

  if (error) return invalid(friendlyDbError(error.message));
  revalidateTasks(parsed.data.id);
  trackServerEvent({ eventName: "feature_opened", eventId: crypto.randomUUID(), route: "/calendar", feature: "calendar" });
  return ok("Jadwal diperbarui.", parsed.data.id);
}

/** Phase 3 — set/clear priority on a task. P1-P4 or null (Unprioritized). */
export async function setTaskPriority(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = setTaskPrioritySchema.safeParse(input);
  if (!parsed.success) return invalid("Prioritas tidak valid.", fieldErrorsFrom(parsed.error));

  const { id, priority } = parsed.data;
  const supabase = await createClient();
  const { error, data } = await supabase
    .from("tasks")
    .update({ priority })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) return invalid(friendlyDbError(error.message));
  if (!data || data.length === 0) return invalid("Task tidak ditemukan.");

  revalidateTasks(id);
  trackServerEvent({ eventName: "feature_opened", eventId: crypto.randomUUID(), route: "/tasks/matrix", feature: "matrix" });
  return ok(priority ? `Prioritas ${priority} disimpan.` : "Prioritas dihapus.", id);
}



// ---------- CATEGORIES ----------

export async function createCategory(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = categoryFormSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali data kategori.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({ user_id: user.id, name: parsed.data.name, color: parsed.data.color, icon: parsed.data.icon })
    .select("id")
    .single();

  if (error || !data) return invalid(friendlyDbError(error?.message));
  revalidateTasks();
  return ok("Kategori dibuat.", data.id);
}

export async function updateCategory(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = categoryUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali data kategori.", fieldErrorsFrom(parsed.error));

  const { id, ...patch } = parsed.data;
  const supabase = await createClient();
  const { error, data } = await supabase.from("categories").update(patch).eq("id", id).eq("user_id", user.id).select("id");

  if (error) return invalid(friendlyDbError(error.message));
  if (!data || data.length === 0) return invalid("Kategori tidak ditemukan.");
  revalidateTasks();
  return ok("Kategori disimpan.", id);
}

export async function deleteCategory(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = categoryIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Kategori tidak valid.");

  const supabase = await createClient();
  // Tasks referencing this category become uncategorized (DB `on delete set null`). Tasks are NOT deleted.
  const { error, data } = await supabase.from("categories").delete().eq("id", parsed.data.id).eq("user_id", user.id).select("id");
  if (error) return invalid(friendlyDbError(error.message));
  if (!data || data.length === 0) return invalid("Kategori tidak ditemukan.");
  revalidateTasks();
  return ok("Kategori dihapus. Task terkait menjadi tanpa kategori.");
}

// ---------- SUBTASKS ----------

async function assertTaskOwned(supabaseUserId: string, taskId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("tasks").select("id").eq("id", taskId).eq("user_id", supabaseUserId).maybeSingle();
  return Boolean(data);
}

export async function createSubtask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = subtaskCreateSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali data subtask.", fieldErrorsFrom(parsed.error));

  if (!(await assertTaskOwned(user.id, parsed.data.task_id))) return invalid("Task tidak ditemukan.");

  const supabase = await createClient();
  // Append at end.
  const { data: last } = await supabase
    .from("subtasks")
    .select("sort_order")
    .eq("task_id", parsed.data.task_id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = (last?.sort_order ?? -1) + 1;

  const { data, error } = await supabase
    .from("subtasks")
    .insert({ task_id: parsed.data.task_id, title: parsed.data.title, sort_order: nextOrder })
    .select("id")
    .single();

  if (error || !data) return invalid(friendlyDbError(error?.message));
  revalidateTasks(parsed.data.task_id);
  return ok("Subtask ditambahkan.", data.id);
}

export async function updateSubtask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const schema = subtaskIdSchema.extend({
    title: subtaskTitleSchema.optional(),
    is_completed: z.boolean().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali data subtask.", fieldErrorsFrom(parsed.error));

  const { id, ...patch } = parsed.data;
  const supabase = await createClient();
  const { error, data } = await supabase.from("subtasks").update(patch).eq("id", id).select("id");
  if (error) return invalid(friendlyDbError(error.message));
  if (!data || data.length === 0) return invalid("Subtask tidak ditemukan.");
  revalidateTasks();
  return ok("Subtask disimpan.", id);
}

export async function toggleSubtask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = subtaskIdSchema.extend({ is_completed: z.boolean() }).safeParse(input);
  if (!parsed.success) return invalid("Subtask tidak valid.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { error, data } = await supabase.from("subtasks").update({ is_completed: parsed.data.is_completed }).eq("id", parsed.data.id).select("id");
  if (error) return invalid(friendlyDbError(error.message));
  if (!data || data.length === 0) return invalid("Subtask tidak ditemukan.");
  revalidateTasks();
  return ok(parsed.data.is_completed ? "Subtask ditandai selesai." : "Subtask dibuka kembali.", parsed.data.id);
}

export async function deleteSubtask(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = subtaskIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Subtask tidak valid.");

  const supabase = await createClient();
  const { error, data } = await supabase.from("subtasks").delete().eq("id", parsed.data.id).select("id");
  if (error) return invalid(friendlyDbError(error.message));
  if (!data || data.length === 0) return invalid("Subtask tidak ditemukan.");
  revalidateTasks();
  return ok("Subtask dihapus.");
}

export async function reorderSubtasks(input: unknown): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = subtaskReorderSchema.safeParse(input);
  if (!parsed.success) return invalid("Urutan subtask tidak valid.", fieldErrorsFrom(parsed.error));

  if (!(await assertTaskOwned(user.id, parsed.data.task_id))) return invalid("Task tidak ditemukan.");

  const supabase = await createClient();
  // Re-stamp sort_order to a dense sequence in the provided order. RLS scopes rows to owned tasks.
  for (let i = 0; i < parsed.data.ordered_ids.length; i++) {
    const { error } = await supabase
      .from("subtasks")
      .update({ sort_order: i })
      .eq("id", parsed.data.ordered_ids[i])
      .eq("task_id", parsed.data.task_id);
    if (error) return invalid(friendlyDbError(error.message));
  }

  revalidateTasks(parsed.data.task_id);
  return ok("Urutan subtask diperbarui.");
}

// ---------- shared ----------

function friendlyDbError(message?: string): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("categories_name_user_unique") || m.includes("duplicate key")) {
    return "Nama kategori sudah dipakai. Pilih nama lain.";
  }
  if (m.includes("category_id must reference")) {
    return "Kategori tidak valid untuk kamu.";
  }
  if (m.includes("tasks_due_time_only_with_date")) {
    return "Waktu deadline hanya boleh diisi bila tanggal deadline diisi.";
  }
  if (m.includes("tasks_completed_consistent")) {
    return "Status selesai tidak konsisten.";
  }
  // Never leak internals.
  return "Terjadi kendala menyimpan. Coba lagi.";
}
