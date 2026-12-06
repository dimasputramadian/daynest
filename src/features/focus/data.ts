import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isValidTimeZone } from "@/features/tasks/time";
import type { FocusSession, FocusMode, SessionStatus, SessionType } from "@/features/focus/types";

export class FocusHistoryLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FocusHistoryLoadError";
  }
}

const FOCUS_MODES: readonly FocusMode[] = ["pomodoro", "custom", "stopwatch"];
const SESSION_TYPES: readonly SessionType[] = ["focus", "short_break", "long_break"];
const SESSION_STATUSES: readonly SessionStatus[] = ["active", "paused", "completed", "stopped", "skipped", "cancelled"];

function toMode(v: string): FocusMode { return isFocusMode(v) ? v : "custom"; }
function toSessionType(v: string): SessionType { return isSessionType(v) ? v : "focus"; }
function toStatus(v: string): SessionStatus { return isSessionStatus(v) ? v : "stopped"; }

function isFocusMode(v: string): v is FocusMode { return (FOCUS_MODES as readonly string[]).includes(v); }
function isSessionType(v: string): v is SessionType { return (SESSION_TYPES as readonly string[]).includes(v); }
function isSessionStatus(v: string): v is SessionStatus { return (SESSION_STATUSES as readonly string[]).includes(v); }



/** Load owner's focus sessions (RLS + explicit filter), bounded. */
export async function loadFocusSessions(userId: string, timezone: string, limit = 500): Promise<FocusSession[]> {
  const supabase = await createClient();
  const tz = isValidTimeZone(timezone) ? timezone : "Asia/Jakarta";
  void tz;

  const { data, error } = await supabase
    .from("focus_sessions")
    .select("id, user_id, task_id, task_title, mode, session_type, planned_duration_seconds, actual_duration_seconds, started_at, ended_at, status, created_at, updated_at")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(limit);

  if (error) throw new FocusHistoryLoadError(`Riwayat fokus gagal dimuat: ${error.message}`);

  return (data ?? []).map((r) => ({
    id: r.id,
    user_id: r.user_id,
    task_id: r.task_id,
    task_title: r.task_title,
    mode: toMode(r.mode),
    session_type: toSessionType(r.session_type),
    planned_duration_seconds: r.planned_duration_seconds,
    actual_duration_seconds: r.actual_duration_seconds,
    started_at: r.started_at,
    ended_at: r.ended_at,
    status: toStatus(r.status),
    created_at: r.created_at,
    updated_at: r.updated_at,
    // computed local-day key is derived at render; tz passed separately
  }));
}


