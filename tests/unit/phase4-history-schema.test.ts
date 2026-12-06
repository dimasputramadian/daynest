import { describe, it, expect } from "vitest";
import { recordFocusSessionSchema, sessionStatusSchema, startFocusSessionSchema, timerSoundPrefsSchema, customDurationSchema } from "@/features/focus/schema";
import { applyHistoryFilters, localDayOf, summarizeFocus, type FocusHistoryFilters } from "@/features/focus/history";
import type { FocusSession } from "@/features/focus/types";

const id = "11111111-1111-4111-8111-111111111111";
const taskId = "22222222-2222-4222-8222-222222222222";

describe("Phase 4 — session schema validation", () => {
  it("recordFocusSessionSchema: finished only, durations >=0, ended>=start handled in action", () => {
    const base = { id, mode: "pomodoro", session_type: "focus", planned_duration_seconds: 1500, actual_duration_seconds: 1500, started_at: "2026-12-05T03:00:00Z", ended_at: "2026-12-05T03:25:00Z", status: "completed", task_id: taskId, task_title: "T" };
    expect(recordFocusSessionSchema.safeParse(base).success).toBe(true);
    expect(recordFocusSessionSchema.safeParse({ ...base, status: "active" }).success).toBe(false); // no active in record
    expect(recordFocusSessionSchema.safeParse({ ...base, status: "paused" }).success).toBe(false);
    expect(recordFocusSessionSchema.safeParse({ ...base, status: "skipped" }).success).toBe(true);
    expect(recordFocusSessionSchema.safeParse({ ...base, status: "stopped" }).success).toBe(true);
    expect(recordFocusSessionSchema.safeParse({ ...base, actual_duration_seconds: -1 }).success).toBe(false);
    expect(recordFocusSessionSchema.safeParse({ ...base, mode: "nope" }).success).toBe(false);
    expect(recordFocusSessionSchema.safeParse({ ...base, session_type: "nope" }).success).toBe(false);
    expect(recordFocusSessionSchema.safeParse({ ...base, id: "nope" }).success).toBe(false);
    expect(recordFocusSessionSchema.safeParse({ ...base, task_id: "nope" }).success).toBe(false);
    // task nullable
    expect(recordFocusSessionSchema.safeParse({ ...base, task_id: null }).success).toBe(true);
  });

  it("sessionStatusSchema values", () => {
    for (const s of ["active", "paused", "completed", "stopped", "skipped", "cancelled"]) expect(sessionStatusSchema.safeParse(s).success).toBe(true);
    expect(sessionStatusSchema.safeParse("nope").success).toBe(false);
  });

  it("startFocusSessionSchema", () => {
    expect(startFocusSessionSchema.safeParse({ id, mode: "custom", session_type: "focus", planned_duration_seconds: 1500, started_at: "2026-12-05T03:00:00Z" }).success).toBe(true);
    expect(startFocusSessionSchema.safeParse({ id: "nope", mode: "custom", started_at: "x" }).success).toBe(false);
  });

  it("custom duration + sound prefs", () => {
    expect(customDurationSchema.safeParse(60).success).toBe(true);
    expect(customDurationSchema.safeParse(180 * 60).success).toBe(true);
    expect(customDurationSchema.safeParse(59).success).toBe(false);
    expect(customDurationSchema.safeParse(180 * 60 + 1).success).toBe(false);
    expect(timerSoundPrefsSchema.safeParse({ enabled: true, volume: 0.5 }).success).toBe(true);
    expect(timerSoundPrefsSchema.safeParse({ enabled: true, volume: 1.5 }).success).toBe(false);
  });
});

// ---- history ----
function sess(p: Partial<FocusSession>): FocusSession {
  return { id: p.id ?? "s", user_id: "u", task_id: null, task_title: null, mode: "pomodoro", session_type: "focus", planned_duration_seconds: 1500, actual_duration_seconds: 1500, started_at: p.started_at ?? "2026-12-05T03:00:00Z", ended_at: null, status: p.status ?? "completed", created_at: "x", updated_at: "x", ...p };
}

describe("Phase 4 — history filters + totals (no dummy)", () => {
  const tz = "Asia/Jakarta";
  const sessions: FocusSession[] = [
    sess({ id: "a", started_at: "2026-12-05T03:00:00Z", actual_duration_seconds: 1500, session_type: "focus", status: "completed", mode: "pomodoro" }), // local 2026-12-05 10:00 Jakarta
    sess({ id: "b", started_at: "2026-12-04T20:00:00Z", actual_duration_seconds: 300, session_type: "short_break", status: "completed", mode: "pomodoro" }), // local 2026-12-05 03:00 Jakarta
    sess({ id: "c", started_at: "2026-12-03T03:00:00Z", actual_duration_seconds: 600, session_type: "focus", status: "stopped", mode: "custom" }),
    sess({ id: "d", started_at: "2026-12-05T03:00:00Z", actual_duration_seconds: 120, session_type: "focus", status: "completed", mode: "stopwatch" }),
  ];

  it("localDayOf respects timezone", () => {
    expect(localDayOf("2026-12-05T03:00:00Z", tz)).toBe("2026-12-05"); // 10:00 Jakarta
    expect(localDayOf("2026-12-05T23:00:00Z", tz)).toBe("2026-12-06"); // next day Jakarta
  });

  it("applyHistoryFilters date + mode", () => {
    const filters: FocusHistoryFilters = { timezone: tz, fromDate: "2026-12-05", toDate: "2026-12-05", mode: null };
    const ids = applyHistoryFilters(sessions, filters).map((s) => s.id).sort();
    expect(ids).toEqual(["a", "b", "d"]); // all on local 2026-12-05
    expect(applyHistoryFilters(sessions, { timezone: tz, fromDate: null, toDate: null, mode: "stopwatch" }).map((s) => s.id)).toEqual(["d"]);
  });

  it("summarizeFocus: total waktu fokus excludes breaks; completed focus count", () => {
    const sum = summarizeFocus(sessions);
    // focus only: a1500 + c600 + d120 = 2220; break b300 excluded
    expect(sum.totalFocusSeconds).toBe(2220);
    expect(sum.completedFocusSessions).toBe(2); // a + d completed focus; c stopped not completed; b break
    expect(sum.totalSessions).toBe(4);
  });
});
