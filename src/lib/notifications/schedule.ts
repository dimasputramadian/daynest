// Pure scheduling helpers for Daynest v1.1 push notifications.
// No I/O. All wall-clock conversions are done with Intl + per-user IANA timezones.

export const DEFAULT_TIMEZONE = "Asia/Jakarta";
export const DEFAULT_REMINDER_TIME = "08:00";

/** Date-only tasks (no due_time) remind at the end of the due day, local time. */
export const DATE_ONLY_DUE_TIME = "23:59";

/**
 * Web Push task deadline reminders fire before the deadline, never at/after it.
 * `5h` covers the window from 5h before until 1h before; `1h` covers the last
 * hour. A reminder whose window has closed is never sent, including on retry.
 */
export const TASK_REMINDER_LEAD_MS = {
  "5h": 5 * 60 * 60 * 1000,
  "1h": 60 * 60 * 1000,
} as const;

export type TaskReminderInterval = keyof typeof TASK_REMINDER_LEAD_MS;

/** Ordered by lead time (largest first); each window ends when the next begins. */
export const TASK_REMINDER_INTERVALS: readonly TaskReminderInterval[] = ["5h", "1h"];

export const TASK_REMINDER_LABEL: Record<TaskReminderInterval, string> = {
  "5h": "5 jam",
  "1h": "1 jam",
};

export interface TaskReminderWindow {
  interval: TaskReminderInterval;
  /** First instant the reminder may be sent (dueAt - lead time). */
  sendAtMs: number;
  /** Exclusive end of the window: next reminder start, or the deadline itself. */
  expiresAtMs: number;
  /**
   * When true, a task created after `sendAtMs` may still receive this reminder
   * on the next cron check (used for the final 1h reminder).
   */
  allowLateCreation: boolean;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export type TaskDeadlineInput = {
  id: string;
  title?: string | null;
  status: string;
  due_date: string | null;
  due_time: string | null;
};

export type NotificationKind = "task_deadline" | "daily_planning";

export interface WebPushPayload {
  title: string;
  body: string;
  /** Same-origin relative URL opened on notification click. */
  url: string;
  kind: NotificationKind;
  tag: string;
  taskId?: string;
  timestamp: number;
}

export function safeTimeZone(value: string | null | undefined, fallback = DEFAULT_TIMEZONE): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 64) return fallback;
  try {
    new Intl.DateTimeFormat("en", { timeZone: trimmed });
    return trimmed;
  } catch {
    return fallback;
  }
}

export function isValidReminderTime(value: string): boolean {
  return TIME_RE.test(value);
}

export function normalizeReminderTime(value: string | null | undefined, fallback = DEFAULT_REMINDER_TIME): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  // Postgres `time` returns HH:mm:ss; accept + trim seconds. Strict HH:mm otherwise.
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d{1,6})?)?$/.exec(trimmed);
  if (!match) return fallback;
  return `${match[1]}:${match[2]}`;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function partsInTimeZone(date: Date, timeZone: string) {
  const dtf = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = dtf.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  let hour = Number(get("hour"));
  if (hour === 24) hour = 0; // some environments emit 24 for midnight
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour,
    minute: Number(get("minute")),
    second: Number(get("second")),
  };
}

/** `YYYY-MM-DD` for `date` in `timeZone`. */
export function localDateInTimeZone(timeZone: string, date: Date = new Date()): string {
  const p = partsInTimeZone(date, safeTimeZone(timeZone));
  return `${String(p.year).padStart(4, "0")}-${pad(p.month)}-${pad(p.day)}`;
}

/** `HH:mm` for `date` in `timeZone`. */
export function localTimeInTimeZone(timeZone: string, date: Date = new Date()): string {
  const p = partsInTimeZone(date, safeTimeZone(timeZone));
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

function timezoneOffsetMs(timeZone: string, at: Date): number {
  const p = partsInTimeZone(at, timeZone);
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUTC - Math.floor(at.getTime() / 1000) * 1000;
}

/**
 * Convert a local wall-clock date + `HH:mm` in `timeZone` to a UTC epoch ms.
 * DST-safe: probes offsets at the guessed instant, then re-resolves once.
 * Returns `null` for invalid date/time input. Never throws on unknown zones
 * (caller should `safeTimeZone`); unknown zones fall back to UTC-less guess.
 */
export function zonedTimeToUtc(dateOnly: string, timeHm: string, timeZone: string): number | null {
  if (!DATE_RE.test(dateOnly)) return null;
  if (!TIME_RE.test(timeHm)) return null;

  const [y, mo, d] = dateOnly.split("-").map(Number);
  const [hh, mm] = timeHm.split(":").map(Number);
  const utcGuess = Date.UTC(y, mo - 1, d, hh, mm, 0);
  // Reject impossible calendar dates (Date.UTC would silently roll over).
  const check = new Date(utcGuess);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;

  const tz = safeTimeZone(timeZone, "UTC");
  const offset = timezoneOffsetMs(tz, new Date(utcGuess));
  let utcMs = utcGuess - offset;
  const offset2 = timezoneOffsetMs(tz, new Date(utcMs));
  if (offset2 !== offset) utcMs = utcGuess - offset2;
  return utcMs;
}

function normalizeDueTime(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  return normalizeReminderTime(value, DATE_ONLY_DUE_TIME);
}

/**
 * Deadline instant (UTC epoch ms) for a task, evaluated in the owner's timezone.
 * - `due_date` required; incomplete checks happen at the caller.
 * - `due_time` (local `HH:mm`, seconds tolerated) when present.
 * - Date-only / blank due_time tasks fall back to `DATE_ONLY_DUE_TIME` (23:59) local on the due date,
 *   matching migration 0008 (`coalesce(v_task.due_time, time '23:59')`).
 * Returns `null` when no valid `due_date`.
 */
export function taskDeadlineAtUtcMs(task: TaskDeadlineInput, timeZone: string): number | null {
  if (!task.due_date || !DATE_RE.test(task.due_date)) return null;
  const dueTime = normalizeDueTime(task.due_time) ?? DATE_ONLY_DUE_TIME;
  return zonedTimeToUtc(task.due_date, dueTime, safeTimeZone(timeZone));
}

/** Stable dedupe key per task + deadline occurrence + reminder interval. */
export function taskDeadlineDedupeKey(
  task: TaskDeadlineInput,
  timeZone: string,
  interval: TaskReminderInterval,
): string {
  const atMs = taskDeadlineAtUtcMs(task, timeZone);
  const occurrence = atMs === null ? `date:${task.due_date ?? ""}` : new Date(atMs).toISOString();
  return `${task.id}:${occurrence}:${interval}`;
}

/**
 * Reminder windows for a task deadline, in owner-local timezone.
 * Returns an empty list when the task has no valid deadline.
 */
export function taskReminderWindows(task: TaskDeadlineInput, timeZone: string): TaskReminderWindow[] {
  const dueAtMs = taskDeadlineAtUtcMs(task, timeZone);
  if (dueAtMs === null) return [];
  return TASK_REMINDER_INTERVALS.map((interval, index) => {
    const next = TASK_REMINDER_INTERVALS[index + 1];
    return {
      interval,
      sendAtMs: dueAtMs - TASK_REMINDER_LEAD_MS[interval],
      // The deadline itself is the exclusive end of the last window, so nothing
      // is ever pushed at/after the deadline (the in-app center handles that).
      expiresAtMs: next ? dueAtMs - TASK_REMINDER_LEAD_MS[next] : dueAtMs,
      // A 5h reminder is stale if the task did not exist 5h before the deadline;
      // the final 1h reminder may still reach tasks created within the last hour.
      allowLateCreation: next === undefined,
    };
  });
}

/**
 * A reminder window is eligible when `now` is inside it. The first (5h) window
 * also requires the task to have existed when it opened, so a task created
 * later does not receive a stale "5 hours left" push; the final (1h) window
 * accepts late-created tasks from their creation instant until the deadline.
 */
export function isTaskReminderDue(
  window: TaskReminderWindow,
  nowMs: number,
  taskCreatedAtMs?: number | null,
): boolean {
  const createdAtMs =
    typeof taskCreatedAtMs === "number" && Number.isFinite(taskCreatedAtMs) ? taskCreatedAtMs : null;
  if (!window.allowLateCreation && createdAtMs !== null && createdAtMs > window.sendAtMs) return false;
  const eligibleFromMs =
    window.allowLateCreation && createdAtMs !== null
      ? Math.max(window.sendAtMs, createdAtMs)
      : window.sendAtMs;
  return nowMs >= eligibleFromMs && nowMs < window.expiresAtMs;
}

export function dailyPlanningDedupeKey(timeZone: string, now: Date = new Date()): string {
  return `daily_planning:${localDateInTimeZone(safeTimeZone(timeZone), now)}`;
}

/** Daily planning reminder fires when local time in `timeZone` equals `reminderTime`. */
export function isDailyPlanningDue(timeZone: string, reminderTime: string, now: Date = new Date()): boolean {
  const reminder = normalizeReminderTime(reminderTime, DEFAULT_REMINDER_TIME);
  return localTimeInTimeZone(safeTimeZone(timeZone), now) === reminder;
}

export function truncate(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}
