import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  collectOverdueTaskNotifications,
  isInAppNotificationKind,
  overdueTaskNotification,
  safeInternalPath,
  taskDeadlineDedupeKey,
  taskNotificationUrl,
  taskOverdueMessage,
  TASK_NOTIFICATION_TITLE,
  type OverdueTaskCandidate,
} from "@/lib/notifications/in-app";
import { zonedTimeToUtc } from "@/lib/notifications/schedule";

const TZ = "Asia/Jakarta";
const TASK_ID = "00000000-0000-4000-8000-000000000000";

function task(overrides: Partial<OverdueTaskCandidate> = {}): OverdueTaskCandidate {
  return { id: TASK_ID, title: "Beli susu", status: "pending", due_date: "2026-12-08", due_time: "09:00", ...overrides };
}

function dueAtMs(): number {
  const at = zonedTimeToUtc("2026-12-08", "09:00", TZ);
  if (at === null) throw new Error("failed to build fixture");
  return at;
}

describe("schema audit: task deadline time support", () => {
  it("tasks schema has due_date + due_time with due_time-only-with-date constraint", () => {
    const migration = readFileSync(path.join(process.cwd(), "supabase", "migrations", "0002_task_management.sql"), "utf8");
    expect(migration).toContain("due_date date");
    expect(migration).toContain("due_time time");
    expect(migration).toContain("tasks_due_time_only_with_date check (due_time is null or due_date is not null)");
  });

  it("task form exposes due time input bound to due_time; server actions persist it", () => {
    const form = readFileSync(path.join(process.cwd(), "src", "features", "tasks", "components", "TaskForm.tsx"), "utf8");
    expect(form).toContain('type="time"');
    expect(form).toContain('register("due_time")');
    const actions = readFileSync(path.join(process.cwd(), "src", "features", "tasks", "actions.ts"), "utf8");
    expect(actions).toContain("due_time");
  });
});

describe("overdueTaskNotification", () => {
  it("deadline 09.00 -> notification once past, e.g. at 09.01, message in Indonesian (canonical)", () => {
    const at = dueAtMs();
    expect(overdueTaskNotification(task(), TZ, at - 60_000)).toBeNull(); // 08.59
    expect(overdueTaskNotification(task(), TZ, at)).toBeNull(); // exactly at deadline (>= now) => not yet
    const n = overdueTaskNotification(task(), TZ, at + 60_000); // 09.01
    expect(n).not.toBeNull();
    expect(n?.kind).toBe("task_deadline");
    expect(n?.title).toBe(TASK_NOTIFICATION_TITLE);
    expect(n?.message).toBe('Tugas "Beli susu" telah melewati deadline.');
    expect(n?.url).toBe(taskNotificationUrl(TASK_ID));
    expect(n?.entity_id).toBe(TASK_ID);
  });

  it("respects task deadline time, not just date", () => {
    const at = dueAtMs();
    expect(overdueTaskNotification(task({ due_time: "10:00" }), TZ, at + 60_000)).toBeNull(); // 09.01 < 10.00
  });

  it("never creates notifications for completed tasks", () => {
    expect(overdueTaskNotification(task({ status: "completed" }), TZ, dueAtMs() + 3_600_000)).toBeNull();
  });

  it("works for in_progress as well as pending", () => {
    expect(overdueTaskNotification(task({ status: "in_progress" }), TZ, dueAtMs() + 60_000)).not.toBeNull();
  });

  it("no due_date -> no notification; invalid due_date -> no notification", () => {
    expect(overdueTaskNotification(task({ due_date: null, due_time: null }), TZ, dueAtMs() + 60_000)).toBeNull();
    expect(overdueTaskNotification(task({ due_date: "not-a-date" }), TZ, dueAtMs() + 3_600_000)).toBeNull();
  });

  it("date-only tasks are notified at end of due day local time, not before (23:59 local)", () => {
    const at = dueAtMs();
    expect(overdueTaskNotification(task({ due_time: null }), TZ, at + 60_000)).toBeNull(); // 09.01 same day
    const eod = zonedTimeToUtc("2026-12-08", "23:59", TZ) ?? 0;
    expect(overdueTaskNotification(task({ due_time: null }), TZ, eod)).toBeNull(); // exactly 23:59 => not yet
    expect(overdueTaskNotification(task({ due_time: null }), TZ, eod + 60_000)).not.toBeNull();
  });

  it("timezone: same UTC instant can be overdue in Jakarta but not in UTC", () => {
    // 2026-12-08 09:00 Asia/Jakarta = 2026-12-08 02:00:00Z
    const at = dueAtMs();
    const now = at + 60_000; // 09:01 WIB / 02:01Z
    expect(overdueTaskNotification(task({ due_time: "09:00" }), "Asia/Jakarta", now)).not.toBeNull();
    // In UTC the local 09:00 deadline would be 09:00Z, so 02:01Z is not overdue.
    expect(overdueTaskNotification(task({ due_time: "09:00" }), "UTC", now)).toBeNull();
  });

  it("duplicate prevention: stable UTC dedupe key per task + occurrence; repeated checks don't re-key", () => {
    const at = dueAtMs();
    const a = overdueTaskNotification(task(), TZ, at + 60_000);
    const b = overdueTaskNotification(task(), TZ, at + 3_600_000); // later check, same occurrence
    expect(a?.dedupe_key).toBe(b?.dedupe_key);
    expect(a?.dedupe_key).toBe(taskDeadlineDedupeKey(TASK_ID, at));
    expect(a?.dedupe_key).toBe(`${TASK_ID}:2026-12-08T02:00:00.000Z`); // 09:00 WIB = 02:00 UTC
  });

  it("rescheduling to a new deadline creates a new occurrence key; rescheduling to future not overdue", () => {
    const at = dueAtMs();
    const original = overdueTaskNotification(task(), TZ, at + 60_000);
    const rescheduled = overdueTaskNotification(task({ due_time: "08:00" }), TZ, at + 60_000); // 08.00 passed at 09.01
    expect(original?.dedupe_key).not.toBe(rescheduled?.dedupe_key);
    expect(overdueTaskNotification(task({ due_time: "23:00" }), TZ, at + 60_000)).toBeNull();
  });
});

describe("collectOverdueTaskNotifications", () => {
  it("scans incomplete tasks only; completed + future + no-deadline are excluded", () => {
    const at = dueAtMs();
    const rows = collectOverdueTaskNotifications(
      [
        task(),
        task({ id: crypto.randomUUID(), status: "completed" }),
        task({ id: crypto.randomUUID(), due_time: "23:00" }),
        task({ id: crypto.randomUUID(), due_date: null, due_time: null }),
      ],
      TZ,
      at + 60_000,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.entity_id).toBe(TASK_ID);
  });
});

describe("taskOverdueMessage + safeInternalPath", () => {
  it("message format matches hardened migration: Tugas \"[nama]\" telah melewati deadline.; empty name fallback", () => {
    expect(taskOverdueMessage("Rapat")).toBe('Tugas "Rapat" telah melewati deadline.');
    expect(taskOverdueMessage("  ")).toBe('Tugas "Tugas" telah melewati deadline.');
    expect(taskOverdueMessage(null)).toBe('Tugas "Tugas" telah melewati deadline.');
    expect(taskOverdueMessage("Beli susu")).toBe('Tugas "Beli susu" telah melewati deadline.');
  });

  it("only same-origin internal paths are navigated to", () => {
    expect(safeInternalPath("/tasks/123")).toBe("/tasks/123");
    expect(safeInternalPath("/admin/feedback?focus=x#feedback-x")).toBe("/admin/feedback?focus=x#feedback-x");
    expect(safeInternalPath("https://evil.example")).toBe("/today");
    expect(safeInternalPath("//evil.example")).toBe("/today");
    expect(safeInternalPath("javascript:alert(1)")).toBe("/today");
    expect(safeInternalPath("/tasks\\..\\admin")).toBe("/today");
    expect(safeInternalPath(null)).toBe("/today");
    expect(safeInternalPath("", "/tasks")).toBe("/tasks");
  });

  it("kind guard", () => {
    expect(isInAppNotificationKind("task_deadline")).toBe(true);
    expect(isInAppNotificationKind("feedback_new")).toBe(true);
    expect(isInAppNotificationKind("admin_task")).toBe(false);
  });
});

describe("migration 0008_in_app_notifications (hardened)", () => {
  const migration = readFileSync(path.join(process.cwd(), "supabase", "migrations", "0008_in_app_notifications.sql"), "utf8");

  it("separate hardened migration file; creates table (no earlier migrations modified)", () => {
    expect(migration).toContain("0008_in_app_notifications.sql");
    expect(migration).toContain("In-App Notification Center");
    expect(migration).toContain("create table if not exists public.in_app_notifications");
  });

  it("schema: kinds, read status, created_at, entity_id NOT NULL, internal url constraints", () => {
    expect(migration).toContain("kind in ('task_deadline', 'feedback_new')");
    expect(migration).toContain("read_at timestamptz");
    expect(migration).toContain("'NULL means unread.'");
    expect(migration).toContain("created_at timestamptz not null default now()");
    expect(migration).toContain("entity_id uuid not null");
    // hardened URL constraint ties url to kind + entity_id
    expect(migration).toContain("url = '/tasks/' || entity_id::text");
    expect(migration).toContain("'/admin/feedback?focus='");
    expect(migration).toContain("|| '#feedback-'");
    expect(migration).toContain("title text not null");
    expect(migration).toContain("message text not null");
  });

  it("RLS: owner-only select/insert/update; admin can only select own feedback_new; no delete", () => {
    // Line-ending agnostic: the SQL file may be checked out with CRLF on Windows.
    expect(migration).toMatch(/alter table public\.in_app_notifications\s+enable row level security;/);
    expect(migration).toContain("revoke all on table public.in_app_notifications");
    expect(migration).toContain("grant select");
    expect(migration).toContain("grant insert");
    expect(migration).toContain("grant update (read_at)");
    // select own rows; feedback_new additionally requires is_admin()
    expect(migration).toContain("in_app_notifications_select_own");
    expect(migration).toContain("user_id = (select auth.uid())");
    expect(migration).toContain("kind = 'feedback_new'");
    expect(migration).toContain("(select public.is_admin())");
    // insert own task_deadline only (no feedback_new client insert)
    expect(migration).toContain("in_app_notifications_insert_own");
    expect(migration).toContain("kind = 'task_deadline'");
    // update own only (read_at grant)
    expect(migration).toContain("in_app_notifications_update_own");
    // no delete policy/grant
    expect(migration).toContain("No client DELETE grant or policy.");
    expect(migration).not.toContain("grant delete");
    expect(migration).not.toContain("for delete");
  });

  it("cross-user access blocked by RLS/trigger (owner checks)", () => {
    // RLS requires owner
    expect(migration).toContain("user_id = (select auth.uid())");
    // trigger blocks cross-user insert
    expect(migration).toContain("Unauthorized notification owner");
    expect(migration).toContain("new.user_id is distinct from auth.uid()");
    // task must belong to same owner
    expect(migration).toContain("t.user_id = new.user_id");
  });

  it("duplicate prevention: unique (user_id,kind,dedupe_key) + on conflict do nothing", () => {
    expect(migration).toContain("unique (user_id, kind, dedupe_key)");
    expect(migration).toContain("on conflict (user_id, kind, dedupe_key)");
    expect(migration).toContain("do nothing");
  });

  it("task_deadline trigger: validates ownership/task/deadline, canonicalizes content, UTC dedupe key", () => {
    expect(migration).toContain("validate_task_deadline_notification");
    expect(migration).toContain("before insert on public.in_app_notifications");
    expect(migration).toContain("if new.kind <> 'task_deadline' then");
    expect(migration).toContain("t.status in ('pending', 'in_progress')");
    expect(migration).toContain("t.due_date is not null");
    // timezone resolution + invalid timezone fallback
    expect(migration).toContain("from public.user_preferences p");
    expect(migration).toContain("coalesce(");
    expect(migration).toContain("'Asia/Jakarta'");
    expect(migration).toContain("pg_catalog.pg_timezone_names");
    // end-of-day default + deadline exceeded check
    expect(migration).toContain("coalesce(v_task.due_time, time '23:59')");
    expect(migration).toContain("at time zone v_timezone");
    expect(migration).toContain("if v_deadline >= now() then");
    // canonical content
    expect(migration).toContain("new.title := 'Tugas melewati deadline'");
    expect(migration).toContain("Tugas \"' || left(v_task.title, 900)");
    expect(migration).toContain("telah melewati deadline.'");
    expect(migration).toContain("new.url := '/tasks/' || v_task.id::text");
    // UTC dedupe key format
    expect(migration).toContain("to_char(");
    expect(migration).toContain("v_deadline at time zone 'UTC'");
    expect(migration).toContain("YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"");
  });

  it("admin feedback trigger: every new feedback -> notification for all admins; dedupe by feedback id", () => {
    expect(migration).toContain("notify_admins_new_feedback");
    expect(migration).toContain("feedback_notify_admins_in_app");
    expect(migration).toContain("after insert on public.feedback");
    expect(migration).toContain("p.role = 'admin'");
    expect(migration).toContain("'feedback_new'");
    expect(migration).toContain("'Feedback baru'");
    expect(migration).toContain("'Ada feedback baru dari pengguna.'");
    expect(migration).toContain("'/admin/feedback?focus='");
    expect(migration).toContain("new.id::text");
    expect(migration).toContain("on conflict (user_id, kind, dedupe_key)");
  });
});

describe("backend sync route aligns with hardened migration", () => {
  const syncRoute = readFileSync(
    path.join(process.cwd(), "src", "app", "api", "notifications", "in-app", "sync", "route.ts"),
    "utf8",
  );

  it("uses authenticated session, owner scope, and ignoreDuplicates insert", () => {
    expect(syncRoute).toContain("getCurrentUser");
    expect(syncRoute).toContain("createClient");
    expect(syncRoute).toContain('.eq("user_id", user.id)');
    expect(syncRoute).toContain('.in("status", ["pending", "in_progress"])');
    expect(syncRoute).toContain("collectOverdueTaskNotifications");
    expect(syncRoute).toContain("user_id: user.id");
    expect(syncRoute).toContain('onConflict: "user_id,kind,dedupe_key"');
    expect(syncRoute).toContain("ignoreDuplicates: true");
    // no service-role / no completed scan
    expect(syncRoute).not.toContain("service_role");
    expect(syncRoute).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(syncRoute).not.toContain('"completed"');
  });
});
