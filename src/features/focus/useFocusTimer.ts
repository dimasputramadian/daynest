"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { cancelActiveFocusSession, getActiveFocusSession, recordFocusSession, startFocusSession } from "@/features/focus/actions";
import { TimerAudio, type TimerSoundKind } from "@/lib/audio/timer-sounds";
import {
  DEFAULT_POMODORO, type ActiveFocusSession, type FocusMode, type FocusSessionState, type PomodoroSettings, type SessionType, type TimerSnapshot,
} from "@/features/focus/types";
import {
  applyExpiry, clampCustomSeconds, computeSnapshot, createIdleSession, normalizePomodoro, pauseSession, plannedSecondsFor,
  prepareNextPomodoro, restoreSession, resumeSession, startSession, stopSession,
} from "@/features/focus/timer-engine";
import { clearPersistedSession, claimCompletionOnce, loadPersistedSession, newSessionId, savePersistedSession, subscribeFocus } from "@/features/focus/storage";

type SoundPrefs = { enabled: boolean; volume: number };

export type UseFocusTimerOptions = {
  userId: string | null;
  isAuthenticated: boolean;
  sound: SoundPrefs;
  pomodoro: PomodoroSettings;
  initialTaskId?: string | null;
  initialTaskTitle?: string | null;
};

export type UseFocusTimer = {
  session: FocusSessionState | null;
  snapshot: TimerSnapshot;
  mode: FocusMode;
  restored: boolean;
  completedOverlay: boolean;
  /** Latest sound preferences (single source of truth for sound UI + audio engine). */
  sound: SoundPrefs;
  /** Current Pomodoro settings for new/idle sessions; active sessions are immutable. */
  pomodoro: PomodoroSettings;
  /** A stuck active/paused DB session blocking a new start (authenticated only). */
  stuckSession: ActiveFocusSession | null;
  starting: boolean;
  setMode: (mode: FocusMode) => void;
  setSessionType: (t: SessionType) => void;
  setTask: (taskId: string | null, taskTitle: string | null) => void;
  setCustomSeconds: (seconds: number) => void;
  setPomodoro: (settings: Partial<PomodoroSettings>) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  stop: () => boolean;
  skip: () => void;
  continueFocus: () => void;
  takeBreak: (type: SessionType) => void;
  finish: () => void;
  setSound: (s: SoundPrefs) => void;
  previewSound: (kind?: TimerSoundKind) => Promise<boolean>;
  audio: TimerAudio;
  continueStuckSession: () => void;
  cancelStuckSession: () => Promise<void>;
  dismissStuckSession: () => void;
};

const TICK_MS = 250;

export function useFocusTimer(opts: UseFocusTimerOptions): UseFocusTimer {
  const { userId, isAuthenticated, initialTaskId = null, initialTaskTitle = null } = opts;

  const [sound, setSoundState] = useState<SoundPrefs>(opts.sound);
  const [pomodoro, setPomodoroState] = useState<PomodoroSettings>(normalizePomodoro(opts.pomodoro));
  const [customSeconds, setCustomSecondsState] = useState<number>(DEFAULT_POMODORO.focusSeconds);
  const [session, setSessionState] = useState<FocusSessionState | null>(null);
  const [tick, setTick] = useState<number>(0);
  const [restored, setRestored] = useState<boolean>(false);
  const [completedOverlay, setCompletedOverlay] = useState<boolean>(false);
  const [stuckSession, setStuckSession] = useState<ActiveFocusSession | null>(null);
  const [starting, setStarting] = useState<boolean>(false);

  const audio = useMemo(() => new TimerAudio(), []);

  // refs (updated in effects, never read during render)
  const soundRef = useRef(sound);
  const pomodoroRef = useRef(pomodoro);
  const customRef = useRef(customSeconds);
  const sessionRef = useRef<FocusSessionState | null>(null);
  const recordedRef = useRef<Set<string>>(new Set());
  const prevStatusRef = useRef<string>("idle");
  const startingRef = useRef(false);

  useEffect(() => { soundRef.current = sound; audio.setPrefs(sound); }, [sound, audio]);
  useEffect(() => { pomodoroRef.current = pomodoro; }, [pomodoro]);
  useEffect(() => { customRef.current = customSeconds; }, [customSeconds]);
  useEffect(() => { sessionRef.current = session; }, [session]);
  useEffect(() => () => audio.cleanup(), [audio]);

  const mode: FocusMode = session?.mode ?? "pomodoro";
  const snapshot = useMemo(() => computeSnapshot(session, tick || session?.startedAt || 0), [session, tick]);

  const commit = useCallback((next: FocusSessionState | null) => {
    sessionRef.current = next;
    setSessionState(next);
    if (next) savePersistedSession(userId, next); else clearPersistedSession(userId);
  }, [userId]);

  // ---- restore + cross-tab (async; no setState-in-effect) ----
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const now = Date.now();
      const persisted = loadPersistedSession(userId);
      if (persisted) {
        const r = restoreSession(persisted, now);
        sessionRef.current = r; setSessionState(r); savePersistedSession(userId, r);
        if (r.status === "completed") setCompletedOverlay(true);
      } else {
        const idle = createIdleSession({ id: newSessionId(), mode: "pomodoro", sessionType: "focus", plannedDurationSeconds: plannedSecondsFor("pomodoro", "focus", pomodoroRef.current, customRef.current), taskId: initialTaskId, taskTitle: initialTaskTitle });
        sessionRef.current = idle; setSessionState(idle);
      }
      setTick(now); setRestored(true);
    });

    const unsub = subscribeFocus(userId, (incoming) => {
      if (!incoming) return;
      setSessionState((prev) => {
        const next = prev && prev.id === incoming.id && prev.savedAt > incoming.savedAt ? prev : incoming;
        sessionRef.current = next; return next;
      });
      setTick(Date.now());
    });

    return () => { active = false; unsub(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // ---- ticking; timestamp recalc; no drift; no double interval ----
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now(); setTick(now);
      const prev = sessionRef.current;
      if (!prev) return;
      const next = applyExpiry(prev, now);
      if (next !== prev) commit(next);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [commit]);

  // ---- completion: record once + audio once (cross-tab) ----
  const handleCompletion = useCallback((s: FocusSessionState) => {
    setCompletedOverlay(true);
    const now = s.completionEventAt ?? Date.now();

    // Pomodoro: a completed focus session advances the cycle; long break after N.
    const countsFocus = s.mode === "pomodoro" && s.sessionType === "focus";
    const nextCount = countsFocus ? s.focusSessionsCompleted + 1 : s.focusSessionsCompleted;
    if (countsFocus) commit({ ...s, focusSessionsCompleted: nextCount });

    if (isAuthenticated && !s.recorded && !recordedRef.current.has(s.id)) {
      recordedRef.current.add(s.id);
      const snap = computeSnapshot(s, now);
      void recordFocusSession({
        id: s.id, mode: s.mode, session_type: s.sessionType, planned_duration_seconds: s.plannedDurationSeconds,
        actual_duration_seconds: snap.actualDurationSeconds, started_at: new Date(s.startedAt || now).toISOString(),
        ended_at: new Date(now).toISOString(), status: "completed", task_id: s.taskId, task_title: s.taskTitle,
      }).then((res) => {
        if (res.status === "error") { recordedRef.current.delete(s.id); toast.error(res.message); return; }
        commit({ ...s, recorded: true, focusSessionsCompleted: nextCount });
      });
    }

    if (s.mode !== "stopwatch" && soundRef.current.enabled) {
      const kind: TimerSoundKind = s.sessionType === "focus" ? (s.mode === "pomodoro" ? "focusComplete" : "timerComplete") : "breakComplete";
      if (claimCompletionOnce(userId, s.id, `completed:${kind}`)) void audio.play(kind).catch(() => { /* visual fallback */ });
    }
  }, [audio, commit, isAuthenticated, userId]);

  useEffect(() => {
    const s = session;
    if (s && s.status === "completed" && prevStatusRef.current !== "completed") handleCompletion(s);
    prevStatusRef.current = s?.status ?? "idle";
  }, [session, handleCompletion]);

  // ---- helpers ----
  const resetPlanned = useCallback((m: FocusMode, t: SessionType): number | null => plannedSecondsFor(m, t, pomodoroRef.current, customRef.current), []);
  const idleFor = useCallback((prev: FocusSessionState | null, m: FocusMode, t: SessionType): FocusSessionState => createIdleSession({
    id: newSessionId(), mode: m, sessionType: t, plannedDurationSeconds: resetPlanned(m, t),
    taskId: prev?.taskId ?? null, taskTitle: prev?.taskTitle ?? null, focusSessionsCompleted: prev?.focusSessionsCompleted ?? 0,
  }), [resetPlanned]);

  const recordFinished = useCallback((s: FocusSessionState, status: "stopped" | "skipped", now: number): Promise<boolean> => {
    if (!isAuthenticated) return Promise.resolve(true);
    const key = `${s.id}:${status}`;
    if (recordedRef.current.has(key)) return Promise.resolve(true);
    recordedRef.current.add(key);
    const snap = computeSnapshot(s, now);
    return recordFocusSession({
      id: s.id, mode: s.mode, session_type: s.sessionType, planned_duration_seconds: s.plannedDurationSeconds,
      actual_duration_seconds: snap.actualDurationSeconds, started_at: new Date(s.startedAt || now).toISOString(),
      ended_at: new Date(now).toISOString(), status, task_id: s.taskId, task_title: s.taskTitle,
    }).then((res) => {
      if (res.status === "error") { recordedRef.current.delete(key); toast.error(res.message); return false; }
      return true;
    });
  }, [isAuthenticated]);

  // ---- controls (read current from ref; pure commits) ----
  const setSound = useCallback((s: SoundPrefs) => {
    // synchronously sync state + ref + audio engine; no stale sound in callbacks
    setSoundState(s);
    soundRef.current = s;
    audio.setPrefs(s);
  }, [audio]);

  const setMode = useCallback((m: FocusMode) => { setCompletedOverlay(false); commit(idleFor(sessionRef.current, m, "focus")); }, [commit, idleFor]);

  const setSessionType = useCallback((t: SessionType) => {
    const prev = sessionRef.current; if (!prev || prev.status !== "idle") return;
    commit({ ...prev, sessionType: t, plannedDurationSeconds: resetPlanned(prev.mode, t) });
  }, [commit, resetPlanned]);

  const setTask = useCallback((taskId: string | null, taskTitle: string | null) => {
    const prev = sessionRef.current; if (!prev) return; commit({ ...prev, taskId, taskTitle });
  }, [commit]);

  const setCustomSeconds = useCallback((seconds: number) => {
    const clamped = clampCustomSeconds(seconds); setCustomSecondsState(clamped); customRef.current = clamped;
    const prev = sessionRef.current; if (prev && prev.mode === "custom" && prev.status === "idle") commit({ ...prev, plannedDurationSeconds: clamped });
  }, [commit]);

  const setPomodoro = useCallback((settings: Partial<PomodoroSettings>) => {
    const next = normalizePomodoro({ ...pomodoroRef.current, ...settings }); setPomodoroState(next); pomodoroRef.current = next;
    const prev = sessionRef.current; if (prev && prev.mode === "pomodoro" && prev.status === "idle") commit({ ...prev, plannedDurationSeconds: plannedSecondsFor("pomodoro", prev.sessionType, next, customRef.current) });
  }, [commit]);

  const start = useCallback(() => {
    const now = Date.now(); const prev = sessionRef.current;
    if (prev && (prev.status === "running" || prev.status === "paused")) return; // one active session; no duplicate
    if (startingRef.current) return;

    const base = prev ?? idleFor(null, "pomodoro", "focus");
    const started = startSession({ ...base, status: "idle", accumulatedMs: 0, recorded: false, completionEventAt: null, completionKind: null, startedAt: 0 }, now);

    // Guest: local-only (no DB) — safe to start immediately.
    if (!isAuthenticated) {
      audio.prepare(); // user gesture
      setCompletedOverlay(false); commit({ ...started, savedAt: now }); setTick(now);
      return;
    }

    // Authenticated: must be accepted by server BEFORE starting local timer.
    startingRef.current = true; setStarting(true);
    audio.prepare(); // user gesture
    void startFocusSession({
      id: started.id, mode: started.mode, session_type: started.sessionType,
      planned_duration_seconds: started.plannedDurationSeconds, task_id: started.taskId, task_title: started.taskTitle,
      started_at: new Date(now).toISOString(),
    }).then((res) => {
      if (res.status === "error") {
        if (res.code === "active_session_exists" && res.activeSession) {
          setStuckSession(res.activeSession);
          toast.error("Ada sesi fokus lama yang masih aktif. Pilih lanjutkan atau batalkan.");
        } else {
          toast.error(res.message);
        }
        return; // DO NOT start local timer
      }
      setStuckSession(null);
      setCompletedOverlay(false);
      commit({ ...started, savedAt: Date.now() });
      setTick(Date.now());
    }).finally(() => { startingRef.current = false; setStarting(false); });
  }, [audio, commit, idleFor, isAuthenticated]);

  const pause = useCallback(() => { const now = Date.now(); const prev = sessionRef.current; if (prev) commit(pauseSession(prev, now)); setTick(now); }, [commit]);
  const resume = useCallback(() => { audio.prepare(); const now = Date.now(); const prev = sessionRef.current; if (prev) commit(resumeSession(prev, now)); setTick(now); }, [audio, commit]);

  const reset = useCallback(() => {
    const now = Date.now(); const prev = sessionRef.current;
    // Finalize active DB session on reset (do not leave stuck active/paused row).
    if (prev && (prev.status === "running" || prev.status === "paused")) {
      void recordFinished(stopSession(prev, now), "stopped", now);
    }
    setCompletedOverlay(false);
    commit(idleFor(prev, prev?.mode ?? "pomodoro", prev?.sessionType ?? "focus"));
    setTick(now);
  }, [commit, idleFor, recordFinished]);

  const stop = useCallback(() => {
    const now = Date.now(); const prev = sessionRef.current;
    if (!prev || prev.status === "idle" || prev.status === "completed" || prev.status === "stopped") return false;
    const next = stopSession(prev, now); commit(next); void recordFinished(next, "stopped", now); setCompletedOverlay(true); setTick(now);
    return true;
  }, [commit, recordFinished]);

  const finish = useCallback(() => { setCompletedOverlay(false); commit(idleFor(sessionRef.current, sessionRef.current?.mode ?? "pomodoro", "focus")); clearPersistedSession(userId); }, [commit, idleFor, userId]);

  const startNext = useCallback((prepare: (prev: FocusSessionState) => FocusSessionState) => {
    const now = Date.now(); const prev = sessionRef.current; if (!prev) return;
    const next = startSession(prepare(prev), now);
    const localCommit = () => { setCompletedOverlay(false); commit(next); setTick(now); };

    if (!isAuthenticated) { audio.prepare(); localCommit(); return; }
    // Authenticated: create DB row for the next session before starting local timer.
    audio.prepare();
    void startFocusSession({
      id: next.id, mode: next.mode, session_type: next.sessionType,
      planned_duration_seconds: next.plannedDurationSeconds, task_id: next.taskId, task_title: next.taskTitle,
      started_at: new Date(now).toISOString(),
    }).then((res) => {
      if (res.status === "error") {
        if (res.code === "active_session_exists" && res.activeSession) { setStuckSession(res.activeSession); toast.error("Ada sesi fokus lama yang masih aktif. Pilih lanjutkan atau batalkan."); }
        else toast.error(res.message);
        return;
      }
      localCommit();
    });
  }, [audio, commit, isAuthenticated]);

  const continueFocus = useCallback(() => {
    startNext((prev) => createIdleSession({ id: newSessionId(), mode: prev.mode, sessionType: "focus", plannedDurationSeconds: resetPlanned(prev.mode, "focus"), taskId: prev.taskId, taskTitle: prev.taskTitle, focusSessionsCompleted: prev.focusSessionsCompleted }));
  }, [startNext, resetPlanned]);

  const takeBreak = useCallback((type: SessionType) => {
    startNext((prev) => createIdleSession({ id: newSessionId(), mode: prev.mode === "pomodoro" ? "pomodoro" : prev.mode, sessionType: type, plannedDurationSeconds: resetPlanned("pomodoro", type), taskId: prev.taskId, taskTitle: prev.taskTitle, focusSessionsCompleted: prev.focusSessionsCompleted }));
  }, [startNext, resetPlanned]);

  const skip = useCallback(() => {
    const now = Date.now(); const prev = sessionRef.current; if (!prev) return;
    const ended = stopSession(prev, now); void recordFinished(ended, "skipped", now);
    if (prev.mode === "pomodoro") { commit(prepareNextPomodoro(ended, pomodoroRef.current, newSessionId(), now)); }
    else commit(idleFor(prev, prev.mode, prev.sessionType));
    setCompletedOverlay(false); setTick(now);
  }, [commit, recordFinished, idleFor]);

  const previewSound = useCallback((kind: TimerSoundKind = "timerComplete") => {
    audio.prepare(); // preview is a user gesture
    return audio.preview(kind, soundRef.current.volume);
  }, [audio]);

  // ---- stuck-session recovery (does NOT delete history) ----
  const continueStuckSession = useCallback(() => {
    const stuck = stuckSession; if (!stuck) return;
    // If current local session is the same stuck session (or running), just keep it.
    const prev = sessionRef.current;
    if (prev && prev.id === stuck.id) { setStuckSession(null); return; }
    // Adopt the stuck DB session locally so user can Stop/Reset it (and we can finalize DB).
    const now = Date.now();
    const startedAt = Date.parse(stuck.startedAt);
    const adopted: FocusSessionState = {
      version: 1,
      id: stuck.id,
      mode: stuck.mode,
      sessionType: stuck.sessionType,
      status: "paused",
      plannedDurationSeconds: stuck.plannedDurationSeconds,
      taskId: stuck.taskId,
      taskTitle: stuck.taskTitle,
      startedAt: Number.isFinite(startedAt) ? startedAt : now,
      accumulatedMs: Math.max(0, stuck.actualDurationSeconds) * 1000,
      segmentStartedAt: null,
      pausedAt: now,
      focusSessionsCompleted: prev?.focusSessionsCompleted ?? 0,
      completionEventAt: null,
      completionKind: null,
      recorded: false,
      savedAt: now,
    };
    setCompletedOverlay(false);
    commit(adopted);
    setStuckSession(null);
    setTick(now);
    toast.info("Sesi lama dipulihkan. Kamu bisa lanjut atau hentikan.");
  }, [commit, stuckSession]);

  const cancelStuckSession = useCallback(async () => {
    const stuck = stuckSession; if (!stuck) return;
    const res = await cancelActiveFocusSession({ id: stuck.id });
    if (res.status === "error") { toast.error(res.message); return; }
    setStuckSession(null);
    // If local session was the stuck one, reset local to idle (no history deleted).
    const prev = sessionRef.current;
    if (prev && prev.id === stuck.id) {
      setCompletedOverlay(false);
      commit(idleFor(prev, prev.mode, prev.sessionType));
      setTick(Date.now());
    }
    toast.success("Sesi lama dibatalkan. Riwayat tetap aman.");
  }, [commit, idleFor, stuckSession]);

  const dismissStuckSession = useCallback(() => { setStuckSession(null); }, []);

  // On authenticated mount, surface a stuck DB session if there is no local active session.
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    void getActiveFocusSession().then((res) => {
      if (cancelled || "error" in res || !res.activeSession) return;
      const local = sessionRef.current;
      // Only show recovery when local is idle/missing or clearly different.
      const localActive = local && (local.status === "running" || local.status === "paused");
      if (localActive && local.id === res.activeSession.id) return;
      if (localActive) return; // local active session is the source of truth
      setStuckSession((cur) => cur ?? res.activeSession);
    });
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  return {
    session, snapshot, mode, restored, completedOverlay, sound, pomodoro, stuckSession, starting,
    setMode, setSessionType, setTask, setCustomSeconds, setPomodoro, start, pause, resume, reset, stop, skip,
    continueFocus, takeBreak, finish, setSound, previewSound, audio,
    continueStuckSession, cancelStuckSession, dismissStuckSession,
  };
}

export type { FocusMode, SessionType, PomodoroSettings };
