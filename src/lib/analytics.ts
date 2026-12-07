// Privacy-friendly analytics constants + STRICT sanitizers. No private data. No AI. No external service.
// PRD FR-26. Route allowlist + metadata allowlist. No private object IDs. No sensitive query.
export const ANALYTICS_EVENTS = [
  "page_view",
  "signup_completed",
  "feature_opened",
  "task_created",
  "task_completed",
  "focus_session_started",
  "focus_session_completed",
  "journal_feature_opened",
  "breathing_started",
  "feedback_submitted",
  "pwa_install_completed",
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

/** Guests may only emit a safe subset. */
export const GUEST_ANALYTICS_EVENTS: readonly AnalyticsEvent[] = ["page_view", "feature_opened", "breathing_started", "pwa_install_completed"];

export const DEVICE_CATEGORIES = ["mobile", "tablet", "desktop", "unknown"] as const;
export type DeviceCategory = (typeof DEVICE_CATEGORIES)[number];

/** STRICT metadata allowlist. Only these keys are kept; everything else dropped. No private data / IDs. */
export const ALLOWED_METADATA_KEYS = ["feature", "category", "mode"] as const;
const ALLOWED_META = new Set<string>(ALLOWED_METADATA_KEYS as readonly string[]);

/** Keys that must NEVER appear (defense in depth on top of allowlist). */
export const FORBIDDEN_METADATA_KEYS = [
  "title", "name", "description", "content", "task_title", "journal", "brain_dump", "reflection", "message",
  "email", "password", "token", "secret", "query", "query_string", "access_token", "refresh_token", "credential",
  "id", "task_id", "user_id", "journal_id", "entry_id", "session_id", "focus_session_id", "category_id", "profile_id", "plan_id", "item_id", "daily_plan_id", "admin_user_id",
] as const;

// ---- STRICT route allowlist ----
const ALLOWED_ROUTES = new Set<string>([
  // public
  "/", "/breathe", "/focus", "/login", "/register", "/forgot-password", "/reset-password", "/auth/callback",
  "/privacy", "/terms", "/support", "/offline",
  // authenticated app
  "/today", "/tasks", "/tasks/inbox", "/tasks/upcoming", "/tasks/completed", "/tasks/matrix", "/tasks/[id]",
  "/calendar", "/focus/history", "/journal", "/journal/new", "/journal/[id]", "/journal/brain-dump", "/review", "/settings", "/feedback",
  // admin
  "/admin", "/admin/traffic", "/admin/users", "/admin/features", "/admin/feedback", "/admin/system",
]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ID_SEG_RE = /^[0-9a-f-]{8,}$|^\d+$/i;

export function isAnalyticsEvent(v: string): v is AnalyticsEvent {
  return (ANALYTICS_EVENTS as readonly string[]).includes(v);
}

/** Sanitize + normalize + ALLOWLIST. Strips query/hash; removes private IDs; null if route not allowed. */
export function sanitizeRoute(route: string | null | undefined): string | null {
  if (!route || typeof route !== "string") return null;
  // strip query + hash
  let p = route.split("?")[0].split("#")[0];
  if (p.length > 2048) p = p.slice(0, 2048);
  // normalize dynamic ID segments -> [id]
  const segs = p.split("/").map((s) => (s === "" ? s : UUID_RE.test(s) || ID_SEG_RE.test(s) ? "[id]" : s));
  let normalized = segs.join("/");
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, "");
  if (normalized === "") normalized = "/";
  // also normalize /tasks/[id] etc; only allow known routes
  return ALLOWED_ROUTES.has(normalized) ? normalized : null;
}

/** STRICT key + value allowlist + scalar + caps. Drops forbidden + private keys + non-scalar. Event-scoped also re-applied in DB. */
export function sanitizeMetadata(meta: unknown): Record<string, string | number | boolean> {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return {};
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(meta as Record<string, unknown>)) {
    if (!ALLOWED_META.has(k)) continue;
    if (k.length > 64) continue;
    if (typeof v === "string") out[k] = v.slice(0, 64);
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "boolean") out[k] = v;
  }
  return out;
}

export function clampEventId(id: string | null | undefined): string {
  const s = (id ?? "").trim().slice(0, 128);
  return s.length > 0 ? s : cryptoRandom();
}
function cryptoRandom(): string {
  try { return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2); } catch { return Math.random().toString(36).slice(2); }
}

export function detectDeviceCategory(ua: string | null | undefined, width?: number): DeviceCategory {
  const s = (ua ?? "").toLowerCase();
  if (/tablet|ipad|playbook|silk/.test(s)) return "tablet";
  if (/mobi|android|iphone|ipod|phone/.test(s)) return "mobile";
  if (typeof width === "number") { if (width < 768) return "mobile"; if (width < 1024) return "tablet"; return "desktop"; }
  return s ? "desktop" : "unknown";
}

/** feature category must be a safe token, no IDs. */
export function sanitizeFeature(f: string | null | undefined): string | null {
  if (!f) return null;
  const s = f.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 64);
  return s.length ? s : null;
}
