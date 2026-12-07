// Breathing ambience (Daynest v1.1). Nature sound for breathing sessions.
// Source file is provided separately: public/audio/breathing/nature-ambience.mp3
// Missing / unplayable audio must NEVER break the breathing session itself.

export const BREATHING_AMBIENCE_SRC = "/audio/breathing/nature-ambience.mp3";
export const BREATHING_AMBIENCE_DEFAULT_VOLUME = 0.5;
export const BREATHING_AMBIENCE_STORAGE_KEY = "daynest.breathing.ambience";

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

/**
 * Framework-free ambience controller.
 * start(): play + loop from current position. pause(): pause. resume(): play.
 * stop(): pause + rewind. Missing audio file / blocked autoplay / decode
 * errors are swallowed; nothing here ever rejects.
 */
export class BreathingAmbience {
  private audio: HTMLAudioElement | null = null;
  private volume = BREATHING_AMBIENCE_DEFAULT_VOLUME;
  private muted = false;
  private wantsPlayback = false;

  constructor(
    private readonly src: string = BREATHING_AMBIENCE_SRC,
    private readonly audioFactory: AudioFactory = defaultAudioFactory,
  ) {}

  private ensureAudio(): HTMLAudioElement | null {
    if (this.audio) return this.audio;
    let audio: HTMLAudioElement;
    try {
      audio = this.audioFactory(this.src);
    } catch {
      return null; // audio unsupported; breathing continues silently
    }
    try {
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = clampVolume(this.volume);
      audio.muted = this.muted;
      // Never let a missing/errored asset surface as a session failure.
      audio.addEventListener("error", () => {
        /* silent: file not uploaded yet / unsupported / offline */
      });
      audio.addEventListener("stalled", () => {
        /* silent */
      });
      audio.addEventListener("abort", () => {
        /* silent */
      });
    } catch {
      // Some environments expose a partial Audio implementation; ignore.
    }
    this.audio = audio;
    return audio;
  }

  private safePlay(): void {
    const audio = this.ensureAudio();
    if (!audio) return;
    try {
      const result: unknown = audio.play();
      if (result && typeof (result as Promise<void>).catch === "function") {
        (result as Promise<void>).catch(() => {
          /* autoplay blocked / file missing / decode error; session unaffected */
        });
      }
    } catch {
      /* sync throw (e.g. Not implemented / no source); session unaffected */
    }
  }

  private safePause(): void {
    if (!this.audio) return;
    try {
      this.audio.pause();
    } catch {
      /* ignore */
    }
  }

  /** Begin (or restart) ambience. Must be called from a user gesture. */
  start(): void {
    this.wantsPlayback = true;
    const audio = this.ensureAudio();
    if (audio) {
      try {
        audio.volume = clampVolume(this.volume);
        audio.muted = this.muted;
        audio.currentTime = 0; // restart per session; throw-safe for unloaded media
      } catch {
        /* currentTime may throw before metadata; safe to continue */
      }
    }
    this.safePlay();
  }

  pause(): void {
    if (!this.wantsPlayback) return;
    this.safePause();
  }

  resume(): void {
    if (!this.wantsPlayback) return;
    this.safePlay();
  }

  stop(): void {
    this.wantsPlayback = false;
    this.safePause();
    if (this.audio) {
      try {
        this.audio.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
  }

  setVolume(value: number): void {
    this.volume = clampVolume(value);
    if (this.audio) {
      try {
        this.audio.volume = this.volume;
      } catch {
        /* ignore */
      }
    }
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

  cleanup(): void {
    this.stop();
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
