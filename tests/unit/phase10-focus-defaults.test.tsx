import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useFocusTimer } from "@/features/focus/useFocusTimer";
import { DEFAULT_POMODORO, type PomodoroSettings } from "@/features/focus/types";

// Keep async auth/storage side effects inert; we only verify in-memory duration.
vi.mock("@/features/focus/actions", () => ({
  cancelActiveFocusSession: vi.fn(),
  getActiveFocusSession: vi.fn().mockResolvedValue({ activeSession: null }),
  recordFocusSession: vi.fn().mockResolvedValue({ status: "success" }),
  startFocusSession: vi.fn().mockResolvedValue({ status: "success" }),
}));

function setup(initialPomodoro: PomodoroSettings) {
  return renderHook(
    ({ pomodoro }: { pomodoro: PomodoroSettings }) =>
      useFocusTimer({
        userId: null,
        isAuthenticated: false,
        sound: { enabled: false, volume: 0 },
        pomodoro,
      }),
    { initialProps: { pomodoro: initialPomodoro } },
  );
}

describe("Phase 10 Focus saved defaults + active session safety", () => {
  it("new sessions receive converted saved defaults; running session duration is not rewritten", () => {
    const saved: PomodoroSettings = {
      focusSeconds: 30 * 60,
      shortBreakSeconds: 7 * 60,
      longBreakSeconds: 20 * 60,
      sessionsBeforeLongBreak: 4,
    };
    const { result, rerender } = setup(saved);

    act(() => result.current.setMode("pomodoro"));
    act(() => result.current.start());

    const plannedAtStart = result.current.session?.plannedDurationSeconds;
    expect(plannedAtStart).toBe(saved.focusSeconds);

    // Settings/props changing while running must not rewrite planned duration.
    rerender({ pomodoro: { ...saved, focusSeconds: 60 * 60, shortBreakSeconds: 60, longBreakSeconds: 30 * 60 } });
    expect(result.current.session?.plannedDurationSeconds).toBe(plannedAtStart);
  });

  it("idle Pomodoro uses short/long break defaults from preferences", () => {
    const saved = { ...DEFAULT_POMODORO, shortBreakSeconds: 8 * 60, longBreakSeconds: 18 * 60 };
    const { result } = setup(saved);

    act(() => result.current.setMode("pomodoro"));
    act(() => result.current.setSessionType("short_break"));
    expect(result.current.session?.plannedDurationSeconds).toBe(saved.shortBreakSeconds);

    act(() => result.current.setSessionType("long_break"));
    expect(result.current.session?.plannedDurationSeconds).toBe(saved.longBreakSeconds);
  });
});
