"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { trackServerEvent } from "@/lib/analytics-server";
import { focusSessionIdSchema, recordFocusSessionSchema, startFocusSessionSchema, timerSoundPrefsSchema } from "@/features/focus/schema";
import type { FocusActionResult, ActiveFocusSession } from "@/features/focus/types";

function invalid(message: string, fieldErrors?: Record<string, string[]>): FocusActionResult {
  return { status: "error", message, fieldErrors };
}
function ok(message: string, id?: string): FocusActionResult {
  return { status: "success", message, id };
}

function fieldErrorsFrom(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

function friendlyDbError(message?: string): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("focus_sessions_one_active_per_user")) return "Sudah ada sesi fokus aktif. Kamu bisa melanjutkan atau membatalkan sesi lama yang tersangkut.";
  if (m.includes("task_id must reference") || m.includes("same user") || m.includes("not owned")) return "Task tidak ditemukan.";
  if (m.includes("duplicate key") || m.includes("focus_sessions_pkey")) return "Sesi sudah tercatat.";
  return "Terjadi kendala menyimpan. Coba lagi.";
}

// ---------- task ownership ----------
async function assertTaskOwned(userId: string, taskId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("tasks").select("id").eq("id", taskId).eq("user_id", userId).maybeSingle();
  return Boolean(data);
}

function toActiveSession(r: {
  id: string; mode: string; session_type: string; status: string; planned_duration_seconds: number | null;
  actual_duration_seconds: number; started_at: string; task_id: string | null; task_title: string | null;
}): ActiveFocusSession {
  const mode = r.mode === "pomodoro" || r.mode === "custom" || r.mode === "stopwatch" ? r.mode : "custom";
  const sessionType = r.session_type === "focus" || r.session_type === "short_break" || r.session_type === "long_break" ? r.session_type : "focus";
  const status = r.status === "active" || r.status === "paused" ? r.status : "active";
  return {
    id: r.id,
    mode,
    sessionType,
    status,
    plannedDurationSeconds: r.planned_duration_seconds,
    actualDurationSeconds: r.actual_duration_seconds,
    startedAt: r.started_at,
    taskId: r.task_id,
    taskTitle: r.task_title,
  };
}

/**
 * Start a focus session (authenticated): records ONE active row. Prevents a second active session per user.
 * Timer still works locally if this fails; guests skip DB.
 */
export async function startFocusSession(input: unknown): Promise<FocusActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = startFocusSessionSchema.safeParse(input);
  if (!parsed.success) return invalid("Data sesi fokus tidak valid.", fieldErrorsFrom(parsed.error));

  const v = parsed.data;
  if (v.task_id && !(await assertTaskOwned(user.id, v.task_id))) return invalid("Task tidak ditemukan.");

  const supabase = await createClient();

  // idempotent: if this exact session already exists, return it
  const { data: existing } = await supabase.from("focus_sessions").select("id, status").eq("id", v.id).eq("user_id", user.id).maybeSingle();
  if (existing) return ok("Sesi sudah aktif.", existing.id);

  // prevent a second active session (server-side; DB partial unique also enforces)
  const { data: active } = await supabase
    .from("focus_sessions")
    .select("id, mode, session_type, status, planned_duration_seconds, actual_duration_seconds, started_at, task_id, task_title")
    .eq("user_id", user.id)
    .in("status", ["active", "paused"])
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (active) return { status: "error", code: "active_session_exists", message: "Sudah ada sesi fokus aktif.", activeSession: toActiveSession(active) };

  const { error } = await supabase.from("focus_sessions").insert({
    id: v.id,
    user_id: user.id,
    task_id: v.task_id ?? null,
    task_title: v.task_title ?? null,
    mode: v.mode,
    session_type: v.session_type,
    planned_duration_seconds: v.planned_duration_seconds ?? null,
    actual_duration_seconds: 0,
    started_at: v.started_at,
    ended_at: null,
    status: "active",
  });

  if (error) {
    // Race-safe: if unique constraint hit, return the existing active session so UI can offer recovery.
    const msg = (error.message ?? "").toLowerCase();
    if (msg.includes("focus_sessions_one_active_per_user")) {
      const { data: stuck } = await supabase
        .from("focus_sessions")
        .select("id, mode, session_type, status, planned_duration_seconds, actual_duration_seconds, started_at, task_id, task_title")
        .eq("user_id", user.id)
        .in("status", ["active", "paused"])
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (stuck) return { status: "error", code: "active_session_exists", message: "Sudah ada sesi fokus aktif.", activeSession: toActiveSession(stuck) };
    }
    return invalid(friendlyDbError(error.message));
  }
  trackServerEvent({ eventName: "focus_session_started", eventId: crypto.randomUUID(), route: "/focus", feature: "focus", metadata: { mode: v.mode } });
  return ok("Sesi fokus dimulai.", v.id);
}

/** Return the owner's current active/paused focus session (for recovery UI). */
export async function getActiveFocusSession(): Promise<{ activeSession: ActiveFocusSession | null } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sesi tidak ditemukan. Silakan masuk kembali." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("focus_sessions")
    .select("id, mode, session_type, status, planned_duration_seconds, actual_duration_seconds, started_at, task_id, task_title")
    .eq("user_id", user.id)
    .in("status", ["active", "paused"])
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { error: "Gagal memuat sesi aktif." };
  return { activeSession: data ? toActiveSession(data) : null };
}

/**
 * Cancel a stuck active/paused session WITHOUT deleting history.
 * Marks it as `cancelled` with ended_at now. Only the owner; only active/paused rows.
 */
export async function cancelActiveFocusSession(input: unknown): Promise<FocusActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");
  const parsed = focusSessionIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Data sesi tidak valid.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("focus_sessions")
    .select("id, status")
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) return invalid("Sesi tidak ditemukan.");
  if (existing.status !== "active" && existing.status !== "paused") return ok("Sesi sudah selesai.", existing.id);

  const endedAt = new Date().toISOString();
  const { error } = await supabase
    .from("focus_sessions")
    .update({ status: "cancelled", ended_at: endedAt })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .in("status", ["active", "paused"]);
  if (error) return invalid(friendlyDbError(error.message));
  revalidatePath("/focus/history");
  return ok("Sesi lama dibatalkan. Riwayat tetap tersimpan.", parsed.data.id);
}

/**
 * Record a finished focus session ONCE. Idempotent on id.
 * - validates ownership + task ownership
 * - will not create duplicate rows; updates an existing active/paused row OR inserts.
 * - finished sessions cannot be re-recorded with different data.
 */
export async function recordFocusSession(input: unknown): Promise<FocusActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = recordFocusSessionSchema.safeParse(input);
  if (!parsed.success) return invalid("Data sesi fokus tidak valid.", fieldErrorsFrom(parsed.error));

  const v = parsed.data;
  // validate task ownership when task_id present AND task still exists;
  // a task deleted after start is recorded with null task (history kept).
  let taskId: string | null = v.task_id ?? null;
  if (taskId) {
    const owned = await assertTaskOwned(user.id, taskId);
    if (!owned) taskId = null; // task removed / not owned -> keep history with null
  }

  // ensure ended >= started
  if (Date.parse(v.ended_at) < Date.parse(v.started_at)) return invalid("Waktu selesai tidak boleh sebelum waktu mulai.");

  const supabase = await createClient();

  // already recorded as finished? idempotent no-op
  const { data: existing } = await supabase.from("focus_sessions").select("id, status").eq("id", v.id).eq("user_id", user.id).maybeSingle();
  if (existing && existing.status !== "active" && existing.status !== "paused") {
    return ok("Sesi sudah tercatat.", existing.id);
  }

  const payload = {
    task_id: taskId,
    task_title: v.task_title ?? null,
    mode: v.mode,
    session_type: v.session_type,
    planned_duration_seconds: v.planned_duration_seconds ?? null,
    actual_duration_seconds: v.actual_duration_seconds,
    started_at: v.started_at,
    ended_at: v.ended_at,
    status: v.status,
  };

  let resultError: string | null = null;

  if (existing) {
    const { error } = await supabase.from("focus_sessions").update(payload).eq("id", v.id).eq("user_id", user.id);
    resultError = error?.message ?? null;
  } else {
    const { error } = await supabase.from("focus_sessions").insert({ id: v.id, user_id: user.id, ...payload });
    resultError = error?.message ?? null;
  }

  if (resultError) return invalid(friendlyDbError(resultError));

  revalidatePath("/focus/history");
  if (v.status === "completed") {
    trackServerEvent({ eventName: "focus_session_completed", eventId: crypto.randomUUID(), route: "/focus", feature: "focus", metadata: { mode: v.mode } });
  }
  return ok("Sesi fokus disimpan.", v.id);
}

/** Update user's timer sound preferences (existing user_preferences columns). Owner-only. */
export async function setTimerSoundPreferences(input: unknown): Promise<FocusActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = timerSoundPrefsSchema.safeParse(input);
  if (!parsed.success) return invalid("Pengaturan suara tidak valid.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { error } = await supabase
    .from("user_preferences")
    .update({ timer_sound_enabled: parsed.data.enabled, timer_sound_volume: parsed.data.volume })
    .eq("user_id", user.id);

  if (error) return invalid("Gagal menyimpan pengaturan suara.");
  return ok("Pengaturan suara disimpan.");
}

