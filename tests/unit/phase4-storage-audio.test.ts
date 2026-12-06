import { describe, it, expect, beforeEach, vi } from "vitest";
import { activeKey, claimCompletionOnce, clearPersistedSession, loadPersistedSession, newSessionId, savePersistedSession } from "@/features/focus/storage";
import { TimerAudio, soundUrlFor, TIMER_SOUND_FILES } from "@/lib/audio/timer-sounds";
import { createIdleSession, startSession } from "@/features/focus/timer-engine";

function createLocalStorageStub(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k) ?? null : null),
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => { map.delete(k); },
    setItem: (k: string, v: string) => { map.set(k, String(v)); },
  };
}

function installLocalStorage() {
  const stub = createLocalStorageStub();
  vi.stubGlobal("localStorage", stub);
  Object.defineProperty(window, "localStorage", { value: stub, configurable: true });
  return stub;
}

describe("Phase 4 — safe local persistence, per-user", () => {
  beforeEach(() => { installLocalStorage(); });

  it("per-user key separation; guest separate", () => {
    expect(activeKey("u1")).not.toBe(activeKey("u2"));
    expect(activeKey("u1")).toContain("u1");
    expect(activeKey(null)).toContain("guest");
    expect(activeKey(null)).not.toBe(activeKey("u1"));
  });

  it("save + load roundtrip; clear", () => {
    const s = startSession(createIdleSession({ id: "x", mode: "pomodoro", sessionType: "focus", plannedDurationSeconds: 1500 }), 1000);
    savePersistedSession("u1", s);
    expect(loadPersistedSession("u1")?.id).toBe("x");
    expect(loadPersistedSession("u2")).toBeNull();
    expect(loadPersistedSession("u1")?.status).toBe("running");
    clearPersistedSession("u1");
    expect(loadPersistedSession("u1")).toBeNull();
  });

  it("invalid/corrupt localStorage ignored", () => {
    window.localStorage.setItem(activeKey("u1"), "{not json");
    expect(loadPersistedSession("u1")).toBeNull();
    window.localStorage.setItem(activeKey("u1"), JSON.stringify({ version: 1, bogus: true }));
    expect(loadPersistedSession("u1")).toBeNull();
  });

  it("no persisted data leaks across users", () => {
    const s = startSession(createIdleSession({ id: "x", mode: "custom", sessionType: "focus", plannedDurationSeconds: 600 }), 1);
    savePersistedSession("alice", s);
    expect(loadPersistedSession("bob")).toBeNull();
  });
});

describe("Phase 4 — completion dedupe (no duplicate audio/record)", () => {
  beforeEach(() => { installLocalStorage(); });

  it("claimCompletionOnce returns true only once per session+kind", () => {
    expect(claimCompletionOnce("u", "sess1", "completed:focusComplete")).toBe(true);
    expect(claimCompletionOnce("u", "sess1", "completed:focusComplete")).toBe(false);
    expect(claimCompletionOnce("u", "sess1", "completed:breakComplete")).toBe(true);
    expect(claimCompletionOnce("u", "sess2", "completed:focusComplete")).toBe(true);
    expect(claimCompletionOnce("other", "sess1", "completed:focusComplete")).toBe(true);
  });
});

describe("Phase 4 — session id", () => {
  it("unique UUID", () => {
    const a = newSessionId(); const b = newSessionId();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });
});

describe("Phase 4 — audio fallback + cleanup", () => {
  it("sound asset mapping", () => {
    expect(TIMER_SOUND_FILES.focusComplete).toBe("/audio/timer/focus-complete.wav");
    expect(TIMER_SOUND_FILES.breakComplete).toBe("/audio/timer/break-complete.wav");
    expect(TIMER_SOUND_FILES.timerComplete).toBe("/audio/timer/timer-complete.mp3");
    expect(soundUrlFor("focusComplete")).toBe(TIMER_SOUND_FILES.focusComplete);
  });

  it("missing file / no Audio => no throw, returns false", async () => {
    const a = new TimerAudio();
    a.setPrefs({ enabled: true, volume: 0.5 });
    const result = await a.play("focusComplete");
    expect(result).toBe(false);
    expect(() => a.cleanup()).not.toThrow();
  });

  it("sound off => no play", async () => {
    const a = new TimerAudio(); a.setPrefs({ enabled: false, volume: 1 });
    expect(await a.play("timerComplete")).toBe(false);
    expect(() => { a.stop(); a.cleanup(); }).not.toThrow();
  });
});
