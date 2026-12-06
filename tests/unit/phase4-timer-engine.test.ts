import { describe, it, expect } from "vitest";
import {
  applyExpiry, clampCustomSeconds, computeSnapshot, createIdleSession, normalizePomodoro, pauseSession, plannedSecondsFor,
  prepareNextPomodoro, remainingMs, restoreSession, resumeSession, startSession, stopSession, nextSessionType, formatClock,
  activeElapsedMs, SECOND,
} from "@/features/focus/timer-engine";
import { DEFAULT_POMODORO, type FocusSessionState } from "@/features/focus/types";

const T0 = 1_700_000_000_000;

function idle(mode: FocusSessionState["mode"] = "pomodoro", sessionType: FocusSessionState["sessionType"] = "focus", planned: number | null = 1500): FocusSessionState {
  return createIdleSession({ id: "s1", mode, sessionType, plannedDurationSeconds: planned, taskId: null, taskTitle: null });
}

describe("Phase 4 — timestamp-based countdown", () => {
  it("computes remaining from timestamps, not interval decrements", () => {
    const s = startSession(idle(), T0);
    expect(remainingMs(s, T0)).toBe(1500 * SECOND);
    expect(remainingMs(s, T0 + 5000)).toBe(1495 * SECOND);
    expect(remainingMs(s, T0 + 1500 * SECOND)).toBe(0);
    // big jump (background tab): recalc correctly, never negative
    expect(remainingMs(s, T0 + 10_000 * SECOND)).toBe(0);
  });

  it("snapshot progress + display", () => {
    const s = startSession(idle(), T0);
    const snap = computeSnapshot(s, T0 + 750 * SECOND);
    expect(snap.progress).toBeCloseTo(0.5, 5);
    expect(snap.displaySeconds).toBe(750);
    expect(snap.actualDurationSeconds).toBe(750);
  });
});

describe("Phase 4 — pause / resume excludes paused time", () => {
  it("pause freezes; resume continues; paused total not counted", () => {
    let s = startSession(idle(), T0);
    s = pauseSession(s, T0 + 60 * SECOND); // paused after 60s active
    expect(s.status).toBe("paused");
    expect(activeElapsedMs(s, T0 + 9999 * SECOND)).toBe(60 * SECOND); // paused time not counted
    // resume 100s later
    s = resumeSession(s, T0 + 160 * SECOND);
    expect(remainingMs(s, T0 + 160 * SECOND)).toBe(1440 * SECOND); // 1500-60
    expect(activeElapsedMs(s, T0 + 170 * SECOND)).toBe(70 * SECOND); // 60 + 10 after resume
  });

  it("paused snapshot stays frozen", () => {
    let s = startSession(idle(), T0);
    s = pauseSession(s, T0 + 30 * SECOND);
    const a = computeSnapshot(s, T0 + 1000 * SECOND);
    const b = computeSnapshot(s, T0 + 5000 * SECOND);
    expect(a.remainingMs).toBe(b.remainingMs);
    expect(a.displaySeconds).toBe(b.displaySeconds);
  });
});

describe("Phase 4 — background tab + restoration", () => {
  it("recalculates after tab hidden; completes exactly once", () => {
    const s = startSession(idle(), T0);
    // tab returns after full duration elapsed
    const now = T0 + 1500 * SECOND + 1234;
    const once = applyExpiry(s, now);
    expect(once.status).toBe("completed");
    const twice = applyExpiry(once, now + 9999);
    expect(twice.status).toBe("completed");
    expect(twice.completionEventAt).toBe(once.completionEventAt); // not re-stamped
  });

  it("restores running session; elapsed while away counted; expiry applied", () => {
    const persisted = startSession(idle(), T0);
    const restored = restoreSession(persisted, T0 + 100 * SECOND);
    expect(restored.status).toBe("running");
    expect(remainingMs(restored, T0 + 100 * SECOND)).toBe(1400 * SECOND);
    const expired = restoreSession(persisted, T0 + 5000 * SECOND);
    expect(expired.status).toBe("completed");
  });

  it("restores paused session without segmentStartedAt", () => {
    let s = startSession(idle(), T0);
    s = pauseSession(s, T0 + 45 * SECOND);
    const restored = restoreSession(s, T0 + 9999 * SECOND);
    expect(restored.status).toBe("paused");
    expect(restored.segmentStartedAt).toBeNull();
    expect(activeElapsedMs(restored, T0 + 9999 * SECOND)).toBe(45 * SECOND);
  });
});

describe("Phase 4 — stopwatch", () => {
  it("counts up; no expiry; no completion", () => {
    const s = startSession(idle("stopwatch", "focus", null), T0);
    const snap = computeSnapshot(s, T0 + 123 * SECOND);
    expect(snap.displaySeconds).toBe(123);
    expect(snap.isExpired).toBe(false);
    expect(applyExpiry(s, T0 + 999999 * SECOND).status).toBe("running"); // never completes
    expect(snap.plannedMs).toBeNull();
  });

  it("stop records actual elapsed", () => {
    let s = startSession(idle("stopwatch", "focus", null), T0);
    s = pauseSession(s, T0 + 30 * SECOND); s = resumeSession(s, T0 + 60 * SECOND);
    const stopped = stopSession(s, T0 + 75 * SECOND);
    expect(stopped.status).toBe("stopped");
    expect(computeSnapshot(stopped, T0 + 9999 * SECOND).actualDurationSeconds).toBe(45); // 30 + 15, pause excluded
  });
});

describe("Phase 4 — Pomodoro cycle", () => {
  it("defaults 25/5/15/4", () => {
    expect(DEFAULT_POMODORO).toEqual({ focusSeconds: 1500, shortBreakSeconds: 300, longBreakSeconds: 900, sessionsBeforeLongBreak: 4 });
    expect(plannedSecondsFor("pomodoro", "focus", DEFAULT_POMODORO, 0)).toBe(1500);
    expect(plannedSecondsFor("pomodoro", "short_break", DEFAULT_POMODORO, 0)).toBe(300);
    expect(plannedSecondsFor("pomodoro", "long_break", DEFAULT_POMODORO, 0)).toBe(900);
  });

  it("short break x3 then long break after 4th focus; break doesn't count as focus", () => {
    // after focus #1..#3 => short
    expect(nextSessionType("focus", 0, DEFAULT_POMODORO).sessionType).toBe("short_break");
    expect(nextSessionType("focus", 2, DEFAULT_POMODORO).sessionType).toBe("short_break");
    // after focus #4 => long
    const r = nextSessionType("focus", 3, DEFAULT_POMODORO);
    expect(r.sessionType).toBe("long_break"); expect(r.focusSessionsCompleted).toBe(4);
    // break completes => back to focus; long break resets cycle
    expect(nextSessionType("short_break", 1, DEFAULT_POMODORO)).toEqual({ sessionType: "focus", focusSessionsCompleted: 1 });
    expect(nextSessionType("long_break", 4, DEFAULT_POMODORO)).toEqual({ sessionType: "focus", focusSessionsCompleted: 0 });
  });

  it("prepareNextPomodoro returns idle (NOT auto-started)", () => {
    const s = { ...startSession(idle(), T0), status: "completed" as const };
    const next = prepareNextPomodoro(s, DEFAULT_POMODORO, "s2", T0 + 1500 * SECOND);
    expect(next.status).toBe("idle");
    expect(next.sessionType).toBe("short_break");
    expect(next.plannedDurationSeconds).toBe(300);
    expect(next.id).toBe("s2");
  });

  it("customizable durations", () => {
    const custom = normalizePomodoro({ focusSeconds: 50 * 60, shortBreakSeconds: 10 * 60, longBreakSeconds: 30 * 60, sessionsBeforeLongBreak: 2 });
    expect(plannedSecondsFor("pomodoro", "focus", custom, 0)).toBe(3000);
    expect(nextSessionType("focus", 1, custom).sessionType).toBe("long_break"); // after 2
  });
});

describe("Phase 4 — custom timer validation", () => {
  it("clamps 1..180 menit", () => {
    expect(clampCustomSeconds(0)).toBe(60);
    expect(clampCustomSeconds(30)).toBe(60);
    expect(clampCustomSeconds(60)).toBe(60);
    expect(clampCustomSeconds(1500)).toBe(1500);
    expect(clampCustomSeconds(180 * 60)).toBe(180 * 60);
    expect(clampCustomSeconds(999999)).toBe(180 * 60);
    expect(clampCustomSeconds(NaN)).toBe(60);
  });
  it("custom planned = clamped customSeconds", () => {
    expect(plannedSecondsFor("custom", "focus", DEFAULT_POMODORO, 45 * 60)).toBe(2700);
  });
});

describe("Phase 4 — formatClock", () => {
  it("mm:ss / h:mm:ss", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(59)).toBe("00:59");
    expect(formatClock(60)).toBe("01:00");
    expect(formatClock(1500)).toBe("25:00");
    expect(formatClock(3661)).toBe("1:01:01");
  });
});
