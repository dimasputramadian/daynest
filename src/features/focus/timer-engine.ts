// Pure, timestamp-based timer engine. NO setInterval arithmetic; NO side effects.
// `now` is epoch ms passed in (testable). No `Date.now()` inside pure functions.
import type { FocusMode, FocusSessionState, PomodoroSettings, SessionType, TimerSnapshot } from "@/features/focus/types";
import { CUSTOM_MAX_SECONDS, CUSTOM_MIN_SECONDS, DEFAULT_CUSTOM_SECONDS, DEFAULT_POMODORO } from "@/features/focus/types";

export const SECOND = 1000;

export function clampSeconds(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function clampPomodoroSeconds(value: number): number {
  return clampSeconds(value, CUSTOM_MIN_SECONDS, CUSTOM_MAX_SECONDS);
}

export function clampCustomSeconds(value: number): number {
  return clampSeconds(value, CUSTOM_MIN_SECONDS, CUSTOM_MAX_SECONDS);
}

export function normalizePomodoro(settings: Partial<PomodoroSettings>): PomodoroSettings {
  return {
    focusSeconds: clampPomodoroSeconds(settings.focusSeconds ?? DEFAULT_POMODORO.focusSeconds),
    shortBreakSeconds: clampPomodoroSeconds(settings.shortBreakSeconds ?? DEFAULT_POMODORO.shortBreakSeconds),
    longBreakSeconds: clampPomodoroSeconds(settings.longBreakSeconds ?? DEFAULT_POMODORO.longBreakSeconds),
    sessionsBeforeLongBreak: clampSeconds(settings.sessionsBeforeLongBreak ?? DEFAULT_POMODORO.sessionsBeforeLongBreak, 1, 12),
  };
}

export function plannedSecondsFor(mode: FocusMode, sessionType: SessionType, settings: PomodoroSettings, customSeconds: number): number | null {
  if (mode === "stopwatch") return null;
  if (mode === "custom") return sessionType === "focus" ? clampCustomSeconds(customSeconds || DEFAULT_CUSTOM_SECONDS) : null;
  // pomodoro
  if (sessionType === "focus") return settings.focusSeconds;
  if (sessionType === "short_break") return settings.shortBreakSeconds;
  return settings.longBreakSeconds;
}

/** Active elapsed ms (pauses excluded) at `now`. */
export function activeElapsedMs(session: FocusSessionState, now: number): number {
  if (session.status === "idle") return 0;
  const base = session.accumulatedMs;
  if (session.status === "running" && session.segmentStartedAt !== null) {
    return base + Math.max(0, now - session.segmentStartedAt);
  }
  return base; // paused / completed / stopped
}

/** Countdown remaining ms at `now`. */
export function remainingMs(session: FocusSessionState, now: number): number {
  const planned = session.plannedDurationSeconds;
  if (planned === null) return 0;
  const elapsed = activeElapsedMs(session, now);
  return Math.max(0, planned * SECOND - elapsed);
}

export function computeSnapshot(session: FocusSessionState | null, now: number): TimerSnapshot {
  if (!session || session.status === "idle") {
    const planned = session?.plannedDurationSeconds ?? null;
    const plannedMs = planned !== null ? planned * SECOND : null;
    return {
      status: "idle",
      elapsedMs: 0,
      remainingMs: plannedMs ?? 0,
      plannedMs,
      progress: 0,
      displaySeconds: planned ?? 0,
      actualDurationSeconds: 0,
      isExpired: false,
    };
  }

  const elapsed = activeElapsedMs(session, now);
  const plannedMs = session.plannedDurationSeconds !== null ? session.plannedDurationSeconds * SECOND : null;

  if (session.mode === "stopwatch") {
    return {
      status: session.status,
      elapsedMs: elapsed,
      remainingMs: 0,
      plannedMs: null,
      progress: 0,
      displaySeconds: Math.floor(elapsed / SECOND),
      actualDurationSeconds: Math.floor(elapsed / SECOND),
      isExpired: false,
    };
  }

  // countdown
  const remaining = plannedMs !== null ? Math.max(0, plannedMs - elapsed) : 0;
  const progress = plannedMs && plannedMs > 0 ? Math.min(1, elapsed / plannedMs) : 0;
  const isExpired = session.status === "running" && plannedMs !== null && remaining <= 0;
  // displayed countdown seconds; completed shows 0
  const displaySeconds = session.status === "completed" ? 0 : Math.ceil(remaining / SECOND);
  const actual = session.status === "completed" ? session.plannedDurationSeconds ?? Math.floor(elapsed / SECOND) : Math.floor(elapsed / SECOND);
  return {
    status: session.status,
    elapsedMs: elapsed,
    remainingMs: remaining,
    plannedMs,
    progress,
    displaySeconds,
    actualDurationSeconds: actual,
    isExpired,
  };
}

// ---------- transitions (pure) ----------

export function createIdleSession(opts: {
  id: string;
  mode: FocusMode;
  sessionType?: SessionType;
  plannedDurationSeconds: number | null;
  taskId?: string | null;
  taskTitle?: string | null;
  focusSessionsCompleted?: number;
}): FocusSessionState {
  return {
    version: 1,
    id: opts.id,
    mode: opts.mode,
    sessionType: opts.sessionType ?? "focus",
    status: "idle",
    plannedDurationSeconds: opts.plannedDurationSeconds,
    taskId: opts.taskId ?? null,
    taskTitle: opts.taskTitle ?? null,
    startedAt: 0,
    accumulatedMs: 0,
    segmentStartedAt: null,
    pausedAt: null,
    focusSessionsCompleted: opts.focusSessionsCompleted ?? 0,
    completionEventAt: null,
    completionKind: null,
    recorded: false,
    savedAt: 0,
  };
}

export function startSession(session: FocusSessionState, now: number): FocusSessionState {
  // start from idle OR resume-like fresh start; reset accumulated
  const base = session.status === "idle" ? session : { ...session, accumulatedMs: 0, completionEventAt: null, completionKind: null, recorded: false };
  return {
    ...base,
    status: "running",
    startedAt: session.status === "idle" ? now : session.startedAt || now,
    accumulatedMs: session.status === "idle" ? 0 : base.accumulatedMs,
    segmentStartedAt: now,
    pausedAt: null,
    completionEventAt: null,
    savedAt: now,
  };
}

export function pauseSession(session: FocusSessionState, now: number): FocusSessionState {
  if (session.status !== "running") return session;
  return {
    ...session,
    status: "paused",
    accumulatedMs: activeElapsedMs(session, now),
    segmentStartedAt: null,
    pausedAt: now,
    savedAt: now,
  };
}

export function resumeSession(session: FocusSessionState, now: number): FocusSessionState {
  if (session.status !== "paused") return session;
  return { ...session, status: "running", segmentStartedAt: now, pausedAt: null, savedAt: now };
}

export function completeCountdown(session: FocusSessionState, now: number): FocusSessionState {
  // idempotent: if already completed, return unchanged
  if (session.status === "completed") return session;
  return {
    ...session,
    status: "completed",
    accumulatedMs: session.plannedDurationSeconds !== null ? session.plannedDurationSeconds * SECOND : activeElapsedMs(session, now),
    segmentStartedAt: null,
    pausedAt: null,
    completionEventAt: now,
    savedAt: now,
  };
}

export function stopSession(session: FocusSessionState, now: number, status: "stopped" = "stopped"): FocusSessionState {
  if (session.status === "idle") return session;
  const elapsed = activeElapsedMs(session, now);
  // don't override a natural completion
  if (session.status === "completed") return session;
  return { ...session, status, accumulatedMs: elapsed, segmentStartedAt: null, pausedAt: null, savedAt: now };
}

/** Apply expiry if a running countdown has reached its end. */
export function applyExpiry(session: FocusSessionState, now: number): FocusSessionState {
  if (session.mode === "stopwatch") return session;
  if (session.status !== "running") return session;
  if (session.plannedDurationSeconds === null) return session;
  if (remainingMs(session, now) <= 0) return completeCountdown(session, now);
  return session;
}

/** Restore from persisted local state; safe against missing/invalid; handles elapsed-while-away. */
export function restoreSession(persisted: FocusSessionState, now: number): FocusSessionState {
  // sanitize numbers
  const accumulatedMs = Number.isFinite(persisted.accumulatedMs) ? Math.max(0, persisted.accumulatedMs) : 0;
  const seg = persisted.segmentStartedAt;
  const base: FocusSessionState = {
    ...persisted,
    accumulatedMs,
    segmentStartedAt: persisted.status === "running" && seg !== null && Number.isFinite(seg) ? seg : null,
  };
  // if paused, segmentStartedAt must be null
  if (base.status === "paused") base.segmentStartedAt = null;
  return applyExpiry(base, now);
}

// ---------- Pomodoro cycle ----------

export function nextSessionType(sessionType: SessionType, focusSessionsCompletedInCycle: number, settings: PomodoroSettings): { sessionType: SessionType; focusSessionsCompleted: number } {
  if (sessionType === "focus") {
    const completed = focusSessionsCompletedInCycle + 1;
    const isLong = completed >= settings.sessionsBeforeLongBreak;
    return { sessionType: isLong ? "long_break" : "short_break", focusSessionsCompleted: completed };
  }
  // a break completed
  if (sessionType === "long_break") return { sessionType: "focus", focusSessionsCompleted: 0 };
  return { sessionType: "focus", focusSessionsCompleted: focusSessionsCompletedInCycle };
}

/** Prepare (not auto-start) next session idle for Pomodoro. */
export function prepareNextPomodoro(session: FocusSessionState, settings: PomodoroSettings, id: string, now: number): FocusSessionState {
  void now; // kept for API symmetry; next session is prepared idle, not auto-started
  const { sessionType, focusSessionsCompleted } = nextSessionType(session.sessionType, session.focusSessionsCompleted, settings);
  const planned = plannedSecondsFor("pomodoro", sessionType, settings, 0);
  return createIdleSession({
    id,
    mode: "pomodoro",
    sessionType,
    plannedDurationSeconds: planned,
    taskId: session.taskId,
    taskTitle: session.taskTitle,
    focusSessionsCompleted,
  });
}

/** Skip current phase. Records skipped for breaks; prepares next idle (not auto-started). */
export function skipPhase(session: FocusSessionState, settings: PomodoroSettings, id: string, now: number): { ended: FocusSessionState; next: FocusSessionState } {
  const ended: FocusSessionState = { ...stopSession(session, now), status: "stopped", savedAt: now };
  // mark as skipped at DB layer; local we just end. prepare next.
  const next = session.mode === "pomodoro"
    ? prepareNextPomodoro({ ...ended, status: "completed" }, settings, id, now)
    : createIdleSession({ id, mode: session.mode, sessionType: "focus", plannedDurationSeconds: session.plannedDurationSeconds, taskId: session.taskId, taskTitle: session.taskTitle, focusSessionsCompleted: session.focusSessionsCompleted });
  return { ended, next };
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
