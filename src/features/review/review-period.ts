// Timezone-aware period math for Productivity Review. No external tz dependency.
// Builds on src/features/tasks/time.ts (Intl). All local dates are `YYYY-MM-DD`.
import { addDays, todayInTimeZone } from "@/features/tasks/time";

export type ReviewPeriod = "today" | "this_week" | "last_week" | "this_month";

export const REVIEW_PERIODS: readonly ReviewPeriod[] = ["today", "this_week", "last_week", "this_month"];

export const PERIOD_LABEL: Record<ReviewPeriod, string> = {
  today: "Hari ini",
  this_week: "Minggu ini",
  last_week: "Minggu lalu",
  this_month: "Bulan ini",
};

export interface PeriodRange {
  period: ReviewPeriod;
  offset: number;
  /** inclusive local start `YYYY-MM-DD` */
  start: string;
  /** inclusive local end `YYYY-MM-DD` */
  end: string;
  /** every local date in [start,end] */
  days: string[];
  /** UTC instants bounding [start,end] in `tz`, with ±1 day safety buffer for precise JS filtering */
  utcStartBuffer: string;
  utcEndBuffer: string;
}

export function parsePeriod(value: string | null | undefined): ReviewPeriod {
  return REVIEW_PERIODS.includes(value as ReviewPeriod) ? (value as ReviewPeriod) : "this_week";
}

export function parseOffset(value: string | null | undefined): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-3650, Math.min(3650, Math.trunc(n)));
}

export function dayOfWeek(localDate: string): number {
  // localDate `YYYY-MM-DD`; evaluate weekday in UTC to avoid server-tz influence
  return new Date(`${localDate}T00:00:00Z`).getUTCDay(); // 0 Sun .. 6 Sat
}

/** Monday start (PRD/DESIGN weekly review Minggu Senin–Minggu). */
export function mondayOf(localDate: string): string {
  const diff = (dayOfWeek(localDate) + 6) % 7; // days since Monday
  return addDays(localDate, -diff);
}

function firstOfMonth(localDate: string): string {
  return `${localDate.slice(0, 7)}-01`;
}

function addMonths(localDate: string, months: number): string {
  const [y, m] = localDate.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${String(ny).padStart(4, "0")}-${String(nm).padStart(2, "0")}-01`;
}

function lastDayOfMonth(localDate: string): string {
  const first = firstOfMonth(localDate);
  const next = addMonths(first, 1);
  return addDays(next, -1);
}

function listDays(start: string, end: string): string[] {
  const days: string[] = [];
  let cur = start;
  // safety cap
  for (let i = 0; i < 400 && cur <= end; i++) {
    days.push(cur);
    cur = addDays(cur, 1);
  }
  return days;
}

/** Local `YYYY-MM-DD` for an instant in `tz`. */
export function localDateOf(ts: string | Date, tz: string): string {
  const d = typeof ts === "string" ? new Date(ts) : ts;
  return todayInTimeZone(tz, d);
}

export function rangeFor(period: ReviewPeriod, offset: number, todayLocal: string): PeriodRange {
  let start: string;
  let end: string;

  if (period === "today") {
    start = addDays(todayLocal, offset);
    end = start;
  } else if (period === "this_week") {
    const base = mondayOf(todayLocal);
    start = addDays(base, offset * 7);
    end = addDays(start, 6);
  } else if (period === "last_week") {
    const base = addDays(mondayOf(todayLocal), -7);
    start = addDays(base, offset * 7);
    end = addDays(start, 6);
  } else {
    // this_month
    const base = addMonths(firstOfMonth(todayLocal), offset);
    start = base;
    end = lastDayOfMonth(base);
  }

  // UTC buffer: timezones range UTC-12..UTC+14; ±1 day is safe; precise filter in JS.
  const utcStartBuffer = new Date(`${addDays(start, -1)}T00:00:00Z`).toISOString();
  const utcEndBuffer = new Date(`${addDays(end, 1)}T23:59:59.999Z`).toISOString();

  return { period, offset, start, end, days: listDays(start, end), utcStartBuffer, utcEndBuffer };
}

export function rangeForToday(period: ReviewPeriod, offset: number, tz: string, now: Date = new Date()): PeriodRange {
  return rangeFor(period, offset, todayInTimeZone(tz, now));
}
