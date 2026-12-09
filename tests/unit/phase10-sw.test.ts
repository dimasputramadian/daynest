import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const sw = readFileSync(path.join(root, "public", "sw.js"), "utf8");

describe("Phase 10 service worker", () => {
  it("has build-driven VERSION + versioned cache + old cache eviction", () => {
    expect(sw).toMatch(/const VERSION = "[a-f0-9]{16}";/);
    expect(sw).toContain("const STATIC_CACHE = `daynest-static-${VERSION}`;");
    expect(sw).toContain('k.startsWith("daynest-") && k !== STATIC_CACHE');
  });

  it("network-only navigations; offline fallback only; no private/API caching", () => {
    expect(sw).toContain("Network-only for ALL HTML navigations");
    expect(sw).toContain("const offline = await cache.match(OFFLINE_URL);");
    expect(sw).toContain('if (req.method !== "GET") return;');
    expect(sw).toContain('if (isSensitive(path)) return;');
    expect(sw).not.toMatch(/cache\.(put|match)\([^\n]*(journal|tasks|profile|preferences|supabase)/i);
  });

  it("handles media Range requests correctly and never caches partial content", () => {
    // <audio> uses Range requests -> 206; the Cache API cannot store 206, so
    // Range requests must go to the network and must never fall back to a 206.
    expect(sw).toContain('path.startsWith("/audio/") && req.headers.has("range")');
    expect(sw).toContain("return await fetch(req); // origin handles 206 + Content-Range correctly");
    expect(sw).toContain("cached.status === 200");
    // Only complete 200 responses may be written; res.ok would include 206.
    expect(sw).toContain("res.type === \"basic\" && res.status === 200");
    expect(sw).not.toContain("if (res && res.ok && res.type === \"basic\")");
    // A cache-write failure must not replace a good network response with 504.
    expect(sw).toContain("Cache write is best-effort; never replace a good network response.");
  });

  it("caches only safe public assets incl /offline + brand logo; precache list has no private pages", () => {
    expect(sw).toContain('pathname.startsWith("/brand/")');
    expect(sw).toContain('"/brand/logo.svg"');
    expect(sw).toContain('const OFFLINE_URL = "/offline";');
    const precache = sw.match(/const PRECACHE = \[([\s\S]*?)\];/)?.[1] ?? "";
    expect(precache).not.toContain('"/admin"');
    expect(precache).not.toContain('"/today"');
    expect(precache).not.toContain('"/tasks"');
    expect(precache).not.toContain('"/journal"');
    expect(precache).not.toContain('"/focus"');
    expect(precache).not.toContain('"/settings"');
    expect(precache).not.toContain('"/feedback"');
    expect(sw).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(sw).not.toContain("ANALYTICS_HMAC_SECRET");
  });
});

describe("Daynest v1.1 Web Push service worker", () => {
  it("handles push + notificationclick safely; no duplicates; sanitizes URL; no secrets", () => {
    expect(sw).toContain('self.addEventListener("push"');
    expect(sw).toContain('self.addEventListener("notificationclick"');
    expect(sw).toContain("safeNotificationUrl");
    expect(sw).toContain("renotify: false");
    expect(sw).toContain('type: "window", includeUncontrolled: true');
    expect(sw).toContain("url.origin !== self.location.origin");
    expect(sw).toContain("self.clients.openWindow");
    expect(sw).not.toContain("VAPID_PRIVATE_KEY");
    expect(sw).not.toContain("NOTIFICATION_CRON_SECRET");
    expect(sw).not.toContain("p256dh");
    expect(sw).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
});

describe("Phase 10 SW version generator script", () => {
  it("exists and is wired as prebuild", () => {
    expect(readFileSync(path.join(root, "scripts", "generate-sw.mjs"), "utf8")).toContain("sha256");
    const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts.prebuild).toBe("node scripts/generate-sw.mjs");
  });
});
