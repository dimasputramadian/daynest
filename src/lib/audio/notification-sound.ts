// In-app notification chime (Daynest v1.1).
// Plays ONE short sound for a batch of new in-app notifications while the app is
// active: overdue task notifications (user) and new feedback (admin).
// Missing / unplayable audio must never break notifications. No preload at mount.

// Older service workers intercept /audio/ and turn valid Range responses into
// 504s when their cache writes fail. Serve this chime outside that prefix.
export const IN_APP_NOTIFICATION_SOUND_SRC = "/sounds/notifications/in-app-notification.mp3";
export const IN_APP_NOTIFICATION_SOUND_STORAGE_KEY = "daynest.notifications.in-app-sound";
export const IN_APP_NOTIFICATION_SOUND_DEFAULT_ENABLED = true;
export const IN_APP_NOTIFICATION_SOUND_VOLUME = 0.7;

const CLAIM_PREFIX = "daynest.notifications.in-app-sound.claim:";
const CLAIM_TTL_MS = 24 * 60 * 60 * 1000;
const PRUNE_INTERVAL_MS = 60 * 60 * 1000;

let lastPruneAt = 0;

/** Per-device preference. Defaults to enabled when storage is unavailable. */
export function readNotificationSoundEnabled(): boolean {
  if (typeof window === "undefined") return IN_APP_NOTIFICATION_SOUND_DEFAULT_ENABLED;
  try {
    const raw = window.localStorage.getItem(IN_APP_NOTIFICATION_SOUND_STORAGE_KEY);
    if (raw === "off") return false;
    if (raw === "on") return true;
    return IN_APP_NOTIFICATION_SOUND_DEFAULT_ENABLED;
  } catch {
    return IN_APP_NOTIFICATION_SOUND_DEFAULT_ENABLED;
  }
}

export function writeNotificationSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(IN_APP_NOTIFICATION_SOUND_STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // localStorage unavailable; the in-memory toggle still works for this session.
  }
}

function pruneClaims(storage: Storage, now: number): void {
  if (now - lastPruneAt < PRUNE_INTERVAL_MS) return;
  lastPruneAt = now;
  try {
    const stale: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (!key || !key.startsWith(CLAIM_PREFIX)) continue;
      const claimedAt = Number(storage.getItem(key));
      if (!Number.isFinite(claimedAt) || now - claimedAt > CLAIM_TTL_MS) stale.push(key);
    }
    for (const key of stale) storage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/**
 * Cross-tab claim: only the first tab that sees this notification id plays the
 * chime. Returns true when this tab may play. Storage failure allows playback
 * (the sound is a nicety; the in-app notification itself is unaffected).
 */
export function claimNotificationSoundOnce(notificationId: string, now: number = Date.now()): boolean {
  if (typeof window === "undefined" || !notificationId) return false;
  try {
    const storage = window.localStorage;
    const key = CLAIM_PREFIX + notificationId;
    if (storage.getItem(key) !== null) return false;
    storage.setItem(key, String(now));
    pruneClaims(storage, now);
    return true;
  } catch {
    return true;
  }
}

/**
 * New unread ids compared with the previous poll. `seen === null` means the
 * first successful load: baseline only, never play for existing notifications.
 */
export function newUnreadNotificationIds(
  seen: ReadonlySet<string> | null,
  notifications: ReadonlyArray<{ id: string; read_at: string | null }>,
): string[] {
  if (seen === null) return [];
  const ids: string[] = [];
  for (const notification of notifications) {
    if (notification.read_at === null && !seen.has(notification.id)) ids.push(notification.id);
  }
  return ids;
}

type AudioFactory = (src: string) => HTMLAudioElement;

function defaultAudioFactory(src: string): HTMLAudioElement {
  return new Audio(src);
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return IN_APP_NOTIFICATION_SOUND_VOLUME;
  return Math.max(0, Math.min(1, value));
}

/**
 * Lazy single-element chime controller. The Audio element is created only on the
 * first play/preview. Direct `play()` calls keep previews inside the user gesture;
 * automatic chimes stay silent when the browser blocks autoplay. Never throws.
 */
export class NotificationSound {
  private audio: HTMLAudioElement | null = null;
  private enabled = IN_APP_NOTIFICATION_SOUND_DEFAULT_ENABLED;
  private playing = false;
  private releaseTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly src: string = IN_APP_NOTIFICATION_SOUND_SRC,
    private readonly audioFactory: AudioFactory = defaultAudioFactory,
  ) {}

  setEnabled(enabled: boolean): void {
    this.enabled = enabled === true;
  }

  getEnabled(): boolean {
    return this.enabled;
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (this.audio) return this.audio;
    let audio: HTMLAudioElement;
    try {
      audio = this.audioFactory(this.src);
    } catch {
      return null;
    }
    try {
      audio.preload = "auto";
      audio.volume = IN_APP_NOTIFICATION_SOUND_VOLUME;
      audio.muted = false;
      audio.addEventListener("error", () => {
        /* silent: missing / decode error; notifications still work */
      });
      audio.addEventListener("stalled", () => {
        /* silent */
      });
      audio.addEventListener("abort", () => {
        /* silent */
      });
    } catch {
      /* partial Audio implementation; ignore */
    }
    this.audio = audio;
    return audio;
  }

  private release(): void {
    this.playing = false;
    if (this.releaseTimer !== null) {
      clearTimeout(this.releaseTimer);
      this.releaseTimer = null;
    }
  }

  private async start(volume: number, force: boolean): Promise<boolean> {
    if (this.playing) {
      if (!force) return false; // never overlap chimes
      this.safePause();
      this.release();
    }
    const audio = this.ensureAudio();
    if (!audio) return false;
    this.playing = true;
    try {
      audio.currentTime = 0;
      audio.volume = clampVolume(volume);
    } catch {
      /* currentTime may throw before metadata; safe to continue */
    }
    try {
      const result: unknown = audio.play(); // direct call keeps preview inside the gesture
      if (result && typeof (result as Promise<void>).then === "function") {
        await (result as Promise<void>);
      }
    } catch {
      // autoplay restriction / missing file / decode error: silent fallback
      this.release();
      return false;
    }
    try {
      audio.addEventListener("ended", () => this.release(), { once: true });
    } catch {
      /* ignore */
    }
    this.releaseTimer = setTimeout(() => this.release(), 5000);
    return true;
  }

  /** Play the chime if enabled. Returns false when disabled / blocked / missing. */
  async play(): Promise<boolean> {
    if (!this.enabled) return false;
    return this.start(IN_APP_NOTIFICATION_SOUND_VOLUME, false);
  }

  /** Settings preview (user gesture). Plays even when the preference is off. */
  async preview(volume: number = IN_APP_NOTIFICATION_SOUND_VOLUME): Promise<boolean> {
    return this.start(clampVolume(volume), true);
  }

  private safePause(): void {
    if (!this.audio) return;
    try {
      this.audio.pause();
    } catch {
      /* ignore */
    }
  }

  cleanup(): void {
    this.release();
    this.safePause();
    if (this.audio) {
      try {
        this.audio.currentTime = 0;
      } catch {
        /* ignore */
      }
      try {
        this.audio.removeAttribute("src"); // release; no load() to stay environment-safe
      } catch {
        /* ignore */
      }
    }
    this.audio = null;
  }
}
