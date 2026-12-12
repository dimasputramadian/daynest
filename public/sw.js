/* Daynest service worker (Phase 9). Conservative, cache-name versioned.
 * Caches ONLY same-origin public/static assets + /offline.
 * NEVER caches: /api, Supabase, auth, admin, private/user HTML, RSC payloads, mutations, analytics.
 * Network-only for navigations; offline fallback only on navigation failure.
 * No forced reload/skipWaiting on install (avoid disrupting focus/journal). */

const VERSION = "c5de4f059fda9d6a";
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

  // Audio: <audio> uses HTTP Range requests. The origin answers those with
  // 206 Partial Content, which the Cache API refuses to store. Trying to cache
  // it made cache.put() throw and the old catch returned an empty 504, which
  // media elements report as MediaError code 4 ("Format error") with
  // readyState 0 even though the file itself is valid. Prefer the network for
  // Range requests; fall back to a complete cached file when offline.
  if (path.startsWith("/audio/") && req.headers.has("range")) {
    event.respondWith((async () => {
      try {
        return await fetch(req); // origin handles 206 + Content-Range correctly
      } catch {
        const cache = await caches.open(STATIC_CACHE);
        const cached = await cache.match(req, { ignoreSearch: true });
        // A full 200 body can satisfy a Range request; never serve a partial.
        if (cached && cached.status === 200) return cached;
        return new Response("", { status: 504 });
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
        // Only complete 200 responses may be stored. Storing a 206 (or caching
        // while streaming) poisons later playback and is unsupported.
        if (res && res.type === "basic" && res.status === 200) {
          try {
            // keep cache bounded: only known static types; Next static are versioned.
            await cache.put(req, res.clone());
          } catch {
            // Cache write is best-effort; never replace a good network response.
          }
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

/* ------------------------------------------------------------------ *
 * Web Push (Daynest v1.1). VAPID pushes from /api/notifications/cron.
 * Payload is JSON: { title, body, url, kind, tag, taskId?, timestamp }.
 * Malformed payloads degrade to a plain notification; nothing here ever
 * throws out of the event handler. No private data is cached.
 * ------------------------------------------------------------------ */

function safeNotificationUrl(rawUrl) {
  try {
    if (typeof rawUrl !== "string" || rawUrl.length === 0) return new URL("/", self.location.origin);
    // Same-origin only; accept relative "/x" or absolute same-origin URLs.
    const url = new URL(rawUrl, self.location.origin);
    if (url.origin !== self.location.origin) return new URL("/", self.location.origin);
    return url;
  } catch {
    return new URL("/", self.location.origin);
  }
}

function clampText(value, max, fallback) {
  if (typeof value !== "string" || value.trim().length === 0) return fallback;
  const trimmed = value.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}...` : trimmed;
}

async function reportPushStage(deliveryId, phase) {
  if (typeof deliveryId !== "string" || !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(deliveryId)) return;
  try {
    const response = await fetch("/api/notifications/receipt", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deliveryId, phase }),
    });
    if (!response.ok) console.warn("[Daynest push] Receipt report rejected", phase, response.status);
  } catch (error) {
    console.warn("[Daynest push] Receipt report unavailable", phase, error);
  }
}

self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    let payload = {};
    if (event.data) {
      try {
        payload = event.data.json();
      } catch {
        try {
          payload = { title: "Daynest", body: clampText(event.data.text(), 300, "") };
        } catch {
          payload = {};
        }
      }
    }
    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) payload = {};

    const deliveryId = typeof payload.deliveryId === "string" ? payload.deliveryId : null;
    const receivedReport = reportPushStage(deliveryId, "received");

    const title = clampText(payload.title, 120, "Daynest");
    const body = clampText(payload.body, 300, "");
    const tag = clampText(payload.tag, 120, `daynest-${Date.now()}`);
    const kind = typeof payload.kind === "string" ? payload.kind : "general";
    const url = safeNotificationUrl(payload.url).href;
    const timestamp = typeof payload.timestamp === "number" && Number.isFinite(payload.timestamp) ? payload.timestamp : Date.now();

    const options = {
      body,
      tag, // per-occurrence; renotify stays false so duplicates never re-alert
      renotify: false,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      timestamp,
      data: { url, kind, taskId: typeof payload.taskId === "string" ? payload.taskId : null },
    };

    try {
      await self.registration.showNotification(title, options);
      await Promise.allSettled([receivedReport, reportPushStage(deliveryId, "displayed")]);
    } catch (error) {
      console.error("[Daynest push] showNotification failed", error);
      await Promise.allSettled([receivedReport, reportPushStage(deliveryId, "display_failed")]);
      return;
    }

    if (kind === "task_deadline") {
      const windows = await self.clients.matchAll({ type: "window" });
      const activeWindow = windows.find((client) => client.focused && client.visibilityState === "visible");
      activeWindow?.postMessage({ type: "daynest:deadline-push", id: `${tag}:${timestamp}` });
    }
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawData = event.notification.data || {};
  const targetUrl = safeNotificationUrl(rawData.url);

  event.waitUntil((async () => {
    const windowClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });

    // Prefer an already-open same-origin window; navigate it if needed.
    for (const client of windowClients) {
      let clientOrigin = "";
      try {
        clientOrigin = new URL(client.url).origin;
      } catch {
        clientOrigin = "";
      }
      if (clientOrigin !== self.location.origin) continue;

      if (client.url === targetUrl.href) {
        await client.focus();
        return;
      }
      if (typeof client.navigate === "function") {
        try {
          const navigated = await client.navigate(targetUrl.href);
          if (navigated) await navigated.focus();
          else await client.focus();
          return;
        } catch {
          await client.focus();
          return;
        }
      }
      await client.focus();
      return;
    }

    if (self.clients.openWindow) {
      await self.clients.openWindow(targetUrl.href);
    }
  })());
});
