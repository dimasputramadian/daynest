import { afterEach, describe, expect, it, vi } from "vitest";

import {
  BREATHING_AMBIENCE_FADE_IN_MS,
  BREATHING_AMBIENCE_FADE_OUT_MS,
  BREATHING_AMBIENCE_FADE_STEP_MS,
  BREATHING_AMBIENCE_SRC,
  BreathingAmbience,
  clampVolume,
} from "@/lib/audio/breathing-ambience";

function createMockAudio() {
  const calls = { play: 0, pause: 0 };
  let playImpl: () => unknown = () => Promise.resolve();
  const audio = {
    loop: false,
    preload: "",
    volume: 1,
    muted: false,
    currentTime: 42,
    src: BREATHING_AMBIENCE_SRC,
    addEventListener: vi.fn(),
    removeAttribute: vi.fn(),
    play: vi.fn(() => {
      calls.play += 1;
      return playImpl();
    }),
    pause: vi.fn(() => {
      calls.pause += 1;
    }),
  };
  return {
    audio: audio as unknown as HTMLAudioElement,
    calls,
    setPlayImpl(impl: () => unknown) {
      playImpl = impl;
    },
  };
}

function runFade(durationMs: number) {
  vi.advanceTimersByTime(durationMs + BREATHING_AMBIENCE_FADE_STEP_MS);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Daynest v1.1 breathing ambience", () => {
  it("uses the required nature ambience path (with a cache-busting version)", () => {
    expect(BREATHING_AMBIENCE_SRC).toContain("/audio/breathing/nature-ambience.mp3");
    // query keeps installed service-worker caches from serving an old asset
    expect(BREATHING_AMBIENCE_SRC).toMatch(/\?v=\d+$/);
  });

  it("reports muted/silent/playing honestly instead of always claiming success", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    await expect(ambience.start()).resolves.toMatchObject({ state: "playing" });

    ambience.setMuted(true);
    await expect(ambience.resume()).resolves.toMatchObject({ state: "muted" });

    ambience.setMuted(false);
    ambience.setVolume(0);
    await expect(ambience.resume()).resolves.toMatchObject({ state: "silent" });

    ambience.cleanup();
  });

  it("reports blocked autoplay and media failures with a detail", async () => {
    vi.useFakeTimers();
    const blocked = createMockAudio();
    blocked.setPlayImpl(() => Promise.reject(new DOMException("Playback blocked", "NotAllowedError")));
    const a1 = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => blocked.audio);
    await expect(a1.start()).resolves.toMatchObject({ state: "blocked" });

    const missing = createMockAudio();
    missing.setPlayImpl(() => Promise.reject(new DOMException("No source", "NotSupportedError")));
    const a2 = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => missing.audio);
    await expect(a2.start()).resolves.toMatchObject({ state: "unsupported" });

    const broken = createMockAudio();
    broken.setPlayImpl(() => Promise.reject(new Error("decode failed")));
    const a3 = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => broken.audio);
    await expect(a3.start()).resolves.toMatchObject({ state: "error" });
  });

  it("clampVolume keeps 0..1 and rejects NaN", () => {
    expect(clampVolume(-1)).toBe(0);
    expect(clampVolume(2)).toBe(1);
    expect(clampVolume(0.3)).toBe(0.3);
    expect(clampVolume(Number.NaN)).toBe(0.5);
  });

  it("start loops + plays from user gesture and fades in to the target volume", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    ambience.setVolume(0.4);
    ambience.setMuted(false);

    let beginPlayback!: () => void;
    mock.setPlayImpl(() => new Promise<void>((resolve) => { beginPlayback = resolve; }));
    const played = ambience.start();
    runFade(BREATHING_AMBIENCE_FADE_IN_MS);
    expect(mock.audio.loop).toBe(true);
    expect(mock.audio.currentTime).toBe(0);
    expect(mock.calls.play).toBe(1);
    expect(mock.audio.volume).toBe(0);
    beginPlayback();
    await played;
    vi.advanceTimersByTime(BREATHING_AMBIENCE_FADE_IN_MS / 2);
    expect(mock.audio.volume).toBeCloseTo(0.2);

    runFade(BREATHING_AMBIENCE_FADE_IN_MS);
    expect(mock.audio.volume).toBe(0.4);
  });

  it("pause fades out then pauses without rewinding", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    await ambience.start();
    runFade(BREATHING_AMBIENCE_FADE_IN_MS);
    mock.audio.currentTime = 8;
    ambience.pause();

    expect(mock.calls.pause).toBe(0); // still fading out
    runFade(BREATHING_AMBIENCE_FADE_OUT_MS);
    expect(mock.calls.pause).toBe(1);
    expect(mock.audio.currentTime).toBe(8); // pause leaves position untouched
    expect(mock.audio.volume).toBe(0.5); // restored for the next fade-in
  });

  it("resume fades back in without resetting position; stop fades out + rewinds", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    await ambience.start();
    runFade(BREATHING_AMBIENCE_FADE_IN_MS);
    mock.audio.currentTime = 12;
    ambience.pause();
    runFade(BREATHING_AMBIENCE_FADE_OUT_MS);

    await ambience.resume();
    expect(mock.calls.play).toBe(2);
    expect(mock.audio.currentTime).toBe(12); // resume keeps position
    expect(mock.audio.volume).toBe(0);
    runFade(BREATHING_AMBIENCE_FADE_IN_MS);
    expect(mock.audio.volume).toBe(0.5);

    ambience.stop();
    runFade(BREATHING_AMBIENCE_FADE_OUT_MS);
    expect(mock.calls.pause).toBe(2);
    expect(mock.audio.currentTime).toBe(0);

    // stopped session can't resume
    await ambience.resume();
    expect(mock.calls.play).toBe(2);
  });

  it("resume during a pause fade cancels the pending pause and fades back in", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    await ambience.start();
    runFade(BREATHING_AMBIENCE_FADE_IN_MS);
    ambience.pause();
    vi.advanceTimersByTime(BREATHING_AMBIENCE_FADE_STEP_MS * 3);
    await ambience.resume();
    runFade(BREATHING_AMBIENCE_FADE_OUT_MS);

    expect(mock.calls.pause).toBe(0); // pause fade was canceled
    expect(mock.calls.play).toBe(2);
  });

  it("safety guard reaches the target volume even if interval ticks are throttled", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);
    ambience.setVolume(0.6);
    const intervalSpy = vi.spyOn(globalThis, "setInterval").mockImplementation(
      () => 1 as unknown as ReturnType<typeof setInterval>,
    );

    await ambience.start();
    expect(mock.audio.volume).toBe(0);
    vi.advanceTimersByTime(BREATHING_AMBIENCE_FADE_IN_MS + 300);

    expect(mock.audio.volume).toBe(0.6); // guard fired; never stuck at 0
    intervalSpy.mockRestore();
    ambience.cleanup();
  });

  it("retries playback on the next user gesture when autoplay was blocked", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    let attempts = 0;
    mock.setPlayImpl(() => {
      attempts += 1;
      return attempts === 1
        ? Promise.reject(new DOMException("Playback blocked", "NotAllowedError"))
        : Promise.resolve();
    });
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    ambience.start();
    expect(mock.calls.play).toBe(1);
    await Promise.resolve(); // flush the rejected play() promise
    await Promise.resolve();

    document.dispatchEvent(new Event("pointerdown"));
    expect(mock.calls.play).toBe(2);
    ambience.cleanup();
  });

  it("does not retry permanent format errors on later user gestures", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    mock.setPlayImpl(() => Promise.reject(new DOMException("bad format", "NotSupportedError")));
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    await expect(ambience.start()).resolves.toMatchObject({ state: "unsupported" });
    expect(mock.calls.play).toBe(1);

    document.dispatchEvent(new Event("pointerdown"));
    document.dispatchEvent(new Event("keydown"));
    await Promise.resolve();
    expect(mock.calls.play).toBe(1); // no indefinite retry loop

    ambience.cleanup();
  });

  it("does not retry generic media errors on later user gestures", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    mock.setPlayImpl(() => Promise.reject(new Error("MEDIA_ELEMENT_ERROR: Format error")));
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    await expect(ambience.start()).resolves.toMatchObject({ state: "error" });
    document.dispatchEvent(new Event("pointerdown"));
    expect(mock.calls.play).toBe(1);

    ambience.cleanup();
  });

  it("disarms a pending autoplay retry when paused, stopped or cleaned up", async () => {
    vi.useFakeTimers();
    const blocked = createMockAudio();
    blocked.setPlayImpl(() => Promise.reject(new DOMException("blocked", "NotAllowedError")));
    const paused = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => blocked.audio);

    await expect(paused.start()).resolves.toMatchObject({ state: "blocked" });
    paused.pause();
    document.dispatchEvent(new Event("pointerdown"));
    expect(blocked.calls.play).toBe(1);
    paused.cleanup();

    const stopped = createMockAudio();
    stopped.setPlayImpl(() => Promise.reject(new DOMException("blocked", "NotAllowedError")));
    const a2 = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => stopped.audio);
    await expect(a2.start()).resolves.toMatchObject({ state: "blocked" });
    a2.stop();
    document.dispatchEvent(new Event("pointerdown"));
    expect(stopped.calls.play).toBe(1);
    a2.cleanup();
  });

  it("mute + volume apply live; volume clamps", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);
    await ambience.start();
    runFade(BREATHING_AMBIENCE_FADE_IN_MS);

    ambience.setVolume(5);
    expect(ambience.getVolume()).toBe(1);
    expect(mock.audio.volume).toBe(1);
    ambience.setVolume(0.25);
    expect(mock.audio.volume).toBe(0.25);

    ambience.setMuted(true);
    expect(mock.audio.muted).toBe(true);
    expect(ambience.getMuted()).toBe(true);
    ambience.setMuted(false);
    expect(mock.audio.muted).toBe(false);
  });

  it("muted session still plays (silently) and pause/resume still sync", async () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);
    ambience.setMuted(true);
    await ambience.start();
    expect(mock.calls.play).toBe(1);
    expect(mock.audio.muted).toBe(true);
    runFade(BREATHING_AMBIENCE_FADE_IN_MS);

    ambience.pause();
    runFade(BREATHING_AMBIENCE_FADE_OUT_MS);
    await ambience.resume();
    expect(mock.calls.play).toBe(2);
  });

  it("missing / unplayable audio never breaks: rejected play, sync throw, bad factory", async () => {
    vi.useFakeTimers();
    // rejected promise (e.g. 404 / NotSupportedError / autoplay block)
    const mockReject = createMockAudio();
    mockReject.setPlayImpl(() => Promise.reject(new Error("NotSupportedError: file missing")));
    const a1 = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mockReject.audio);
    expect(() => a1.start()).not.toThrow();
    await Promise.resolve(); // flush rejection; swallowed
    a1.pause();
    a1.resume();
    a1.stop();

    // synchronous throw
    const mockThrow = createMockAudio();
    mockThrow.setPlayImpl(() => {
      throw new Error("Not implemented");
    });
    const a2 = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mockThrow.audio);
    expect(() => a2.start()).not.toThrow();
    expect(() => a2.pause()).not.toThrow();
    expect(() => a2.stop()).not.toThrow();

    // constructor throw
    const a3 = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => {
      throw new Error("no Audio");
    });
    expect(() => a3.start()).not.toThrow();
    expect(() => a3.pause()).not.toThrow();
    expect(() => a3.resume()).not.toThrow();
    expect(() => a3.stop()).not.toThrow();
    expect(() => a3.cleanup()).not.toThrow();
  });

  it("cleanup stops immediately, releases the source, and cancels fades", () => {
    vi.useFakeTimers();
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);
    ambience.start();
    // cleanup must not wait for the fade-out (leaving the page)
    ambience.cleanup();
    expect(mock.calls.pause).toBeGreaterThan(0);
    expect(mock.audio.removeAttribute).toHaveBeenCalledWith("src");
    vi.advanceTimersByTime(BREATHING_AMBIENCE_FADE_OUT_MS + 100);
    expect(mock.calls.pause).toBe(1); // no late pause from a pending fade
    expect(() => ambience.start()).not.toThrow(); // can restart cleanly; audio recreated or reused
  });
});
