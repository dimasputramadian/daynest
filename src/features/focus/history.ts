// Pure focus-history filtering + totals (no server-only; usable in client + tests).
import { todayInTimeZone, isValidTimeZone } from "@/features/tasks/time";
import type { FocusHistorySummary, FocusSession, FocusMode } from "@/features/focus/types";

export type FocusHistoryFilters = { fromDate?: string | null; toDate?: string | null; mode?: FocusMode | null; timezone: string };

/** Local calendar day (YYYY-MM-DD) in `tz` for a started_at instant. */
export function localDayOf(iso: string, tz: string): string {
  return todayInTimeZone(isValidTimeZone(tz) ? tz : "Asia/Jakarta", new Date(iso));
}

export function applyHistoryFilters(sessions: readonly FocusSession[], filters: FocusHistoryFilters): FocusSession[] {
  return sessions.filter((s) => {
    const day = localDayOf(s.started_at, filters.timezone);
    if (filters.fromDate && day < filters.fromDate) return false;
    if (filters.toDate && day > filters.toDate) return false;
    if (filters.mode && s.mode !== filters.mode) return false;
    return true;
  });
}

export function summarizeFocus(sessions: readonly FocusSession[]): FocusHistorySummary {
  let totalFocusSeconds = 0;
  let completedFocusSessions = 0;
  for (const s of sessions) {
    if (s.session_type !== "focus") continue; // breaks don't count as focus time
    if (s.status === "completed") completedFocusSessions += 1;
    if (s.status === "completed" || s.status === "stopped" || s.status === "skipped") totalFocusSeconds += s.actual_duration_seconds;
  }
  return { totalFocusSeconds, completedFocusSessions, totalSessions: sessions.length };
}
