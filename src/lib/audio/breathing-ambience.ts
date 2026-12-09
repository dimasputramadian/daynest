// Breathing ambience (Daynest v1.1). Nature sound for breathing sessions.
// Source file: public/audio/breathing/nature-ambience.mp3, loudness-normalized to
// ~-18 LUFS / -2 dBTP so it is audible at the default 0.5 volume. Keep any
// replacement asset in the same loudness range.
// Missing / unplayable audio must NEVER break the breathing session itself.

// `?v=2` is a cache-buster: the service worker caches /audio/ cache-first, so an
// updated asset at the same path could keep playing the old (quiet) file on
// installed clients. Bump this whenever the mp3 changes.
export const BREATHING_AMBIENCE_SRC = "/audio/breathing/nature-ambience.mp3?v=2";
export const BREATHING_AMBIENCE_DEFAULT_VOLUME = 0.5;
export const BREATHING_AMBIENCE_STORAGE_KEY = "daynest.breathing.ambience";

/** Result of a start/resume attempt, surfaced to the UI as honest feedback. */
export type BreathingPlaybackState =
  | "playing"
  | "muted"
  | "silent"
  | "blocked"
  | "unsupported"
  | "error";

export interface BreathingPlaybackResult {
  state: BreathingPlaybackState;
  /** Browser error name/detail (also logged in development). */
  detail?: string;
}

// Gentle fades so the ambience never starts/stops with an abrupt click.
export const BREATHING_AMBIENCE_FADE_IN_MS = 2000;
export const BREATHING_AMBIENCE_FADE_OUT_MS = 800;
export const BREATHING_AMBIENCE_FADE_STEP_MS = 50;
const FADE_GUARD_MS = 250;

export interface BreathingAmbiencePrefs {
  volume: number; // 0..1
  muted: boolean;
}

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return BREATHING_AMBIENCE_DEFAULT_VOLUME;
  return Math.max(0, Math.min(1, value));
}

export function readStoredPrefs(): BreathingAmbiencePrefs {
  const fallback = { volume: BREATHING_AMBIENCE_DEFAULT_VOLUME, muted: false };
  try {
    const raw = window.localStorage.getItem(BREATHING_AMBIENCE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return fallback;
    const rec = parsed as Record<string, unknown>;
    return {
      volume: typeof rec.volume === "number" ? clampVolume(rec.volume) : fallback.volume,
      muted: rec.muted === true,
    };
  } catch {
    return fallback;
  }
}

export function writeStoredPrefs(prefs: BreathingAmbiencePrefs): void {
  try {
    window.localStorage.setItem(BREATHING_AMBIENCE_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // localStorage unavailable; volume/mute still work for this session.
  }
}

type AudioFactory = (src: string) => HTMLAudioElement;

function defaultAudioFactory(src: string): HTMLAudioElement {
  return new Audio(src);
}

/** Surface the real playback error in development (autoplay, decode, 404, ...). */
function logPlaybackError(where: string, error: unknown, audio: HTMLAudioElement | null): void {
  if (process.env.NODE_ENV !== "development") return;
  const name = error instanceof DOMException ? error.name : error instanceof Error ? error.name : "Error";
  const mediaError = audio?.error;
  console.error(`[breathing-ambience] ${where}: ${name}`, {
    error,
    src: audio?.src,
    mediaError: mediaError ? { code: mediaError.code, message: mediaError.message } : null,
    muted: audio?.muted,
    volume: audio?.volume,
    readyState: audio?.readyState,
  });
}

/**
 * Framework-free ambience controller.
 * start(): play + loop from the beginning, fading in. pause(): fade out then pause.
 * resume(): fade back in from the current position. stop(): fade out, pause + rewind.
 * Missing audio file / blocked autoplay / decode errors are swallowed; nothing here
 * ever rejects. Playback errors are reported in the development console.
 */
export class BreathingAmbience {
  private audio: HTMLAudioElement | null = null;
  private volume = BREATHING_AMBIENCE_DEFAULT_VOLUME;
  private muted = false;
  private wantsPlayback = false;
  private shouldBePlaying = false;
  private pausePending = false;
  private stopPending = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private fadeGuard: ReturnType<typeof setTimeout> | null = null;
  private fadeDone: (() => void) | null = null;
  private fadeId = 0;
  // Monotonic token: async play() handlers may only touch retry state for the
  // attempt that is still current. A stale promise must not re-arm/disarm a
  // retry belonging to a newer session.
  private playAttempt = 0;
  private gestureRetryArmed = false;
  private gestureRetryHandler: (() => void) | null = null;

  constructor(
    private readonly src: string = BREATHING_AMBIENCE_SRC,
    private readonly audioFactory: AudioFactory = defaultAudioFactory,
  ) {}

  private ensureAudio(): HTMLAudioElement | null {
    if (this.audio) return this.audio;
    let audio: HTMLAudioElement;
    try {
      audio = this.audioFactory(this.src);
    } catch (error) {
      logPlaybackError("Audio construction", error, null);
      return null; // audio unsupported; breathing continues silently
    }
    try {
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = clampVolume(this.volume);
      audio.muted = this.muted;
      // Never let a missing/errored asset surface as a session failure.
      audio.addEventListener("error", () => {
        logPlaybackError("media error", new Error("HTMLMediaElement error"), audio);
      });
      audio.addEventListener("stalled", () => {
        /* not fatal: the browser may resume buffering on its own */
      });
      audio.addEventListener("abort", () => {
        /* not fatal: load/play was intentionally interrupted */
      });
    } catch (error) {
      logPlaybackError("Audio setup", error, audio);
    }
    this.audio = audio;
    return audio;
  }

  private readVolume(): number {
    if (!this.audio) return 0;
    try {
      return Number.isFinite(this.audio.volume) ? this.audio.volume : 0;
    } catch {
      return 0;
    }
  }

  private applyVolume(value: number): void {
    if (!this.audio) return;
    try {
      this.audio.volume = clampVolume(value);
    } catch (error) {
      logPlaybackError("volume", error, this.audio);
    }
  }

  private rewind(): void {
    if (!this.audio) return;
    try {
      this.audio.currentTime = 0; // throw-safe for unloaded media
    } catch {
      /* ignore */
    }
  }

  private clearFade(): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.fadeGuard !== null) {
      clearTimeout(this.fadeGuard);
      this.fadeGuard = null;
    }
    this.fadeDone = null;
    this.fadeId += 1;
  }

  /**
   * Step the element volume from its current value to `target`. The elapsed-time
   * based ramp plus the safety timeout guarantees the target is reached even when
   * interval timers are throttled or coalesced by the browser.
   */
  private fadeTo(target: number, durationMs: number, onDone?: () => void): void {
    this.clearFade();
    const next = clampVolume(target);
    if (!this.audio) {
      onDone?.();
      return;
    }
    const start = this.readVolume();
    if (durationMs <= 0 || Math.abs(next - start) < 0.001) {
      this.applyVolume(next);
      onDone?.();
      return;
    }

    const fadeId = this.fadeId;
    const startedAt = Date.now();
    const finish = () => {
      if (fadeId !== this.fadeId) return;
      const done = this.fadeDone;
      this.applyVolume(next);
      this.clearFade();
      done?.();
    };

    this.fadeDone = onDone ?? null;
    this.fadeTimer = setInterval(() => {
      if (fadeId !== this.fadeId) return;
      const progress = Math.min(1, (Date.now() - startedAt) / durationMs);
      this.applyVolume(start + (next - start) * progress);
      if (progress >= 1) finish();
    }, BREATHING_AMBIENCE_FADE_STEP_MS);
    // Safety net: if the interval never runs (throttled tab / fake timers), snap
    // to the target volume instead of leaving the ambience stuck at 0.
    this.fadeGuard = setTimeout(finish, durationMs + FADE_GUARD_MS);
  }

  /** Autoplay policy is the only failure a new user gesture can actually fix. */
  private isGestureRetryable(error: unknown): boolean {
    const name = error instanceof DOMException || error instanceof Error ? error.name : "";
    return name === "NotAllowedError";
  }

  private armGestureRetry(): void {
    if (!this.shouldBePlaying || !this.wantsPlayback || this.gestureRetryArmed) return;
    if (typeof document === "undefined") return;
    this.gestureRetryArmed = true;
    const retry = () => {
      this.disarmGestureRetry();
      if (!this.wantsPlayback || !this.shouldBePlaying) return;
      // Retry from a real user gesture: that is what autoplay policy requires.
      this.safePlay();
    };
    this.gestureRetryHandler = retry;
    document.addEventListener("pointerdown", retry, true);
    document.addEventListener("keydown", retry, true);
  }

  private disarmGestureRetry(): void {
    if (!this.gestureRetryArmed) return;
    this.gestureRetryArmed = false;
    if (this.gestureRetryHandler && typeof document !== "undefined") {
      document.removeEventListener("pointerdown", this.gestureRetryHandler, true);
      document.removeEventListener("keydown", this.gestureRetryHandler, true);
    }
    this.gestureRetryHandler = null;
  }

  /** Classify the element state right after play() resolved. */
  private describePlayback(audio: HTMLAudioElement): BreathingPlaybackResult {
    if (this.muted || audio.muted) {
      return { state: "muted", detail: "Suara alam sedang dalam mode bisu." };
    }
    if (this.volume === 0) {
      return { state: "silent", detail: "Volume suara alam 0%." };
    }
    if (audio.paused) {
      return { state: "error", detail: "Pemutaran berhenti setelah dimulai." };
    }
    return { state: "playing" };
  }

  /** Map a play() rejection / throw to an honest UI status. */
  private describeFailure(error: unknown, audio: HTMLAudioElement | null): BreathingPlaybackResult {
    const name =
      error instanceof DOMException || error instanceof Error ? error.name : "Error";
    const message = error instanceof Error ? error.message : String(error ?? "");
    const mediaMessage = audio?.error?.message ?? "";
    const detail = (mediaMessage || message || name).trim();
    if (name === "NotAllowedError") {
      return { state: "blocked", detail: detail || "Pemutaran diblokir browser." };
    }
    if (name === "NotSupportedError") {
      return { state: "unsupported", detail: detail || "Format audio tidak didukung." };
    }
    return { state: "error", detail: detail.includes(name) ? detail : `${name}: ${detail}` };
  }

  /** Calls play() synchronously so the Start click keeps the user gesture. */
  private safePlay(): Promise<BreathingPlaybackResult> {
    const audio = this.ensureAudio();
    if (!audio) {
      return Promise.resolve({ state: "unsupported", detail: "Elemen audio tidak tersedia." });
    }
    const attempt = (this.playAttempt += 1);
    const onPlaying = () => {
      if (attempt === this.playAttempt) {
        this.disarmGestureRetry();
        if (this.shouldBePlaying) this.fadeTo(this.volume, BREATHING_AMBIENCE_FADE_IN_MS);
      }
      return this.describePlayback(audio);
    };
    let result: unknown;
    try {
      result = audio.play();
    } catch (error) {
      logPlaybackError("play", error, audio);
      // Permanent media/format errors must not re-trigger on every gesture.
      if (this.isGestureRetryable(error)) this.armGestureRetry();
      else this.disarmGestureRetry();
      return Promise.resolve(this.describeFailure(error, audio));
    }
    if (result && typeof (result as Promise<void>).then === "function") {
      return (result as Promise<void>).then(
        onPlaying,
        (error) => {
          logPlaybackError("play", error, audio);
          if (attempt === this.playAttempt) {
            if (this.isGestureRetryable(error)) this.armGestureRetry();
            else this.disarmGestureRetry();
          }
          return this.describeFailure(error, audio);
        },
      );
    }
    return Promise.resolve(onPlaying());
  }

  private safePause(): void {
    if (!this.audio) return;
    try {
      this.audio.pause();
    } catch {
      /* ignore */
    }
  }

  /** Begin (or restart) ambience, fading in. Must be called from a user gesture. */
  start(): Promise<BreathingPlaybackResult> {
    this.wantsPlayback = true;
    this.shouldBePlaying = true;
    this.pausePending = false;
    this.stopPending = false;
    this.clearFade();
    const audio = this.ensureAudio();
    if (audio) {
      try {
        audio.loop = true; // keep looping for the whole session
        audio.muted = this.muted;
      } catch {
        /* ignore */
      }
    }
    this.rewind();
    this.applyVolume(0);
    return this.safePlay();
  }

  /** Fade out, then pause while keeping the position for `resume()`. */
  pause(): void {
    if (!this.wantsPlayback) return;
    if (this.pausePending) return;
    this.shouldBePlaying = false;
    this.disarmGestureRetry(); // a paused session must not auto-retry on gestures
    this.playAttempt += 1; // invalidate any in-flight play() side effects
    this.pausePending = true;
    this.stopPending = false;
    this.fadeTo(0, BREATHING_AMBIENCE_FADE_OUT_MS, () => {
      if (!this.pausePending) return;
      this.pausePending = false;
      this.safePause();
      this.applyVolume(this.volume);
    });
  }

  /** Cancel any pause fade, fade back in and continue from the current position. */
  resume(): Promise<BreathingPlaybackResult> {
    if (!this.wantsPlayback) {
      return Promise.resolve({ state: "error", detail: "Sesi suara alam belum aktif." });
    }
    const wasPausing = this.pausePending;
    this.shouldBePlaying = true;
    this.pausePending = false;
    this.stopPending = false;
    this.clearFade();
    if (!wasPausing) this.applyVolume(0);
    return this.safePlay();
  }

  /** Fade out, pause and rewind. A later `resume()` is ignored unless `start()` runs. */
  stop(): void {
    this.wantsPlayback = false;
    this.shouldBePlaying = false;
    this.pausePending = false;
    this.disarmGestureRetry();
    this.playAttempt += 1; // stale play() handlers must not re-arm retries
    if (this.stopPending) return;
    if (!this.audio) {
      this.clearFade();
      return;
    }
    this.stopPending = true;
    this.fadeTo(0, BREATHING_AMBIENCE_FADE_OUT_MS, () => {
      if (!this.stopPending) return;
      this.stopPending = false;
      this.safePause();
      this.rewind();
      this.applyVolume(this.volume);
    });
  }

  setVolume(value: number): void {
    this.volume = clampVolume(value);
    // While a pause/stop fade is running, keep it going; the new target is
    // applied once playback has settled (avoids canceling a pending pause).
    if (this.pausePending || this.stopPending) return;
    this.clearFade();
    this.applyVolume(this.volume);
  }

  getVolume(): number {
    return this.volume;
  }

  setMuted(value: boolean): void {
    this.muted = value === true;
    if (this.audio) {
      try {
        this.audio.muted = this.muted;
      } catch {
        /* ignore */
      }
    }
  }

  getMuted(): boolean {
    return this.muted;
  }

  restore(prefs: BreathingAmbiencePrefs): void {
    this.setVolume(prefs.volume);
    this.setMuted(prefs.muted);
  }

  /** Immediate teardown (leaving the page): no fade, no pending timers. */
  cleanup(): void {
    this.wantsPlayback = false;
    this.shouldBePlaying = false;
    this.pausePending = false;
    this.stopPending = false;
    this.disarmGestureRetry();
    this.playAttempt += 1;
    this.clearFade();
    this.safePause();
    this.rewind();
    if (this.audio) {
      try {
        this.audio.removeAttribute("src"); // release; no load() to stay environment-safe
      } catch {
        /* ignore */
      }
    }
    this.audio = null;
  }
}
