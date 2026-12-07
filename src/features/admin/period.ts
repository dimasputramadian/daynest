// Admin period filtering. Pure. Uses Intl via tasks/time. No external tz lib.
import { addDays, compareDateOnly, currentTimeInTimeZone, todayInTimeZone } from "@/features/tasks/time";

export type AdminPeriod = "today" | "7d" | "30d";
export const ADMIN_PERIODS: readonly AdminPeriod[] = ["today", "7d", "30d"];
export const ADMIN_PERIOD_LABEL: Record<AdminPeriod, string> = { today: "Hari ini", "7d": "7 hari terakhir", "30d": "30 hari terakhir" };

export function parseAdminPeriod(v: string | null | undefined): AdminPeriod {
  return ADMIN_PERIODS.includes(v as AdminPeriod) ? (v as AdminPeriod) : "7d";
}

/** UTC instant for local midnight `localDate` in `tz`. */
export function localMidnightToUtc(localDate: string, tz: string): Date {
  let guess = new Date(`${localDate}T00:00:00Z`).getTime();
  for (let i = 0; i < 5; i++) {
    const d = new Date(guess);
    const localDateBack = todayInTimeZone(tz, d);
    const [h, m] = currentTimeInTimeZone(tz, d).split(":").map(Number);
    const dayShift = compareDateOnly(localDateBack, localDate); // -1/0/1
    const adjust = dayShift * 86_400_000 + (h || 0) * 3_600_000 + (m || 0) * 60_000;
    guess -= adjust;
    if (adjust === 0) break;
  }
  return new Date(guess);
}

/** { from, to, days, tz } for an admin period. `to` is exclusive ~now. */
export function adminRange(period: AdminPeriod, tz: string, now: Date = new Date()): { from: Date; to: Date; days: number; tz: string; startLocal: string; endLocal: string } {
  const todayLocal = todayInTimeZone(tz, now);
  let startLocal: string;
  let days: number;
  if (period === "today") { startLocal = todayLocal; days = 1; }
  else if (period === "30d") { startLocal = addDays(todayLocal, -29); days = 30; }
  else { startLocal = addDays(todayLocal, -6); days = 7; }

  const from = localMidnightToUtc(startLocal, tz);
  const to = now;
  return { from, to, days, tz, startLocal, endLocal: todayLocal };
}
