import { describe, expect, it, vi } from "vitest";

import {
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

describe("Daynest v1.1 breathing ambience", () => {
  it("uses the required nature ambience path", () => {
    expect(BREATHING_AMBIENCE_SRC).toBe("/audio/breathing/nature-ambience.mp3");
  });

  it("clampVolume keeps 0..1 and rejects NaN", () => {
    expect(clampVolume(-1)).toBe(0);
    expect(clampVolume(2)).toBe(1);
    expect(clampVolume(0.3)).toBe(0.3);
    expect(clampVolume(Number.NaN)).toBe(0.5);
  });

  it("start loops + plays from user gesture; pause/resume/stop sync", () => {
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    ambience.setVolume(0.4);
    ambience.setMuted(false);

    ambience.start();
    expect(mock.audio.loop).toBe(true);
    expect(mock.audio.volume).toBe(0.4);
    expect(mock.audio.currentTime).toBe(0);
    expect(mock.calls.play).toBe(1);

    mock.audio.currentTime = 8;
    ambience.pause();
    expect(mock.calls.pause).toBe(1);
    // pause does not rewind
    expect(mock.audio.currentTime).toBe(8); // start rewinds; pause leaves position untouched
  });

  it("resume plays again without resetting position; stop pauses + rewinds", () => {
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);

    ambience.start();
    mock.audio.currentTime = 12;
    ambience.pause();
    ambience.resume();
    expect(mock.calls.play).toBe(2);
    expect(mock.audio.currentTime).toBe(12); // resume keeps position

    ambience.stop();
    expect(mock.calls.pause).toBe(2); // pause + stop pauses
    expect(mock.audio.currentTime).toBe(0);

    // stopped session can't resume
    ambience.resume();
    expect(mock.calls.play).toBe(2);
  });

  it("mute + volume apply live; volume clamps", () => {
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);
    ambience.start();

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

  it("muted session still plays (silently) and pause/resume still sync", () => {
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);
    ambience.setMuted(true);
    ambience.start();
    expect(mock.calls.play).toBe(1);
    expect(mock.audio.muted).toBe(true);
    ambience.pause();
    ambience.resume();
    expect(mock.calls.play).toBe(2);
  });

  it("missing / unplayable audio never breaks: rejected play, sync throw, bad factory", async () => {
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

  it("cleanup stops + releases; no session impact", () => {
    const mock = createMockAudio();
    const ambience = new BreathingAmbience(BREATHING_AMBIENCE_SRC, () => mock.audio);
    ambience.start();
    ambience.cleanup();
    expect(mock.calls.pause).toBeGreaterThan(0);
    expect(mock.audio.removeAttribute).toHaveBeenCalledWith("src");
    expect(() => ambience.start()).not.toThrow(); // can restart cleanly; audio recreated or reused
  });
});
