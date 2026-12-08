// In-app notification center: shared types + pure logic.
// Separate from Web Push (src/lib/notifications/process-notifications.ts); nothing here
// touches the existing push pipeline. No I/O.

import { taskDeadlineAtUtcMs } from "@/lib/notifications/schedule";
import type { InAppNotificationKind } from "@/types/database";

export type { InAppNotificationKind };

export const IN_APP_NOTIFICATION_KINDS = ["task_deadline", "feedback_new"] as const;

export function isInAppNotificationKind(value: unknown): value is InAppNotificationKind {
  return typeof value === "string" && (IN_APP_NOTIFICATION_KINDS as readonly string[]).includes(value);
}

/** Client-rendered notification row (owner-only; no secrets). */
export interface InAppNotification {
  id: string;
  kind: InAppNotificationKind;
  title: string;
  message: string;
  url: string;
  entity_id: string;
  read_at: string | null;
  created_at: string;
}

/** Row to insert; `user_id` + `id` + `created_at` are filled by caller / DB. */
export interface InAppNotificationInsert {
  kind: InAppNotificationKind;
  title: string;
  message: string;
  url: string;
  entity_id: string;
  dedupe_key: string;
}

/** Incomplete task shape scanned for overdue deadlines. */
export interface OverdueTaskCandidate {
  id: string;
  title: string | null;
  status: string;
  due_date: string | null;
  due_time: string | null;
}

export const TASK_NOTIFICATION_TITLE = "Tugas melewati deadline";

/** Canonical Indonesian message, aligned with migration 0008 trigger. */
export function taskOverdueMessage(taskTitle: string | null | undefined): string {
  const name = (taskTitle ?? "").trim() || "Tugas";
  // Match DB: left(title, 900) and quotes around the task name.
  const clipped = name.length > 900 ? name.slice(0, 900) : name;
  return `Tugas "${clipped}" telah melewati deadline.`;
}

export function taskNotificationUrl(taskId: string): string {
  // Migration constrains url to '/tasks/' || entity_id::text (UUID).
  return `/tasks/${taskId}`;
}

/**
 * Stable UTC occurrence identifier, aligned with migration 0008:
 *   task_id + ':' + to_char(deadline at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
 * JS Date#toISOString() uses the same millisecond UTC format.
 */
export function taskDeadlineDedupeKey(taskId: string, dueAtMs: number): string {
  return `${taskId}:${new Date(dueAtMs).toISOString()}`;
}

/**
 * Build an in-app notification for an overdue incomplete task, or `null` when:
 * - task is completed (never notify for completed tasks)
 * - no valid `due_date`
 * - deadline (due_date + due_time, or end-of-day 23:59 for date-only; owner's timezone) has not passed
 *
 * Matches migration 0008 hardened trigger semantics:
 * - deadline exceeded means `deadline < now` (not <=)
 * - canonical title/message/url
 * - dedupe_key = task id + deadline UTC ISO (millisecond)
 * Duplicate inserts collide on unique (user_id, kind, dedupe_key) and are ignored.
 */
export function overdueTaskNotification(
  task: OverdueTaskCandidate,
  timeZone: string,
  nowMs: number = Date.now(),
): InAppNotificationInsert | null {
  if (!task.id) return null;
  if (task.status === "completed") return null; // never create notifications for completed tasks
  if (task.status !== "pending" && task.status !== "in_progress") return null;

  const dueAtMs = taskDeadlineAtUtcMs(
    { id: task.id, title: task.title, status: task.status, due_date: task.due_date, due_time: task.due_time },
    timeZone,
  );
  // Migration skips when deadline >= now(); notify only after the deadline is exceeded.
  if (dueAtMs === null || dueAtMs >= nowMs) return null;

  return {
    kind: "task_deadline",
    title: TASK_NOTIFICATION_TITLE,
    message: taskOverdueMessage(task.title),
    url: taskNotificationUrl(task.id),
    entity_id: task.id,
    dedupe_key: taskDeadlineDedupeKey(task.id, dueAtMs),
  };
}

/** Scan incomplete tasks; return insert rows for every task whose deadline has passed. */
export function collectOverdueTaskNotifications(
  tasks: readonly OverdueTaskCandidate[],
  timeZone: string,
  nowMs: number = Date.now(),
): InAppNotificationInsert[] {
  const rows: InAppNotificationInsert[] = [];
  for (const task of tasks) {
    const row = overdueTaskNotification(task, timeZone, nowMs);
    if (row) rows.push(row);
  }
  return rows;
}

/** Only same-origin internal paths may be navigated to from a notification. */
export function safeInternalPath(url: string | null | undefined, fallback = "/today"): string {
  if (typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("://")) return fallback;
  if (trimmed.includes("\\")) return fallback;
  return trimmed;
}

export function inAppNotificationFallbackUrl(kind: InAppNotificationKind): string {
  return kind === "feedback_new" ? "/admin/feedback" : "/tasks";
}

// ---------- Feedback (admin) ----------

export function feedbackNotificationDedupeKey(feedbackId: string): string {
  return feedbackId;
}

export function feedbackNotificationUrl(feedbackId: string): string {
  const id = encodeURIComponent(feedbackId);
  return `/admin/feedback?focus=${id}#feedback-${id}`;
}

export const FEEDBACK_NOTIFICATION_TITLE = "Feedback baru";
export const FEEDBACK_NOTIFICATION_MESSAGE = "Ada feedback baru dari pengguna.";
