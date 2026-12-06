// Pure calendar helpers (no Date timezone pitfalls; all date-only math in UTC).

export const WEEKDAY_LABELS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]; // Monday first
export const MONTH_LABELS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export type CalendarCell = {
  date: string; // YYYY-MM-DD
  day: number;
  inMonth: boolean;
  isToday: boolean;
  weekday: number; // 0=Mon..6=Sun
};

export function isDateOnly(value: string | null | undefined): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function ymd(year: number, month1to12: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month1to12).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseDateOnly(date: string): { year: number; month: number; day: number } {
  const [y = "1970", m = "01", d = "01"] = date.split("-");
  return { year: Number(y), month: Number(m), day: Number(d) };
}

export function monthKeyOf(date: string): string {
  return date.slice(0, 7); // YYYY-MM
}

export function parseMonthKey(key: string): { year: number; month: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

/** Days in month (1-based month). */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Weekday Monday-first (0=Mon..6=Sun). */
export function weekdayMondayFirst(date: string): number {
  const { year, month, day } = parseDateOnly(date);
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun
  return (jsDay + 6) % 7;
}

/** Add N days to a date-only string. */
export function addDaysDateOnly(date: string, days: number): string {
  const { year, month, day } = parseDateOnly(date);
  const d = new Date(Date.UTC(year, month - 1, day));
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** First day (Monday) of the week containing date. */
export function startOfWeekMonday(date: string): string {
  return addDaysDateOnly(date, -weekdayMondayFirst(date));
}

/**
 * Build a Monday-first month grid covering full weeks; cells outside the month flagged inMonth=false.
 * `today` (YYYY-MM-DD in user tz) used to mark today.
 */
export function buildMonthGrid(year: number, month: number, today: string): CalendarCell[] {
  const first = ymd(year, month, 1);
  const start = startOfWeekMonday(first);
  const totalDays = daysInMonth(year, month);
  const last = ymd(year, month, totalDays);
  const end = addDaysDateOnly(startOfWeekMonday(last), 6);

  const cells: CalendarCell[] = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 100) {
    const p = parseDateOnly(cursor);
    cells.push({
      date: cursor,
      day: p.day,
      inMonth: p.year === year && p.month === month,
      isToday: cursor === today,
      weekday: weekdayMondayFirst(cursor),
    });
    cursor = addDaysDateOnly(cursor, 1);
    guard++;
  }
  return cells;
}

/** Prev month key. */
export function prevMonthKey(year: number, month: number): { year: number; month: number } {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}
export function nextMonthKey(year: number, month: number): { year: number; month: number } {
  return month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
}

export type CalendarTaskLike = {
  id: string;
  planned_date: string | null;
  due_date: string | null;
  status: string;
};

/** Tasks touching a given date: planned on date OR due on date. */
export function tasksOnDate<T extends CalendarTaskLike>(tasks: readonly T[], date: string): T[] {
  return tasks.filter((t) => t.planned_date === date || t.due_date === date);
}

export type CalendarIndicators = {
  hasPlanned: boolean;
  hasDeadline: boolean;
};

export function indicatorsForDate<T extends CalendarTaskLike>(tasks: readonly T[], date: string): CalendarIndicators {
  let hasPlanned = false;
  let hasDeadline = false;
  for (const t of tasks) {
    if (t.planned_date === date) hasPlanned = true;
    if (t.due_date === date) hasDeadline = true;
  }
  return { hasPlanned, hasDeadline };
}
