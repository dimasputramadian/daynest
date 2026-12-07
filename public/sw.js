/* Daynest service worker (Phase 9). Conservative, cache-name versioned.
 * Caches ONLY same-origin public/static assets + /offline.
 * NEVER caches: /api, Supabase, auth, admin, private/user HTML, RSC payloads, mutations, analytics.
 * Network-only for navigations; offline fallback only on navigation failure.
 * No forced reload/skipWaiting on install (avoid disrupting focus/journal). */

const VERSION = "cf85e65e91ad2f56";
const STATIC_CACHE = `daynest-static-${VERSION}`;
const OFFLINE_URL = "/offline";

const PRECACHE = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/favicon.ico",
  "/brand/logo.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/images/breathe-cover.webp",
  "/images/journal-cover.webp",
  "/images/landing-hero.webp",
  "/audio/timer/break-complete.wav",
  "/audio/timer/focus-complete.wav",
  "/audio/timer/timer-complete.mp3",
];

const SENSITIVE_PREFIXES = ["/api/"];

function isSensitive(pathname) {
  return SENSITIVE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
}
function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/images/") ||
    pathname.startsWith("/brand/") ||
    pathname.startsWith("/audio/") ||
    pathname === "/favicon.ico" ||
    pathname === "/manifest.webmanifest"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    await Promise.allSettled(PRECACHE.map((url) => cache.add(url)));
    // Do NOT skipWaiting automatically: a forced reload could interrupt focus/journal.
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((k) => k.startsWith("daynest-") && k !== STATIC_CACHE)
      .map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    // Only on explicit user action ("Muat ulang") from the app UI.
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return; // never touch mutations

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never cache cross-origin (Supabase, fonts CDN at runtime, etc.)
  const path = url.pathname;

  // Never cache sensitive/private/API/auth. (Navigations handled below with offline fallback.) 
  if (isSensitive(path)) return; // network-only (default)

  const accept = req.headers.get("accept") || "";
  const isNavigation = req.mode === "navigate" || accept.includes("text/html");

  if (isNavigation) {
    // Network-only for ALL HTML navigations (public + private). Never cache/serve private HTML.
    // On failure, show generic offline fallback (no private data).
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        return res;
      } catch {
        const cache = await caches.open(STATIC_CACHE);
        const offline = await cache.match(OFFLINE_URL);
        return offline || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }

  // Static public assets only: cache-first, same-origin, non-opaque.
  if (isStaticAsset(path)) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(req, { ignoreSearch: false });
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === "basic") {
          // keep cache bounded: only known static types; Next static are versioned.
          await cache.put(req, res.clone());
        }
        return res;
      } catch {
        return cached || new Response("", { status: 504 });
      }
    })());
    return;
  }

  // Everything else (including RSC payloads, unknown routes): network-only.
});
