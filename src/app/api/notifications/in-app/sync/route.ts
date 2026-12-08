import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { collectOverdueTaskNotifications, type OverdueTaskCandidate } from "@/lib/notifications/in-app";
import { DEFAULT_TIMEZONE, localDateInTimeZone, safeTimeZone } from "@/lib/notifications/schedule";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TaskRow = OverdueTaskCandidate;

/**
 * In-app scan for the current user's overdue incomplete tasks. Runs whenever the
 * app is active / reopened (client-driven); NOT dependent on Web Push cron.
 *
 * Security: uses authenticated server session (RLS enforced). Ownership is
 * enforced by `eq("user_id", user.id)` and by the DB RLS/trigger (migration 0008).
 * Duplicate inserts collide on unique (user_id, kind, dedupe_key) and are ignored.
 * Completed tasks are never scanned/notified.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });

  try {
    // Authenticated session client (no service role) so RLS/trigger apply.
    const supabase = await createClient();

    // Owner's timezone for deadline evaluation (matches Web Push scheduling).
    let timezone = DEFAULT_TIMEZONE;
    try {
      const { data: prefs } = await supabase
        .from("user_preferences")
        .select("timezone")
        .eq("user_id", user.id)
        .maybeSingle();
      timezone = safeTimeZone(prefs?.timezone, DEFAULT_TIMEZONE);
    } catch {
      // fall back to default timezone; never block on preference read
    }

    // Efficiency: only incomplete tasks with a due date on/before today (local)
    // can possibly be past their deadline; precise check happens in memory.
    const today = localDateInTimeZone(timezone);

    const { data, error } = await supabase
      .from("tasks")
      .select("id, title, status, due_date, due_time")
      .eq("user_id", user.id)
      .in("status", ["pending", "in_progress"])
      .not("due_date", "is", null)
      .lte("due_date", today);

    if (error) return Response.json({ ok: false, error: "scan_failed" }, { status: 500 });

    const tasks = ((data as TaskRow[] | null) ?? []).filter((t) => t && typeof t.id === "string");
    const rows = collectOverdueTaskNotifications(tasks, timezone, Date.now()).map((row) => ({ ...row, user_id: user.id }));

    if (rows.length > 0) {
      // Insert only for the authenticated owner; duplicates are ignored atomically.
      // DB trigger (migration 0008) revalidates ownership/task/deadline and canonicalizes fields.
      const { error: insertError } = await supabase
        .from("in_app_notifications")
        .upsert(rows, { onConflict: "user_id,kind,dedupe_key", ignoreDuplicates: true });
      if (insertError) return Response.json({ ok: false, error: "save_failed" }, { status: 500 });
    }

    return Response.json({ ok: true, scanned: tasks.length, candidates: rows.length });
  } catch {
    return Response.json({ ok: false, error: "scan_failed" }, { status: 500 });
  }
}
