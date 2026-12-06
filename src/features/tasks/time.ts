// Timezone-aware helpers. No external tz dependency; uses Intl.
// Dates are stored as ISO `YYYY-MM-DD`; instants as UTC timestamps.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateOnly(value: string | null | undefined): value is string {
  return typeof value === "string" && DATE_RE.test(value);
}

/** Components of `date` as seen in `timeZone`. */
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
export function todayInTimeZone(timeZone: string, date: Date = new Date()): string {
  const p = partsInTimeZone(date, timeZone);
  return `${String(p.year).padStart(4, "0")}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** `HH:mm` for `date` in `timeZone`. */
export function currentTimeInTimeZone(timeZone: string, date: Date = new Date()): string {
  const p = partsInTimeZone(date, timeZone);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function addDays(dateOnly: string, days: number): string {
  const d = new Date(`${dateOnly}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Compare ISO date-only strings lexicographically (safe for `YYYY-MM-DD`). */
export function compareDateOnly(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export type OverdueInput = {
  status: string;
  due_date: string | null;
  due_time: string | null;
};

/**
 * Overdue is a derived condition, not a DB status.
 * A not-completed task is overdue when its deadline (end of due day, or due_time on due day)
 * is strictly before now, evaluated in `timeZone`.
 */
export function isOverdue(task: OverdueInput, timeZone: string, now: Date = new Date()): boolean {
  if (task.status === "completed") return false;
  if (!isDateOnly(task.due_date)) return false;

  const today = todayInTimeZone(timeZone, now);
  const cmp = compareDateOnly(task.due_date, today);
  if (cmp < 0) return true;
  if (cmp > 0) return false;

  // due today: overdue only if a due_time exists and has passed
  if (task.due_time) {
    const nowTime = currentTimeInTimeZone(timeZone, now);
    const due = normalizeTime(task.due_time);
    return due < nowTime;
  }
  return false;
}

function normalizeTime(t: string): string {
  const [h = "00", m = "00"] = t.split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

export type InboxInput = { status: string; planned_date: string | null };

/** Inbox: not-completed tasks with no planned date. */
export function isInboxTask(task: InboxInput): boolean {
  return task.status !== "completed" && !task.planned_date;
}

export type UpcomingInput = { status: string; planned_date: string | null; due_date: string | null };

/**
 * Upcoming: not-completed tasks scheduled for today or later
 * (planned date, or a future deadline when no planned date is set).
 */
export function isUpcomingTask(task: UpcomingInput, today: string): boolean {
  if (task.status === "completed") return false;
  if (isDateOnly(task.planned_date)) return compareDateOnly(task.planned_date, today) >= 0;
  if (!task.planned_date && isDateOnly(task.due_date)) return compareDateOnly(task.due_date, today) >= 0;
  return false;
}

/** Today's tasks: not-completed tasks planned for today or due today. */
export function isTodayTask(task: UpcomingInput, today: string): boolean {
  if (task.status === "completed") return false;
  if (isDateOnly(task.planned_date) && compareDateOnly(task.planned_date, today) === 0) return true;
  if (isDateOnly(task.due_date) && compareDateOnly(task.due_date, today) === 0) return true;
  return false;
}
