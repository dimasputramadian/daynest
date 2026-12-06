// Timer notification sounds (FR-14). No external audio API. Files provided manually.
// Graceful fallback when file missing / decode fails / autoplay blocked. No duplicate playback.

export const TIMER_SOUND_FILES = {
  focusComplete: "/audio/timer/focus-complete.wav",
  breakComplete: "/audio/timer/break-complete.wav",
  timerComplete: "/audio/timer/timer-complete.mp3",
} as const;

export type TimerSoundKind = keyof typeof TIMER_SOUND_FILES;

const TIMER_SOUND_KINDS: readonly TimerSoundKind[] = ["focusComplete", "breakComplete", "timerComplete"];

export function isTimerSoundKind(v: unknown): v is TimerSoundKind {
  return typeof v === "string" && (TIMER_SOUND_KINDS as readonly string[]).includes(v);
}

/**
 * Resolve a sound URL. Never returns undefined / "undefined".
 * Unknown kind falls back to timerComplete; caller should guard `kind`.
 */
export function soundUrlFor(kind: TimerSoundKind | undefined | null): string {
  if (!isTimerSoundKind(kind)) return TIMER_SOUND_FILES.timerComplete;
  return TIMER_SOUND_FILES[kind] ?? TIMER_SOUND_FILES.timerComplete;
}

const availabilitySuccessCache = new Map<string, Promise<boolean>>();

/**
 * Check if an audio asset is reachable (HEAD). Never throws. No `undefined` URL.
 * Only *successful* checks are cached; failures are NOT cached permanently so a
 * temporarily missing file can be retried later.
 */
export function soundAvailable(url: string | undefined | null): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (!url || typeof url !== "string" || url === "undefined" || url.trim() === "") return Promise.resolve(false);
  const cached = availabilitySuccessCache.get(url);
  if (cached) return cached;
  const p = (async () => {
    try {
      const res = await fetch(url, { method: "HEAD" });
      return res.ok;
    } catch {
      return false;
    }
  })();
  // cache only success; never cache failure
  p.then((ok) => { if (ok) availabilitySuccessCache.set(url, Promise.resolve(true)); }).catch(() => { /* noop */ });
  return p;
}

export type AudioPrefs = { enabled: boolean; volume: number };

function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0.6;
  return Math.max(0, Math.min(1, v));
}

/** Surface real playback errors in development (NotAllowedError, NotSupportedError, decode, etc.). */
function logPlaybackError(where: string, err: unknown): void {
  if (process.env.NODE_ENV === "development") {
    const name = err instanceof DOMException ? err.name : err instanceof Error ? err.name : "Error";
    console.error(`[timer-audio] ${where}: ${name}`, err);
  }
}

/**
 * Owns one HTMLAudioElement per kind; cleanup on unmount.
 * Caller dedupes completion events; we also guard re-entrancy.
 */
export class TimerAudio {
  private elements = new Map<string, HTMLAudioElement>();
  private playing = new Set<string>();
  private prefs: AudioPrefs = { enabled: true, volume: 0.6 };
  private audioContext: AudioContext | null = null;

  setPrefs(prefs: AudioPrefs): void {
    this.prefs = { enabled: prefs.enabled, volume: clampVolume(prefs.volume) };
    for (const el of this.elements.values()) el.volume = this.prefs.volume;
  }

  /**
   * Prepare/resume AudioContext. Must be called synchronously within a user gesture
   * (Start, Resume, Preview) to satisfy browser autoplay restrictions. Never throws.
   */
  prepare(): void {
    if (typeof window === "undefined") return;
    try {
      type AudioContextCtor = typeof AudioContext;
      const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
      const Ctx = w.AudioContext ?? w.webkitAudioContext;
      if (Ctx && !this.audioContext) this.audioContext = new Ctx();
      if (this.audioContext && this.audioContext.state === "suspended") {
        void this.audioContext.resume().catch((err) => logPlaybackError("AudioContext.resume", err));
      }
    } catch (err) {
      logPlaybackError("prepare", err);
    }
  }

  private getElement(kind: TimerSoundKind): HTMLAudioElement | null {
    if (typeof window === "undefined" || typeof Audio === "undefined") return null;
    const url = soundUrlFor(kind);
    if (!url || url === "undefined") return null;
    let el = this.elements.get(url);
    if (!el) {
      el = new Audio(url);
      el.preload = "auto";
      el.volume = this.prefs.volume;
      // timer continues; log decode/playback errors in development
      el.addEventListener("error", (event) => { logPlaybackError("audio error", event); });
      this.elements.set(url, el);
    }
    return el;
  }

  /**
   * Play once. Returns promise resolving false on missing/blocked; never throws.
   * Calls playback directly; does NOT `await soundAvailable` first (preserves user gesture).
   * `volume` option is per-play only; global prefs are not overwritten.
   */
  async play(kind: TimerSoundKind | undefined | null, opts?: { force?: boolean; volume?: number }): Promise<boolean> {
    if (!isTimerSoundKind(kind)) return false; // never fetch undefined
    if (!this.prefs.enabled && !opts?.force) return false;
    const el = this.getElement(kind);
    if (!el) return false;
    const url = soundUrlFor(kind);
    if (!url || url === "undefined") return false;
    if (this.playing.has(url) && !opts?.force) return false; // re-entrancy guard
    this.prepare();
    let playPromise: Promise<void>;
    try {
      el.currentTime = 0;
      el.volume = clampVolume(opts?.volume ?? this.prefs.volume);
      this.playing.add(url);
      playPromise = el.play(); // called directly; NOT after `await soundAvailable`
    } catch (err) {
      logPlaybackError("play", err);
      return false;
    }
    let played = false;
    try {
      await playPromise; played = true;
    } catch (err) {
      // browser autoplay restriction (NotAllowedError) / decode (NotSupportedError) / missing
      logPlaybackError("play", err); played = false;
    }
    // optional availability check AFTER playback has already been called; failure not cached
    let available = true;
    try { available = await soundAvailable(url); } catch { available = false; }
    el.volume = this.prefs.volume; // restore prefs after any per-play override
    // allow future plays once ended
    el.addEventListener("ended", () => this.playing.delete(url), { once: true });
    // safety clear
    setTimeout(() => this.playing.delete(url), 5000);
    return played && available;
  }

  /**
   * Preview (user gesture). Plays even if `enabled` false. Playback called directly.
   * Does NOT modify latest prefs (`enabled`/`volume`); uses `volume` per-play only.
   */
  async preview(kind: TimerSoundKind | undefined | null, volume: number): Promise<boolean> {
    if (!isTimerSoundKind(kind)) return false;
    this.prepare();
    return this.play(kind, { force: true, volume });
  }

  stop(): void {
    for (const el of this.elements.values()) {
      try { el.pause(); el.currentTime = 0; } catch { /* ignore */ }
    }
    this.playing.clear();
  }

  cleanup(): void {
    this.stop();
    for (const el of this.elements.values()) {
      try { el.removeAttribute("src"); el.load(); } catch { /* ignore */ }
    }
    this.elements.clear();
    this.playing.clear();
    if (this.audioContext) {
      const ctx = this.audioContext;
      this.audioContext = null;
      void ctx.close().catch(() => { /* ignore */ });
    }
  }
}
