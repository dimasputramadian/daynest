"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BREATHING_AMBIENCE_DEFAULT_VOLUME,
  BreathingAmbience,
  clampVolume,
  readStoredPrefs,
  writeStoredPrefs,
  type BreathingPlaybackResult,
} from "@/lib/audio/breathing-ambience";
import {
  activeElapsedMs,
  applyExpiry,
  currentPhase,
  createIdleSession,
  durationMsForMinutes,
  getTechnique,
  ORB_IDLE_SCALE,
  orbScale,
  pauseSession,
  PHASE_LABEL,
  resetSession,
  resumeSession,
  sessionRemainingMs,
  startSession,
  type BreathingSession,
  type BreathingTechnique,
  type DurationMinutes,
  type PhaseKind,
  type SessionStatus,
} from "@/features/breathing/breathing-engine";

export interface BreathingView {
  status: SessionStatus;
  phase: PhaseKind | null;
  phaseRemainingSeconds: number;
  sessionRemainingSeconds: number;
  sessionTotalSeconds: number;
  /** 0..1 */
  progress: number;
}

const IDLE_VIEW: BreathingView = {
  status: "idle",
  phase: null,
  phaseRemainingSeconds: 0,
  sessionRemainingSeconds: 0,
  sessionTotalSeconds: 0,
  progress: 0,
};

const COMPLETION_ANNOUNCEMENT = "Sesi selesai. Terima kasih sudah meluangkan waktu.";

export interface BreathingSessionApi {
  status: SessionStatus;
  view: BreathingView;
  announce: string;
  /** Attach to the scalable orb-circle node; driven imperatively (no per-frame React render). */
  orbRef: React.RefObject<HTMLDivElement | null>;
  /** Resolves with the real ambience outcome; null when no attempt was made. */
  start: (technique: BreathingTechnique, durationMinutes: DurationMinutes) => Promise<BreathingPlaybackResult | null>;
  pause: () => void;
  resume: () => Promise<BreathingPlaybackResult | null>;
  reset: () => void;
  stop: () => void;
  restart: (technique: BreathingTechnique, durationMinutes: DurationMinutes) => Promise<BreathingPlaybackResult | null>;
  /** Nature ambience volume 0..1 (persisted per device). */
  audioVolume: number;
  /** Nature ambience muted (persisted per device); session still runs. */
  audioMuted: boolean;
  setAudioVolume: (volume: number) => void;
  setAudioMuted: (muted: boolean) => void;
  /** Last reported ambience playback state (null before the first attempt). */
  audioStatus: BreathingPlaybackResult | null;
}

/**
 * Timestamp-based breathing session. A single requestAnimationFrame loop drives
 * BOTH the orb scale (imperative style mutation) and coarse React view updates
 * (only when displayed integers/phase change) — never a React rerender per frame.
 * No overlapping timers; single active session; full cleanup on stop/reset/unmount.
 * Tab backgrounding is safe: everything is recomputed from epoch timestamps.
 */
export function useBreathingSession(reduceMotion: boolean): BreathingSessionApi {
  const [status, setStatus] = useState<SessionStatus>("idle");
  const [view, setView] = useState<BreathingView>(IDLE_VIEW);
  const [announce, setAnnounce] = useState("");
  // Nature ambience prefs (independent of breathing session; never blocks it).
  const [audioVolume, setAudioVolumeState] = useState(BREATHING_AMBIENCE_DEFAULT_VOLUME);
  const [audioMuted, setAudioMutedState] = useState(false);
  const [audioStatus, setAudioStatus] = useState<BreathingPlaybackResult | null>(null);

  const sessionRef = useRef<BreathingSession>(createIdleSession({ techniqueId: "gentle", durationMs: 0 }));
  const ambienceRef = useRef<BreathingAmbience | null>(null);
  const rafRef = useRef<number | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);
  const reduceRef = useRef(reduceMotion);
  const audioVolumeRef = useRef(audioVolume);
  const audioMutedRef = useRef(audioMuted);
  const lastPhaseRef = useRef<PhaseKind | null>(null);
  const viewKeyRef = useRef("");
  const completedRef = useRef(false);
  const runningRef = useRef(false); // guards double-start / overlapping loops
  const mountedRef = useRef(true);
  // Invalidates in-flight play() results when a newer session/reset happens.
  const playbackGenRef = useRef(0);

  useEffect(() => {
    reduceRef.current = reduceMotion;
  }, [reduceMotion]);

  // Ambience controller (client-only). Lazy-created on first use.
  const getAmbience = useCallback((): BreathingAmbience | null => {
    if (typeof window === "undefined") return null;
    if (!ambienceRef.current) {
      const ambience = new BreathingAmbience();
      ambience.restore({ volume: audioVolumeRef.current, muted: audioMutedRef.current });
      ambienceRef.current = ambience;
    }
    return ambienceRef.current;
  }, []);

  // Restore persisted volume/mute once on mount.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = readStoredPrefs();
    audioVolumeRef.current = stored.volume;
    audioMutedRef.current = stored.muted;
    // One-time restore from external (localStorage); safe single re-render.
    /* eslint-disable react-hooks/set-state-in-effect */
    setAudioVolumeState(stored.volume);
    setAudioMutedState(stored.muted);
    /* eslint-enable react-hooks/set-state-in-effect */
    ambienceRef.current?.restore(stored);
  }, []);

  const setAudioVolume = useCallback((value: number) => {
    const next = clampVolume(value);
    audioVolumeRef.current = next;
    setAudioVolumeState(next);
    ambienceRef.current?.setVolume(next);
    writeStoredPrefs({ volume: next, muted: audioMutedRef.current });
    // Keep the visible status truthful when the volume is changed live.
    setAudioStatus((prev) => {
      if (!prev || audioMutedRef.current) return prev;
      if (next <= 0.01) return { state: "silent", detail: "Volume suara alam 0%." };
      return prev.state === "silent" ? { state: "playing" } : prev;
    });
  }, []);

  const setAudioMuted = useCallback((value: boolean) => {
    const next = value === true;
    audioMutedRef.current = next;
    setAudioMutedState(next);
    ambienceRef.current?.setMuted(next);
    writeStoredPrefs({ volume: audioVolumeRef.current, muted: next });
    // Muting does not stop the session; reflect that in the status line.
    setAudioStatus((prev) => {
      if (!prev) return prev;
      if (next) return { state: "muted", detail: "Suara alam sedang dalam mode bisu." };
      if (audioVolumeRef.current <= 0.01) {
        return { state: "silent", detail: "Volume suara alam 0%." };
      }
      return prev.state === "muted" || prev.state === "silent" ? { state: "playing" } : prev;
    });
  }, []);

  const cancelLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    runningRef.current = false;
  }, []);

  const clearOrb = useCallback(() => {
    const el = orbRef.current;
    if (el) el.style.transform = reduceRef.current ? `scale(${ORB_IDLE_SCALE})` : "";
  }, []);

  const writeOrb = useCallback((now: number) => {
    const el = orbRef.current;
    if (!el || reduceRef.current) return;
    const s = sessionRef.current;
    const phase = currentPhase(s, now, getTechnique(s.techniqueId));
    const scale = orbScale(phase);
    el.style.transform = `scale(${scale.toFixed(4)})`;
  }, []);

  const syncView = useCallback((now: number) => {
    const s = sessionRef.current;
    const technique = getTechnique(s.techniqueId);
    const totalSeconds = Math.round(s.durationMs / 1000);

    let phase: PhaseKind | null = null;
    let phaseRemainingSeconds = 0;
    if (s.status === "running" || s.status === "paused") {
      const p = currentPhase(s, now, technique);
      phase = p.kind;
      phaseRemainingSeconds = Math.ceil(p.phaseRemainingMs / 1000);
    }

    const sessionRemainingSeconds = Math.ceil(sessionRemainingMs(s, now) / 1000);
    const elapsed = activeElapsedMs(s, now);
    const progress = s.durationMs > 0 ? Math.min(1, elapsed / s.durationMs) : 0;

    const key = `${s.status}|${phase ?? ""}|${phaseRemainingSeconds}|${sessionRemainingSeconds}`;
    if (key !== viewKeyRef.current) {
      viewKeyRef.current = key;
      setView({ status: s.status, phase, phaseRemainingSeconds, sessionRemainingSeconds, sessionTotalSeconds: totalSeconds, progress });
    }

    // Announce phase changes only (not every second).
    if (phase !== lastPhaseRef.current) {
      const prev = lastPhaseRef.current;
      lastPhaseRef.current = phase;
      if (phase && prev !== null) setAnnounce(PHASE_LABEL[phase]);
      else if (phase && prev === null && s.status === "running") setAnnounce(PHASE_LABEL[phase]);
    }
  }, []);

  const frameRef = useRef<() => void>(() => {});

  const frame = useCallback(() => {
    const now = Date.now();
    const s = sessionRef.current;

    if (s.status === "running") {
      const advanced = applyExpiry(s, now);
      if (advanced.status === "completed" && !completedRef.current) {
        completedRef.current = true;
        sessionRef.current = advanced;
        cancelLoop();
        clearOrb();
        ambienceRef.current?.stop(); // session no longer running; ambience stops
        setStatus("completed");
        setAnnounce(COMPLETION_ANNOUNCEMENT);
        viewKeyRef.current = `completed||0|0`;
        setView({
          status: "completed",
          phase: null,
          phaseRemainingSeconds: 0,
          sessionRemainingSeconds: 0,
          sessionTotalSeconds: Math.round(advanced.durationMs / 1000),
          progress: 1,
        });
        return;
      }
      sessionRef.current = advanced;
    }

    syncView(now);
    if (!reduceRef.current) writeOrb(now);

    if (sessionRef.current.status === "running" && runningRef.current) {
      rafRef.current = requestAnimationFrame(frameRef.current);
    }
  }, [cancelLoop, clearOrb, syncView, writeOrb]);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const startLoop = useCallback(() => {
    if (!mountedRef.current) return;
    cancelLoop();
    runningRef.current = true;
    rafRef.current = requestAnimationFrame(frameRef.current);
  }, [cancelLoop]);

  const reportPlayback = useCallback(
    (
      playback: Promise<BreathingPlaybackResult> | undefined,
      generation: number,
    ): Promise<BreathingPlaybackResult | null> => {
      if (!playback) return Promise.resolve(null);
      return playback.then((result) => {
        // A newer start/resume/reset has superseded this attempt: drop the stale
        // result so it cannot overwrite the current status or show a stale toast.
        if (!mountedRef.current || generation !== playbackGenRef.current) return null;
        setAudioStatus(result);
        return result;
      });
    },
    [],
  );

  const start = useCallback(
    (technique: BreathingTechnique, durationMinutes: DurationMinutes) => {
      if (!mountedRef.current) return Promise.resolve(null);
      // No double sessions on rapid clicks.
      if (runningRef.current || sessionRef.current.status === "running" || sessionRef.current.status === "paused") {
        return Promise.resolve(null);
      }
      const generation = (playbackGenRef.current += 1);
      // Start the sound first, still inside the click's user gesture. Everything
      // below is synchronous state setup; no async work may run before play().
      const playback = getAmbience()?.start();
      const now = Date.now();
      sessionRef.current = startSession(
        createIdleSession({ techniqueId: technique.id, durationMs: durationMsForMinutes(durationMinutes) }),
        now,
      );
      completedRef.current = false;
      lastPhaseRef.current = "inhale";
      viewKeyRef.current = "";
      setStatus("running");
      setAnnounce(PHASE_LABEL.inhale);
      startLoop();
      return reportPlayback(playback, generation);
    },
    [getAmbience, reportPlayback, startLoop],
  );

  const pause = useCallback(() => {
    if (sessionRef.current.status !== "running") return;
    const now = Date.now();
    sessionRef.current = pauseSession(sessionRef.current, now);
    cancelLoop();
    syncView(now);
    writeOrb(now); // freeze orb at current scale
    ambienceRef.current?.pause();
    setStatus("paused");
  }, [cancelLoop, syncView, writeOrb]);

  const resume = useCallback(() => {
    if (sessionRef.current.status !== "paused") return Promise.resolve(null);
    const generation = (playbackGenRef.current += 1);
    const now = Date.now();
    sessionRef.current = resumeSession(sessionRef.current, now);
    const playback = ambienceRef.current?.resume();
    setStatus("running");
    startLoop();
    return reportPlayback(playback, generation);
  }, [reportPlayback, startLoop]);

  const reset = useCallback(() => {
    // Drop any in-flight start/resume result before tearing the audio down.
    playbackGenRef.current += 1;
    cancelLoop();
    sessionRef.current = resetSession(sessionRef.current);
    completedRef.current = false;
    lastPhaseRef.current = null;
    viewKeyRef.current = "";
    ambienceRef.current?.stop();
    setAudioStatus(null);
    clearOrb();
    setStatus("idle");
    setAnnounce("");
    setView({
      status: "idle",
      phase: null,
      phaseRemainingSeconds: 0,
      sessionRemainingSeconds: Math.round(sessionRef.current.durationMs / 1000),
      sessionTotalSeconds: Math.round(sessionRef.current.durationMs / 1000),
      progress: 0,
    });
  }, [cancelLoop, clearOrb]);

  const stop = useCallback(() => {
    reset();
  }, [reset]);

  const restart = useCallback(
    (technique: BreathingTechnique, durationMinutes: DurationMinutes) => {
      reset();
      return start(technique, durationMinutes);
    },
    [reset, start],
  );

  // Recompute + resume loop safely when the tab becomes visible again (no drift, no stale frame).
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      const s = sessionRef.current;
      if (s.status !== "running") return;
      const advanced = applyExpiry(s, now);
      sessionRef.current = advanced;
      if (advanced.status === "completed" && !completedRef.current) {
        // Let the frame handler finalize completion once.
        completedRef.current = true;
        cancelLoop();
        clearOrb();
        ambienceRef.current?.stop();
        setStatus("completed");
        setAnnounce(COMPLETION_ANNOUNCEMENT);
        setView({ status: "completed", phase: null, phaseRemainingSeconds: 0, sessionRemainingSeconds: 0, sessionTotalSeconds: Math.round(advanced.durationMs / 1000), progress: 1 });
        return;
      }
      syncView(now);
      if (!reduceRef.current) writeOrb(now);
      if (rafRef.current === null) {
        runningRef.current = true;
        rafRef.current = requestAnimationFrame(frameRef.current);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [cancelLoop, clearOrb, frame, syncView, writeOrb]);

  // Full cleanup on unmount.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelLoop();
      ambienceRef.current?.cleanup();
      ambienceRef.current = null;
    };
  }, [cancelLoop]);

  return {
    status,
    view,
    announce,
    orbRef,
    start,
    pause,
    resume,
    reset,
    stop,
    restart,
    audioVolume,
    audioMuted,
    setAudioVolume,
    setAudioMuted,
    audioStatus,
  };
}


