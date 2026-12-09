import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  claimNotificationSoundOnce,
  IN_APP_NOTIFICATION_SOUND_SRC,
  IN_APP_NOTIFICATION_SOUND_STORAGE_KEY,
  newUnreadNotificationIds,
  NotificationSound,
  readNotificationSoundEnabled,
  writeNotificationSoundEnabled,
} from "@/lib/audio/notification-sound";

function createMockAudio() {
  const listeners = new Map<string, Array<() => void>>();
  let playImpl: () => unknown = () => Promise.resolve();
  const audio = {
    preload: "",
    volume: 1,
    muted: false,
    currentTime: 0,
    addEventListener: vi.fn((event: string, handler: () => void) => {
      const handlers = listeners.get(event) ?? [];
      handlers.push(handler);
      listeners.set(event, handlers);
    }),
    removeAttribute: vi.fn(),
    play: vi.fn(() => playImpl()),
    pause: vi.fn(),
  };
  return {
    audio: audio as unknown as HTMLAudioElement,
    factory: vi.fn(() => audio as unknown as HTMLAudioElement),
    emit(event: string) {
      for (const handler of [...(listeners.get(event) ?? [])]) handler();
    },
    setPlayImpl(impl: () => unknown) {
      playImpl = impl;
    },
  };
}

function createLocalStorageStub(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => (map.has(key) ? map.get(key) ?? null : null),
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
  };
}

function installStorage(storage: Storage) {
  vi.stubGlobal("localStorage", storage);
  Object.defineProperty(window, "localStorage", { value: storage, configurable: true });
}

beforeEach(() => {
  installStorage(createLocalStorageStub());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Daynest v1.1 in-app notification sound", () => {
  it("serves the chime from a public path outside the legacy worker's audio cache", () => {
    expect(IN_APP_NOTIFICATION_SOUND_SRC).toBe("/sounds/notifications/in-app-notification.mp3");
    expect(existsSync(resolve("public", `.${IN_APP_NOTIFICATION_SOUND_SRC}`))).toBe(true);
  });

  it("persists the per-device on/off preference", () => {
    expect(readNotificationSoundEnabled()).toBe(true);
    writeNotificationSoundEnabled(false);
    expect(readNotificationSoundEnabled()).toBe(false);
    expect(window.localStorage.getItem(IN_APP_NOTIFICATION_SOUND_STORAGE_KEY)).toBe("off");
    writeNotificationSoundEnabled(true);
    expect(readNotificationSoundEnabled()).toBe(true);
    expect(window.localStorage.getItem(IN_APP_NOTIFICATION_SOUND_STORAGE_KEY)).toBe("on");
  });

  it("claims each notification id once across tabs", () => {
    expect(claimNotificationSoundOnce("a", 1_000)).toBe(true);
    expect(claimNotificationSoundOnce("a", 1_100)).toBe(false);
    expect(claimNotificationSoundOnce("b", 1_200)).toBe(true);
    expect(claimNotificationSoundOnce("", 1_300)).toBe(false);
  });

  it("selects only new unread notifications; the first load is a silent baseline", () => {
    const items = [
      { id: "a", read_at: null },
      { id: "b", read_at: null },
    ];
    expect(newUnreadNotificationIds(null, items)).toEqual([]);
    const seen = new Set(["a"]);
    expect(newUnreadNotificationIds(seen, items)).toEqual(["b"]);
    expect(newUnreadNotificationIds(seen, [{ id: "b", read_at: new Date().toISOString() }])).toEqual([]);
    expect(newUnreadNotificationIds(seen, [])).toEqual([]);
  });

  it("lazily creates one audio element and plays the chime only when enabled", async () => {
    const mock = createMockAudio();
    const sound = new NotificationSound(IN_APP_NOTIFICATION_SOUND_SRC, mock.factory);

    expect(mock.factory).not.toHaveBeenCalled(); // no preload at mount

    await expect(sound.play()).resolves.toBe(true);
    expect(mock.factory).toHaveBeenCalledTimes(1);
    expect(mock.audio.play).toHaveBeenCalledTimes(1);
    expect(mock.audio.currentTime).toBe(0);
    expect(mock.audio.volume).toBe(0.7);

    sound.setEnabled(false);
    await expect(sound.play()).resolves.toBe(false);
    expect(mock.audio.play).toHaveBeenCalledTimes(1); // no second playback

    // preview still works while the preference is off (user gesture) and
    // force-restarts if a chime is still active
    await expect(sound.preview()).resolves.toBe(true);
    expect(mock.audio.play).toHaveBeenCalledTimes(2);
  });

  it("prevents overlapping chimes and frees the guard after ended", async () => {
    const mock = createMockAudio();
    const sound = new NotificationSound(IN_APP_NOTIFICATION_SOUND_SRC, mock.factory);

    await expect(sound.play()).resolves.toBe(true);
    await expect(sound.play()).resolves.toBe(false); // already playing
    expect(mock.audio.play).toHaveBeenCalledTimes(1);

    mock.emit("ended");
    await expect(sound.play()).resolves.toBe(true);
    expect(mock.audio.play).toHaveBeenCalledTimes(2);
  });

  it("swallows autoplay / missing-file failures and recovers", async () => {
    const mock = createMockAudio();
    mock.setPlayImpl(() => Promise.reject(new Error("NotAllowedError")));
    const sound = new NotificationSound(IN_APP_NOTIFICATION_SOUND_SRC, mock.factory);

    await expect(sound.play()).resolves.toBe(false);
    mock.setPlayImpl(() => Promise.resolve());
    await expect(sound.play()).resolves.toBe(true);

    const broken = new NotificationSound(IN_APP_NOTIFICATION_SOUND_SRC, () => {
      throw new Error("no Audio");
    });
    await expect(broken.play()).resolves.toBe(false);
    await expect(broken.preview()).resolves.toBe(false);
    expect(() => broken.cleanup()).not.toThrow();
  });

  it("cleanup stops and releases the source", async () => {
    const mock = createMockAudio();
    const sound = new NotificationSound(IN_APP_NOTIFICATION_SOUND_SRC, mock.factory);
    await sound.play();

    sound.cleanup();
    expect(mock.audio.pause).toHaveBeenCalled();
    expect(mock.audio.currentTime).toBe(0);
    expect(mock.audio.removeAttribute).toHaveBeenCalledWith("src");

    await expect(sound.play()).resolves.toBe(true); // can recreate cleanly
    expect(mock.factory).toHaveBeenCalledTimes(2);
  });
});

describe("notification sound preference fallback", () => {
  it("defaults to enabled when storage throws", () => {
    const broken = createLocalStorageStub();
    broken.getItem = () => {
      throw new Error("blocked");
    };
    broken.setItem = () => {
      throw new Error("blocked");
    };
    installStorage(broken);

    expect(readNotificationSoundEnabled()).toBe(true);
    expect(() => writeNotificationSoundEnabled(false)).not.toThrow();
    expect(claimNotificationSoundOnce("c")).toBe(true); // storage unavailable: allow once
  });
});
