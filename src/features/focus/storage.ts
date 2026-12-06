// Safe localStorage + cross-tab synchronization for active Focus session.
// Only runs in browser (callers in effects). Per-user key. No unsafe casts; zod-validated.
import { z } from "zod";
import type { FocusSessionState } from "@/features/focus/types";

const KEY_PREFIX = "daynest.focus.active.v1";
const COMPLETED_PREFIX = "daynest.focus.completed.v1";
const CHANNEL_NAME = "daynest.focus";

export function activeKey(userId: string | null): string {
  return `${KEY_PREFIX}:${userId ?? "guest"}`;
}

function completedKey(sessionId: string, kind: string): string {
  return `${COMPLETED_PREFIX}:${sessionId}:${kind}`;
}

const focusSessionSchema = z.object({
  version: z.literal(1),
  id: z.string().min(1),
  mode: z.enum(["pomodoro", "custom", "stopwatch"]),
  sessionType: z.enum(["focus", "short_break", "long_break"]),
  status: z.enum(["idle", "running", "paused", "completed", "stopped"]),
  plannedDurationSeconds: z.number().int().nonnegative().nullable(),
  taskId: z.string().nullable(),
  taskTitle: z.string().nullable(),
  startedAt: z.number(),
  accumulatedMs: z.number().nonnegative(),
  segmentStartedAt: z.number().nullable(),
  pausedAt: z.number().nullable(),
  focusSessionsCompleted: z.number().int().nonnegative(),
  completionEventAt: z.number().nullable(),
  completionKind: z.string().nullable(),
  recorded: z.boolean(),
  savedAt: z.number(),
});

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadPersistedSession(userId: string | null): FocusSessionState | null {
  const store = safeStorage();
  if (!store) return null;
  try {
    const raw = store.getItem(activeKey(userId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const result = focusSessionSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function savePersistedSession(userId: string | null, session: FocusSessionState): void {
  const store = safeStorage();
  if (!store) return;
  try {
    store.setItem(activeKey(userId), JSON.stringify(session));
    broadcast({ type: "session", session });
  } catch {
    // storage quota / privacy mode; timer still works in-memory
  }
}

export function clearPersistedSession(userId: string | null): void {
  const store = safeStorage();
  if (!store) return;
  try {
    store.removeItem(activeKey(userId));
    broadcast({ type: "cleared" });
  } catch {
    // ignore
  }
}

// ---- cross-tab ----
type FocusBroadcast = { type: "session"; session: FocusSessionState } | { type: "cleared" } | { type: "completed"; sessionId: string; kind: string };

let channel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  if (!channel) {
    try { channel = new BroadcastChannel(CHANNEL_NAME); } catch { return null; }
  }
  return channel;
}

function broadcast(msg: FocusBroadcast): void {
  try { getChannel()?.postMessage(msg); } catch { /* ignore */ }
}

export type Unsubscribe = () => void;

export function subscribeFocus(userId: string | null, onUpdate: (session: FocusSessionState | null) => void, onCompleted?: (sessionId: string, kind: string) => void): Unsubscribe {
  if (typeof window === "undefined") return () => {};
  const key = activeKey(userId);

  const onStorage = (e: StorageEvent) => {
    if (e.key !== key) return;
    if (!e.newValue) { onUpdate(null); return; }
    try {
      const result = focusSessionSchema.safeParse(JSON.parse(e.newValue));
      if (result.success) onUpdate(result.data);
    } catch { /* ignore */ }
  };

  const onMessage = (e: MessageEvent<FocusBroadcast>) => {
    const msg = e.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "session") onUpdate(msg.session);
    else if (msg.type === "cleared") onUpdate(null);
    else if (msg.type === "completed" && onCompleted) onCompleted(msg.sessionId, msg.kind);
  };

  window.addEventListener("storage", onStorage);
  const ch = getChannel();
  ch?.addEventListener("message", onMessage);

  return () => {
    window.removeEventListener("storage", onStorage);
    ch?.removeEventListener("message", onMessage);
  };
}

/** Emit a completion claim across tabs. Returns true if THIS caller is first. */
export function claimCompletionOnce(userId: string | null, sessionId: string, kind: string): boolean {
  const store = safeStorage();
  const key = completedKey(`${userId ?? "guest"}:${sessionId}`, kind);
  if (!store) return true; // no storage; rely on in-memory dedupe
  try {
    if (store.getItem(key) === "1") return false;
    store.setItem(key, "1");
  } catch {
    return true;
  }
  broadcast({ type: "completed", sessionId, kind });
  return true;
}

/** Generate a session UUID (crypto when available; safe fallback). */
export function newSessionId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  } catch { /* ignore */ }
  // RFC4122-ish fallback (still unique enough for local + DB idempotent insert)
  const rnd = () => Math.floor(Math.random() * 0xffff).toString(16).padStart(4, "0");
  return `${rnd()}${rnd()}-${rnd()}-4${rnd().slice(1)}-${((Math.random() * 4) | 8).toString(16)}${rnd().slice(1)}-${rnd()}${rnd()}${rnd()}`;
}
