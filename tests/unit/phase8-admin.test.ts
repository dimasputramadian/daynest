import { describe, it, expect } from "vitest";
import { ANALYTICS_EVENTS, GUEST_ANALYTICS_EVENTS, clampEventId, detectDeviceCategory, isAnalyticsEvent, sanitizeMetadata, sanitizeRoute } from "@/lib/analytics";
import { adminRange, localMidnightToUtc, parseAdminPeriod, ADMIN_PERIODS } from "@/features/admin/period";
import { guestRateKey } from "@/lib/analytics-hmac";
import { feedbackSubmitSchema, feedbackStatusSchema, FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, MESSAGE_MAX } from "@/features/feedback/schema";

// ---- analytics whitelist + sanitization ----
describe("Phase 8 - analytics whitelist", () => {
  it("PRD FR-26 events only", () => {
    expect([...ANALYTICS_EVENTS].sort()).toEqual([
      "breathing_started","feature_opened","feedback_submitted","focus_session_completed","focus_session_started",
      "journal_feature_opened","page_view","pwa_install_completed","signup_completed","task_completed","task_created",
    ].sort());
    expect(isAnalyticsEvent("task_created")).toBe(true);
    expect(isAnalyticsEvent("keystroke")).toBe(false);
    expect(isAnalyticsEvent("timer_tick")).toBe(false);
  });

  it("guest subset is safe", () => {
    expect([...GUEST_ANALYTICS_EVENTS].every((e) => (ANALYTICS_EVENTS as readonly string[]).includes(e))).toBe(true);
    expect(GUEST_ANALYTICS_EVENTS).not.toContain("task_created");
    expect(GUEST_ANALYTICS_EVENTS).toContain("page_view");
  });
});

describe("Phase 8 - route sanitization", () => {
  it("strips query string + hash + caps length; null-safe", () => {
    expect(sanitizeRoute("/tasks?id=secret&token=x")).toBe("/tasks");
    expect(sanitizeRoute("/journal/new#autosave")).toBe("/journal/new");
    expect(sanitizeRoute("/reset-password?token=abc123")).toBe("/reset-password");
    expect(sanitizeRoute("")).toBeNull();
    expect(sanitizeRoute(null)).toBeNull();
    expect(sanitizeRoute(undefined)).toBeNull();
    expect(sanitizeRoute("/" + "x".repeat(600))).toBeNull(); // unknown route dropped
    // dynamic private IDs normalized, no raw id stored
    expect(sanitizeRoute("/tasks/00000000-0000-4000-8000-000000000000")).toBe("/tasks/[id]");
    expect(sanitizeRoute("/journal/00000000-0000-4000-8000-000000000000")).toBe("/journal/[id]");
    // sensitive query stripped
    expect(sanitizeRoute("/reset-password?token=secret&next=/admin")).toBe("/reset-password");
    // unknown/api routes dropped
    expect(sanitizeRoute("/api/analytics")).toBeNull();
    expect(sanitizeRoute("/api/admin")).toBeNull();
    expect(sanitizeRoute("/not-a-route")).toBeNull();
  });
});

describe("Phase 8 - metadata sanitization (no private data)", () => {
  it("drops forbidden keys (title/content/journal/email/password/token/query...)", () => {
    const m = sanitizeMetadata({
      title: "JUDUL RAHASIA",
      description: "isi",
      content: "jurnal",
      task_title: "x",
      journal: "y",
      brain_dump: "z",
      email: "a@b.c",
      password: "p",
      token: "t",
      secret: "s",
      query: "q",
      query_string: "qs",
      name: "n",
      access_token: "at",
      refresh_token: "rt",
      category: "Bug Report", // allowed
      feature: "focus",
      ok: true,
      n: 3,
    });
    expect(m.category).toBe("Bug Report");
    expect(m.feature).toBe("focus");
    expect(m).not.toHaveProperty("ok");
    expect(m).not.toHaveProperty("n");
    for (const k of ["title","description","content","task_title","journal","brain_dump","email","password","token","secret","query","query_string","name","access_token","refresh_token"]) {
      expect(m).not.toHaveProperty(k);
    }
  });

  it("STRICT key + value allowlist: only feature/category/mode; no kind/source; drops rest", () => {
    const big: Record<string, unknown> = { feature: "focus", category: "x".repeat(200), kind: "k", source: "s", mode: "m", ok: true, n: 3, nested: { a: 1 }, arr: [1, 2], nil: null, task_id: "t", user_id: "u", title: "x", journal: "j", query: "q", token: "t" };
    for (let i = 0; i < 50; i++) big[`k${i}`] = i;
    const m = sanitizeMetadata(big);
    expect(m.feature).toBe("focus");
    expect(typeof m.category).toBe("string");
    expect((m.category as string).length).toBeLessThanOrEqual(64);
    expect(Object.keys(m).every((k) => ["feature","category","mode"].includes(k))).toBe(true);
    expect(Object.keys(m).length).toBeLessThanOrEqual(5);
    expect(m).not.toHaveProperty("ok");
    expect(m).not.toHaveProperty("n");
    expect(m).not.toHaveProperty("nested");
    expect(m).not.toHaveProperty("task_id");
    expect(m).not.toHaveProperty("user_id");
    expect(sanitizeMetadata("nope")).toEqual({});
    expect(sanitizeMetadata(null)).toEqual({});
    expect(sanitizeMetadata([1, 2])).toEqual({});
  });
});

describe("Phase 8 - event id + device", () => {
  it("clampEventId trims/caps/non-empty", () => {
    expect(clampEventId("abc")).toBe("abc");
    expect(clampEventId("  ").length).toBeGreaterThan(0);
    expect(clampEventId("x".repeat(500)).length).toBe(128);
    expect(clampEventId(null).length).toBeGreaterThan(0);
  });
  it("detectDeviceCategory", () => {
    expect(detectDeviceCategory("iPad")).toBe("tablet");
    expect(detectDeviceCategory("Mozilla/5.0 (iPhone)")).toBe("mobile");
    expect(detectDeviceCategory("Mozilla/5.0", 390)).toBe("mobile");
    expect(detectDeviceCategory("Mozilla/5.0", 900)).toBe("tablet");
    expect(detectDeviceCategory("Mozilla/5.0", 1440)).toBe("desktop");
    expect(detectDeviceCategory(null)).toBe("unknown");
  });
});

// ---- admin period + timezone ----
describe("Phase 8 - admin period", () => {
  it("filters", () => {
    expect([...ADMIN_PERIODS]).toEqual(["today", "7d", "30d"]);
    expect(parseAdminPeriod("30d")).toBe("30d");
    expect(parseAdminPeriod("nope")).toBe("7d");
    expect(parseAdminPeriod(null)).toBe("7d");
  });

  it("localMidnightToUtc converts local day start to UTC", () => {
    // UTC
    expect(localMidnightToUtc("2026-12-06", "UTC").toISOString()).toBe("2026-12-06T00:00:00.000Z");
    // Asia/Jakarta UTC+7 -> previous day 17:00 UTC
    expect(localMidnightToUtc("2026-12-06", "Asia/Jakarta").toISOString()).toBe("2026-12-05T17:00:00.000Z");
  });

  it("adminRange windows", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const t = adminRange("today", "UTC", now);
    expect(t.days).toBe(1);
    expect(t.startLocal).toBe("2026-12-06");
    expect(t.endLocal).toBe("2026-12-06");
    expect(t.from.toISOString()).toBe("2026-12-06T00:00:00.000Z");
    const w = adminRange("7d", "UTC", now);
    expect(w.days).toBe(7);
    expect(w.startLocal).toBe("2026-11-30");
    const m = adminRange("30d", "UTC", now);
    expect(m.days).toBe(30);
    expect(m.startLocal).toBe("2026-11-07");
  });
});

// ---- feedback schema ----
describe("Phase 8 - feedback", () => {
  it("PRD categories + statuses", () => {
    expect([...FEEDBACK_CATEGORIES]).toEqual(["General Feedback","Bug Report","Feature Request","UI/UX Suggestion","Performance Issue","Other"]);
    expect([...FEEDBACK_STATUSES]).toEqual(["new","reviewed","in_progress","resolved"]);
  });

  it("submit schema: message required, length cap, rating 1-5 optional, category", () => {
    expect(feedbackSubmitSchema.safeParse({ message: "  ", category: "Bug Report" }).success).toBe(false);
    expect(feedbackSubmitSchema.safeParse({ message: "ok" }).success).toBe(true); // defaults category
    expect(feedbackSubmitSchema.safeParse({ message: "ok", rating: 6 }).success).toBe(false);
    expect(feedbackSubmitSchema.safeParse({ message: "ok", rating: 0 }).success).toBe(false);
    expect(feedbackSubmitSchema.safeParse({ message: "ok", rating: 5 }).success).toBe(true);
    expect(feedbackSubmitSchema.safeParse({ message: "x".repeat(MESSAGE_MAX + 1) }).success).toBe(false);
    expect(feedbackSubmitSchema.safeParse({ message: "ok", category: "Hack" }).success).toBe(false);
    // no raw HTML field injection
    expect(feedbackSubmitSchema.safeParse({ message: "<img src=x onerror=alert(1)>" }).success).toBe(true); // text only; rendered safe
  });

  it("status schema", () => {
    expect(feedbackStatusSchema.safeParse({ id: crypto.randomUUID(), status: "resolved" }).success).toBe(true);
    expect(feedbackStatusSchema.safeParse({ id: "nope", status: "resolved" }).success).toBe(false);
    expect(feedbackStatusSchema.safeParse({ id: crypto.randomUUID(), status: "hacked" }).success).toBe(false);
    expect(feedbackStatusSchema.safeParse({ id: crypto.randomUUID(), status: "new", admin_note: "x".repeat(2001) }).success).toBe(false);
  });
});

describe("Phase 8 - revised 0006: guest rate key (stable 64-hex HMAC, never raw IP/event id)", () => {
  it("guestRateKey returns lowercase 64-hex HMAC", () => {
    process.env.ANALYTICS_HMAC_SECRET = "test-secret";
    const k = guestRateKey("1.2.3.4");
    expect(k).toMatch(/^[0-9a-f]{64}$/);
    expect(k).not.toContain("1.2.3.4");
    // stable for same identity; different for different identity
    expect(guestRateKey("1.2.3.4")).toBe(k);
    expect(guestRateKey("5.6.7.8")).not.toBe(k);
  });
});