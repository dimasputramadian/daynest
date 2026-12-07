// Pure, timestamp-based breathing engine. NO side effects. `now` epoch ms passed in.
// Mirrors the calm, safe model in docs/PRD.md FR-20 + docs/DESIGN.md 8.8 / 9.13.
export const SECOND = 1000;

export type PhaseKind = "inhale" | "hold" | "exhale" | "holdAfter";

export const PHASE_LABEL: Record<PhaseKind, string> = {
  inhale: "Tarik napas",
  hold: "Tahan sebentar",
  exhale: "Hembuskan perlahan",
  holdAfter: "Tahan sebentar",
};

export const PHASE_HINT: Record<PhaseKind, string> = {
  inhale: "Tarik napas dengan lembut.",
  hold: "Tahan sebentar, jika nyaman.",
  exhale: "Hembuskan perlahan.",
  holdAfter: "Tahan sebentar, jika nyaman.",
};

export interface BreathingPhase {
  kind: PhaseKind;
  durationMs: number;
}

export type BreathingTechniqueId = "gentle" | "relaxed" | "box";

export interface BreathingTechnique {
  id: BreathingTechniqueId;
  label: string;
  description: string;
  /** Repeating phases for one cycle. */
  phases: BreathingPhase[];
  /** Whether users can select this technique. */
  available: boolean;
  /** Whether any phase asks the user to hold their breath. Holding is always optional. */
  holdsBreath: boolean;
}

export const TECHNIQUES: readonly BreathingTechnique[] = [
  {
    id: "gentle",
    label: "Pernapasan Lembut",
    description: "Tarik dan hembuskan perlahan, tanpa menahan napas. Cocok untuk mulai.",
    phases: [
      { kind: "inhale", durationMs: 4000 },
      { kind: "exhale", durationMs: 4000 },
    ],
    available: true,
    holdsBreath: false,
  },
  {
    id: "relaxed",
    label: "Pernapasan Rileks",
    description: "Tarik 4 detik, hembuskan 6 detik. Hembusan lebih panjang membantu tubuh melambat.",
    phases: [
      { kind: "inhale", durationMs: 4000 },
      { kind: "exhale", durationMs: 6000 },
    ],
    available: true,
    holdsBreath: false,
  },
  {
    id: "box",
    label: "Pernapasan Kotak",
    description: "Tarik 4 detik, tahan 4 detik jika nyaman, hembuskan 4 detik, jeda 4 detik jika nyaman.",
    phases: [
      { kind: "inhale", durationMs: 4000 },
      { kind: "hold", durationMs: 4000 },
      { kind: "exhale", durationMs: 4000 },
      { kind: "holdAfter", durationMs: 4000 },
    ],
    // Safety review (PRD BR-37): enabled with conservative guidance, holds explicitly optional,
    // stop-always control, dizziness/unsafe-activity warning, no medical claims, no forced rhythm.
    available: true,
    holdsBreath: true,
  },
];

export const DEFAULT_TECHNIQUE_ID: BreathingTechniqueId = "gentle";
export const AVAILABLE_TECHNIQUES: readonly BreathingTechnique[] = TECHNIQUES.filter((t) => t.available);

export const DURATIONS_MINUTES = [1, 3, 5] as const;
export type DurationMinutes = (typeof DURATIONS_MINUTES)[number];
export const DEFAULT_DURATION_MINUTES: DurationMinutes = 3;

export function getTechnique(id: BreathingTechniqueId): BreathingTechnique {
  return TECHNIQUES.find((t) => t.id === id) ?? TECHNIQUES[0];
}

/** Safe pick: never returns a disabled technique. */
export function resolveAvailableTechnique(id: BreathingTechniqueId): BreathingTechnique {
  const t = getTechnique(id);
  return t.available ? t : getTechnique(DEFAULT_TECHNIQUE_ID);
}

export function cycleDurationMs(technique: BreathingTechnique): number {
  return technique.phases.reduce((sum, p) => sum + p.durationMs, 0);
}

// ---------------- session state ----------------

export type SessionStatus = "idle" | "running" | "paused" | "completed";

export interface BreathingSession {
  status: SessionStatus;
  techniqueId: BreathingTechniqueId;
  /** Total session length in ms. */
  durationMs: number;
  startedAt: number;
  /** Active (un-paused) ms accumulated before the current segment. */
  accumulatedMs: number;
  /** Epoch ms when the current running segment began; null unless running. */
  segmentStartedAt: number | null;
  completionEventAt: number | null;
}

export function createIdleSession(opts: { techniqueId: BreathingTechniqueId; durationMs: number }): BreathingSession {
  return {
    status: "idle",
    techniqueId: opts.techniqueId,
    durationMs: Math.max(0, opts.durationMs),
    startedAt: 0,
    accumulatedMs: 0,
    segmentStartedAt: null,
    completionEventAt: null,
  };
}

export function durationMsForMinutes(minutes: DurationMinutes): number {
  return minutes * 60 * SECOND;
}

/** Active elapsed ms at `now`; paused time excluded; never negative. */
export function activeElapsedMs(session: BreathingSession, now: number): number {
  if (session.status === "idle") return 0;
  const base = session.accumulatedMs;
  if (session.status === "running" && session.segmentStartedAt !== null) {
    return Math.max(0, base + Math.max(0, now - session.segmentStartedAt));
  }
  return Math.max(0, base);
}

/** Remaining session ms at `now`; never negative. */
export function sessionRemainingMs(session: BreathingSession, now: number): number {
  const elapsed = activeElapsedMs(session, now);
  return Math.max(0, session.durationMs - elapsed);
}

export function isExpired(session: BreathingSession, now: number): boolean {
  return session.status === "running" && sessionRemainingMs(session, now) <= 0;
}

// ---------------- phase ----------------

export interface PhaseSnapshot {
  kind: PhaseKind;
  phaseElapsedMs: number;
  phaseDurationMs: number;
  phaseRemainingMs: number;
  /** 0..1 within the current phase. */
  progress: number;
  cycleIndex: number;
}

export function currentPhase(session: BreathingSession, now: number, technique: BreathingTechnique): PhaseSnapshot {
  const cycle = cycleDurationMs(technique);
  const total = session.durationMs;
  let elapsed = activeElapsedMs(session, now);
  if (total > 0) elapsed = Math.min(elapsed, total);
  const sessionRemaining = Math.max(0, total - elapsed);

  const cyclePos = cycle > 0 ? elapsed % cycle : 0;
  let acc = 0;
  let phase = technique.phases[0];
  let phaseElapsedMs = 0;
  for (const p of technique.phases) {
    if (cyclePos < acc + p.durationMs) {
      phase = p;
      phaseElapsedMs = cyclePos - acc;
      break;
    }
    acc += p.durationMs;
  }

  const phaseDurationMs = phase.durationMs;
  let phaseRemainingMs = Math.max(0, phaseDurationMs - phaseElapsedMs);
  // Never let a phase countdown exceed the remaining session time.
  phaseRemainingMs = Math.min(phaseRemainingMs, sessionRemaining);
  const progress = phaseDurationMs > 0 ? Math.min(1, Math.max(0, phaseElapsedMs / phaseDurationMs)) : 0;
  const cycleIndex = cycle > 0 ? Math.floor(elapsed / cycle) : 0;

  return { kind: phase.kind, phaseElapsedMs, phaseDurationMs, phaseRemainingMs, progress, cycleIndex };
}

// ---------------- orb ----------------

export const ORB_MIN_SCALE = 0.72;
export const ORB_MAX_SCALE = 1.0;
export const ORB_IDLE_SCALE = 0.85;

/** sine easing, 0..1 -> 0..1, natural slow at ends. */
export function easeSine(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  const r = -(Math.cos(Math.PI * x) - 1) / 2;
  return r === 0 ? 0 : r; // normalize -0
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Pure orb scale 0.72..1.0 for a phase snapshot. Hold steady; sine in/out. */
export function orbScale(phase: PhaseSnapshot): number {
  switch (phase.kind) {
    case "inhale":
      return lerp(ORB_MIN_SCALE, ORB_MAX_SCALE, easeSine(phase.progress));
    case "exhale":
      return lerp(ORB_MAX_SCALE, ORB_MIN_SCALE, easeSine(phase.progress));
    case "hold":
      return ORB_MAX_SCALE;
    case "holdAfter":
      return ORB_MIN_SCALE;
  }
}

// ---------------- transitions (pure) ----------------

export function startSession(session: BreathingSession, now: number): BreathingSession {
  return { ...session, status: "running", startedAt: now, accumulatedMs: 0, segmentStartedAt: now, completionEventAt: null };
}

export function pauseSession(session: BreathingSession, now: number): BreathingSession {
  if (session.status !== "running") return session;
  return { ...session, status: "paused", accumulatedMs: activeElapsedMs(session, now), segmentStartedAt: null };
}

export function resumeSession(session: BreathingSession, now: number): BreathingSession {
  if (session.status !== "paused") return session;
  return { ...session, status: "running", segmentStartedAt: now };
}

export function completeSession(session: BreathingSession, now: number): BreathingSession {
  if (session.status === "completed") return session;
  return { ...session, status: "completed", accumulatedMs: session.durationMs, segmentStartedAt: null, completionEventAt: now };
}

/** Apply expiry if a running session has reached its end. Idempotent. */
export function applyExpiry(session: BreathingSession, now: number): BreathingSession {
  if (isExpired(session, now)) return completeSession(session, now);
  return session;
}

/** Ulangi / reset: back to idle at zero, cleared. */
export function resetSession(session: BreathingSession): BreathingSession {
  return createIdleSession({ techniqueId: session.techniqueId, durationMs: session.durationMs });
}

/** Selesai early / stop: end everything, back to idle. No penalty. */
export function stopSession(session: BreathingSession): BreathingSession {
  return resetSession(session);
}

export function formatSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}
