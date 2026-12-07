"use client";

import { clampEventId, sanitizeMetadata, sanitizeRoute, type AnalyticsEvent } from "@/lib/analytics";

function detectDevice(): "mobile" | "tablet" | "desktop" | "unknown" {
  if (typeof window === "undefined") return "unknown";
  const w = window.innerWidth;
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

const sent = new Set<string>();

/**
 * Fire-and-forget analytics. NEVER blocks/awaited by core UX; swallows errors;
 * dedups by event_name+event_id; sanitizes route + metadata; sends no private data.
 */
export function trackEvent(eventName: AnalyticsEvent, opts: { id?: string; route?: string; feature?: string; metadata?: Record<string, unknown> } = {}): void {
  try {
    if (typeof window === "undefined") return;
    const eventId = clampEventId(opts.id);
    const key = `${eventName}:${eventId}`;
    if (sent.has(key)) return;
    sent.add(key);

    const payload = {
      event_name: eventName,
      event_id: eventId,
      occurred_at: new Date().toISOString(),
      route: sanitizeRoute(opts.route ?? window.location.pathname),
      feature: opts.feature,
      device_category: detectDevice(),
      metadata: sanitizeMetadata(opts.metadata),
    };
    const body = JSON.stringify(payload);
    if (body.length > 4096) return;

    const url = "/api/analytics";
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch(url, { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  } catch {
    /* analytics never breaks core UX */
  }
}
