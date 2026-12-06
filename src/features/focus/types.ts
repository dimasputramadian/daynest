// Phase 4 �?" Focus Mode types. No `any`. Serializable.

export const FOCUS_MODES = ["pomodoro", "custom", "stopwatch"] as const;
export type FocusMode = (typeof FOCUS_MODES)[number];

export const SESSION_TYPES = ["focus", "short_break", "long_break"] as const;
export type SessionType = (typeof SESSION_TYPES)[number];

/** Local UI timer state. (DB `focus_sessions` uses `session_status`.) */
export const TIMER_STATUSES = ["idle", "running", "paused", "completed", "stopped"] as const;
export type TimerStatus = (typeof TIMER_STATUSES)[number];

/** DB `focus_sessions.status`. */
export const SESSION_STATUSES = ["active", "paused", "completed", "stopped", "skipped", "cancelled"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const MODE_LABEL: Record<FocusMode, string> = {
  pomodoro: "Pomodoro",
  custom: "Custom Timer",
  stopwatch: "Stopwatch",
};

export const SESSION_TYPE_LABEL: Record<SessionType, string> = {
  focus: "Fokus",
  short_break: "Short Break",
  long_break: "Long Break",
};

export const SESSION_STATUS_LABEL: Record<SessionStatus, string> = {
  active: "Aktif",
  paused: "Dijeda",
  completed: "Selesai",
  stopped: "Dihentikan",
  skipped: "Dilewati",
  cancelled: "Dibatalkan",
};

// ---- Pomodoro settings ----
export type PomodoroSettings = {
  focusSeconds: number;
  shortBreakSeconds: number;
  longBreakSeconds: number;
  sessionsBeforeLongBreak: number;
};

export const DEFAULT_POMODORO: PomodoroSettings = {
  focusSeconds: 25 * 60,
  shortBreakSeconds: 5 * 60,
  longBreakSeconds: 15 * 60,
  sessionsBeforeLongBreak: 4,
};

export const CUSTOM_MIN_SECONDS = 60; // 1 menit
export const CUSTOM_MAX_SECONDS = 180 * 60; // 180 menit
export const DEFAULT_CUSTOM_SECONDS = 25 * 60;
export const CUSTOM_PRESETS_MINUTES = [15, 25, 45, 60];

// ---- Local persisted session (safe localStorage; per user) ----
export type FocusSessionState = {
  version: 1;
  id: string; // unique session UUID; prevents duplicate records
  mode: FocusMode;
  sessionType: SessionType;
  status: TimerStatus;
  plannedDurationSeconds: number | null; // null = stopwatch
  taskId: string | null;
  taskTitle: string | null;
  startedAt: number; // epoch ms (first start)
  accumulatedMs: number; // active elapsed before current segment; pauses excluded
  segmentStartedAt: number | null; // epoch ms current running segment; null when paused/idle/ended
  pausedAt: number | null;
  focusSessionsCompleted: number; // completed focus sessions in current Pomodoro cycle
  completionEventAt: number | null;
  completionKind: string | null; // dedupe audio + recording
  recorded: boolean; // already persisted to DB (history) once
  savedAt: number; // epoch ms last local save
};

// ---- Computed snapshot ----
export type TimerSnapshot = {
  status: TimerStatus;
  elapsedMs: number; // active time, pauses excluded
  remainingMs: number; // countdown remaining; 0 for stopwatch/idle
  plannedMs: number | null;
  progress: number; // 0..1; stopwatch returns 0 (no completion); idle 0
  displaySeconds: number; // countdown ceil; stopwatch floor
  actualDurationSeconds: number; // floor active elapsed
  isExpired: boolean;
};

// ---- History (DB) ----
export type FocusSession = {
  id: string;
  user_id: string;
  task_id: string | null;
  task_title: string | null;
  mode: FocusMode;
  session_type: SessionType;
  planned_duration_seconds: number | null;
  actual_duration_seconds: number;
  started_at: string;
  ended_at: string | null;
  status: SessionStatus;
  created_at: string;
  updated_at: string;
};

export type FocusHistorySummary = {
  totalFocusSeconds: number;
  completedFocusSessions: number;
  totalSessions: number;
};

export type ActiveFocusSession = {
  id: string;
  mode: FocusMode;
  sessionType: SessionType;
  status: "active" | "paused";
  plannedDurationSeconds: number | null;
  actualDurationSeconds: number;
  startedAt: string;
  taskId: string | null;
  taskTitle: string | null;
};

export type FocusActionResult =
  | { status: "success"; message: string; id?: string }
  | { status: "error"; message: string; code?: "active_session_exists"; fieldErrors?: Record<string, string[]>; activeSession?: ActiveFocusSession };
