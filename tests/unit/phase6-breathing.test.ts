import { describe, it, expect } from "vitest";
import {
  activeElapsedMs,
  applyExpiry,
  AVAILABLE_TECHNIQUES,
  createIdleSession,
  currentPhase,
  cycleDurationMs,
  durationMsForMinutes,
  DURATIONS_MINUTES,
  easeSine,
  formatSeconds,
  getTechnique,
  ORB_MAX_SCALE,
  ORB_MIN_SCALE,
  orbScale,
  pauseSession,
  resetSession,
  resumeSession,
  resolveAvailableTechnique,
  sessionRemainingMs,
  startSession,
  stopSession,
  TECHNIQUES,
  type BreathingTechnique,
  type DurationMinutes,
} from "@/features/breathing/breathing-engine";

const T0 = 1_700_000_000_000;
const gentle = getTechnique("gentle");
const relaxed = getTechnique("relaxed");

function idle(technique: BreathingTechnique = gentle, minutes: DurationMinutes = 1) {
  return createIdleSession({ techniqueId: technique.id, durationMs: durationMsForMinutes(minutes) });
}

describe("Phase 6 - techniques", () => {
  it("Gentle is default-safe, no hold, available", () => {
    expect(gentle.available).toBe(true);
    expect(gentle.holdsBreath).toBe(false);
    expect(gentle.phases.map((p) => p.kind)).toEqual(["inhale", "exhale"]);
    expect(gentle.phases.every((p) => p.durationMs === 4000)).toBe(true);
  });

  it("Relaxed 4s inhale / 6s exhale, no hold, available", () => {
    expect(relaxed.available).toBe(true);
    expect(relaxed.holdsBreath).toBe(false);
    expect(relaxed.phases).toEqual([
      { kind: "inhale", durationMs: 4000 },
      { kind: "exhale", durationMs: 6000 },
    ]);
  });

  it("Box Breathing enabled after safety review (holds optional, 4-4-4-4)", () => {
    const box = getTechnique("box");
    expect(box.available).toBe(true);
    expect(box.holdsBreath).toBe(true);
    expect(box.phases).toEqual([
      { kind: "inhale", durationMs: 4000 },
      { kind: "hold", durationMs: 4000 },
      { kind: "exhale", durationMs: 4000 },
      { kind: "holdAfter", durationMs: 4000 },
    ]);
    expect(AVAILABLE_TECHNIQUES.map((t) => t.id)).toEqual(["gentle", "relaxed", "box"]);
  });

  it("resolves techniques by id and keeps gentle as fallback", () => {
    expect(resolveAvailableTechnique("box").id).toBe("box");
    expect(resolveAvailableTechnique("relaxed").id).toBe("relaxed");
    expect(resolveAvailableTechnique("gentle").id).toBe("gentle");
  });

  it("getTechnique falls back to gentle for unknown id", () => {
    // @ts-expect-error intentional invalid id
    expect(getTechnique("nope").id).toBe("gentle");
  });

  it("techniques with holds mark holdsBreath and holds remain optional by copy/UX", () => {
    expect(getTechnique("gentle").holdsBreath).toBe(false);
    expect(getTechnique("relaxed").holdsBreath).toBe(false);
    expect(getTechnique("box").holdsBreath).toBe(true);
    // default remains gentle (no holds)
    expect(getTechnique("gentle").id).toBe("gentle");
  });

  it("cycle duration sums phases", () => {
    expect(cycleDurationMs(gentle)).toBe(8000);
    expect(cycleDurationMs(relaxed)).toBe(10000);
    expect(cycleDurationMs(getTechnique("box"))).toBe(16000);
  });
});

describe("Phase 6 - durations", () => {
  it("supports 1, 3, 5 minutes", () => {
    expect([...DURATIONS_MINUTES]).toEqual([1, 3, 5]);
    expect(durationMsForMinutes(1)).toBe(60_000);
    expect(durationMsForMinutes(3)).toBe(180_000);
    expect(durationMsForMinutes(5)).toBe(300_000);
  });
});

describe("Phase 6 - timestamp session engine", () => {
  it("idle session has no elapsed and full remaining", () => {
    const s = idle(gentle, 1);
    expect(activeElapsedMs(s, T0)).toBe(0);
    expect(sessionRemainingMs(s, T0)).toBe(60_000);
  });

  it("running accumulates from timestamps (no drift)", () => {
    const s = startSession(idle(), T0);
    expect(activeElapsedMs(s, T0)).toBe(0);
    expect(activeElapsedMs(s, T0 + 2500)).toBe(2500);
    expect(sessionRemainingMs(s, T0 + 2500)).toBe(57_500);
  });

  it("background tab jump recomputes correctly, never negative", () => {
    const s = startSession(idle(gentle, 1), T0);
    expect(activeElapsedMs(s, T0 + 10_000_000)).toBe(10_000_000);
    expect(sessionRemainingMs(s, T0 + 10_000_000)).toBe(0);
  });

  it("pause freezes; resume excludes paused time", () => {
    let s = startSession(idle(gentle, 1), T0);
    s = pauseSession(s, T0 + 10_000);
    expect(s.status).toBe("paused");
    expect(activeElapsedMs(s, T0 + 999_999)).toBe(10_000); // paused time not counted
    s = resumeSession(s, T0 + 100_000); // resume 90s later
    expect(s.status).toBe("running");
    expect(activeElapsedMs(s, T0 + 100_500)).toBe(10_500);
    expect(sessionRemainingMs(s, T0 + 100_500)).toBe(49_500);
  });

  it("pause is a no-op unless running; resume no-op unless paused", () => {
    const s = idle();
    expect(pauseSession(s, T0)).toEqual(s);
    expect(resumeSession(s, T0)).toEqual(s);
  });

  it("applyExpiry completes a running session at its end; idempotent", () => {
    const s = startSession(idle(gentle, 1), T0);
    const before = applyExpiry(s, T0 + 59_999);
    expect(before.status).toBe("running");
    const done = applyExpiry(s, T0 + 60_000);
    expect(done.status).toBe("completed");
    expect(done.accumulatedMs).toBe(60_000);
    expect(done.segmentStartedAt).toBeNull();
    // idempotent
    expect(applyExpiry(done, T0 + 60_001)).toEqual(done);
    // paused sessions are not auto-expired
    const paused = pauseSession(startSession(idle(gentle, 1), T0), T0 + 60_000);
    expect(applyExpiry(paused, T0 + 999_999).status).toBe("paused");
  });

  it("reset / stop return to cleared idle without penalty", () => {
    const s = startSession(idle(gentle, 3), T0);
    const r = resetSession(s);
    expect(r.status).toBe("idle");
    expect(r.accumulatedMs).toBe(0);
    expect(r.segmentStartedAt).toBeNull();
    expect(sessionRemainingMs(r, T0)).toBe(180_000);
    expect(stopSession(s).status).toBe("idle");
  });
});

describe("Phase 6 - phase computation", () => {
  it("gentle: inhale then exhale within each 8s cycle", () => {
    const s = startSession(idle(gentle, 1), T0);
    expect(currentPhase(s, T0, gentle).kind).toBe("inhale");
    expect(currentPhase(s, T0 + 3999, gentle).kind).toBe("inhale");
    expect(currentPhase(s, T0 + 4000, gentle).kind).toBe("exhale");
    expect(currentPhase(s, T0 + 7999, gentle).kind).toBe("exhale");
    expect(currentPhase(s, T0 + 8000, gentle).kind).toBe("inhale"); // next cycle
    expect(currentPhase(s, T0 + 12000, gentle).kind).toBe("exhale");
  });

  it("relaxed exhale is 6s", () => {
    const s = startSession(idle(relaxed, 1), T0);
    expect(currentPhase(s, T0 + 4000, relaxed).kind).toBe("exhale");
    expect(currentPhase(s, T0 + 9999, relaxed).kind).toBe("exhale");
    expect(currentPhase(s, T0 + 10000, relaxed).kind).toBe("inhale");
  });

  it("box order inhale -> hold -> exhale -> holdAfter", () => {
    const box = getTechnique("box");
    const s = startSession(createIdleSession({ techniqueId: "box", durationMs: 60_000 }), T0);
    expect(currentPhase(s, T0, box).kind).toBe("inhale");
    expect(currentPhase(s, T0 + 4000, box).kind).toBe("hold");
    expect(currentPhase(s, T0 + 8000, box).kind).toBe("exhale");
    expect(currentPhase(s, T0 + 12000, box).kind).toBe("holdAfter");
    expect(currentPhase(s, T0 + 16000, box).kind).toBe("inhale");
  });

  it("phase countdown remaining + progress", () => {
    const s = startSession(idle(gentle, 1), T0);
    const p = currentPhase(s, T0 + 1000, gentle);
    expect(p.kind).toBe("inhale");
    expect(p.phaseElapsedMs).toBe(1000);
    expect(p.phaseRemainingMs).toBe(3000);
    expect(p.progress).toBeCloseTo(0.25, 5);
  });

  it("phase countdown never exceeds remaining session time", () => {
    // 1-minute session, gentle 8s cycle; end at t=60000 which is mid-cycle.
    const s = startSession(idle(gentle, 1), T0);
    const p = currentPhase(s, T0 + 59_000, gentle);
    expect(p.phaseRemainingMs).toBeLessThanOrEqual(1000);
    const atEnd = currentPhase(s, T0 + 60_000, gentle);
    expect(atEnd.phaseRemainingMs).toBe(0);
  });

  it("paused session freezes phase", () => {
    let s = startSession(idle(gentle, 1), T0);
    s = pauseSession(s, T0 + 1000);
    const a = currentPhase(s, T0 + 1000, gentle);
    const b = currentPhase(s, T0 + 5000, gentle);
    expect(a).toEqual(b);
  });
});

describe("Phase 6 - orb scale", () => {
  const phase = (kind: "inhale" | "exhale" | "hold" | "holdAfter", progress: number) => ({
    kind,
    phaseElapsedMs: 0,
    phaseDurationMs: 4000,
    phaseRemainingMs: 0,
    progress,
    cycleIndex: 0,
  });

  it("inhale grows smoothly 0.72 -> 1.0", () => {
    expect(orbScale(phase("inhale", 0))).toBeCloseTo(ORB_MIN_SCALE, 5);
    expect(orbScale(phase("inhale", 1))).toBeCloseTo(ORB_MAX_SCALE, 5);
    expect(orbScale(phase("inhale", 0.5))).toBeCloseTo(0.86, 2);
  });

  it("exhale shrinks 1.0 -> 0.72", () => {
    expect(orbScale(phase("exhale", 0))).toBeCloseTo(ORB_MAX_SCALE, 5);
    expect(orbScale(phase("exhale", 1))).toBeCloseTo(ORB_MIN_SCALE, 5);
  });

  it("hold stays large; holdAfter stays small", () => {
    expect(orbScale(phase("hold", 0.5))).toBe(ORB_MAX_SCALE);
    expect(orbScale(phase("holdAfter", 0.5))).toBe(ORB_MIN_SCALE);
  });

  it("easeSine is smooth symmetric 0->1", () => {
    expect(easeSine(0)).toBe(0);
    expect(easeSine(1)).toBe(1);
    expect(easeSine(0.5)).toBeCloseTo(0.5, 5);
    expect(easeSine(-1)).toBe(0);
    expect(easeSine(2)).toBe(1);
  });
});

describe("Phase 6 - all techniques x all durations smoke", () => {
  const available = TECHNIQUES.filter((t) => t.available);
  for (const t of available) {
    for (const m of DURATIONS_MINUTES) {
      it(`${t.id} for ${m} min: phases loop, never negative, completes`, () => {
        const totalMs = durationMsForMinutes(m);
        const s = startSession(createIdleSession({ techniqueId: t.id, durationMs: totalMs }), T0);
        // sample across the whole session
        for (let ts = 0; ts <= totalMs; ts += 250) {
          const remaining = sessionRemainingMs(s, T0 + ts);
          expect(remaining).toBeGreaterThanOrEqual(0);
          expect(remaining).toBeLessThanOrEqual(totalMs);
          const phase = currentPhase(s, T0 + ts, t);
          expect(phase.phaseRemainingMs).toBeGreaterThanOrEqual(0);
          expect(Number.isFinite(orbScale(phase))).toBe(true);
          expect(orbScale(phase)).toBeGreaterThanOrEqual(ORB_MIN_SCALE - 1e-9);
          expect(orbScale(phase)).toBeLessThanOrEqual(ORB_MAX_SCALE + 1e-9);
        }
        const done = applyExpiry(s, T0 + totalMs);
        expect(done.status).toBe("completed");
      });
    }
  }
});

describe("Phase 6 - formatSeconds", () => {
  it("mm:ss", () => {
    expect(formatSeconds(0)).toBe("0:00");
    expect(formatSeconds(5)).toBe("0:05");
    expect(formatSeconds(60)).toBe("1:00");
    expect(formatSeconds(65)).toBe("1:05");
    expect(formatSeconds(180)).toBe("3:00");
    expect(formatSeconds(-3)).toBe("0:00");
  });
});
