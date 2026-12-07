// Validated, rate-limited, sanitized analytics endpoint. The ONLY supported ingestion.
// NOT a raw anon INSERT; RPC not callable by clients. Analytics never blocks core UX.
// HTTP 202 = accepted for processing, NOT proof stored. Server-side `recordAnalyticsEvent` returns ok/false
// (callers are fire-and-forget); storage correctness is verified against the DB, not by status alone.
import { NextResponse } from "next/server";
import { z } from "zod";

import { recordAnalyticsEvent, guestRateKey } from "@/lib/analytics-server";
import { ANALYTICS_EVENTS, sanitizeRoute, type DeviceCategory } from "@/lib/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  event_name: z.string().max(64),
  event_id: z.string().max(128).optional(),
  occurred_at: z.string().max(40).optional(),
  route: z.string().max(2048).optional(),
  feature: z.string().max(64).optional(),
  device_category: z.string().max(16).optional(),
  metadata: z.unknown().optional(),
});

// ---- in-memory token-bucket rate limit (per instance; defense in depth; DB also rate-limits). ----
const buckets = new Map<string, { tokens: number; ts: number }>();
const RATE_CAPACITY = 60;
const RATE_REFILL_PER_MS = 60 / 10_000;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: RATE_CAPACITY, ts: now };
  b.tokens = Math.min(RATE_CAPACITY, b.tokens + (now - b.ts) * RATE_REFILL_PER_MS);
  b.ts = now;
  if (b.tokens < 1) { buckets.set(key, b); return true; }
  b.tokens -= 1; buckets.set(key, b);
  if (buckets.size > 5000) buckets.clear();
  return false;
}

const MAX_BODY_BYTES = 4096;
const DEVICES = new Set(["mobile", "tablet", "desktop", "unknown"]);

export async function POST(request: Request) {
  try {
    const len = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(len) && len > MAX_BODY_BYTES) return new NextResponse(null, { status: 413 });

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    if (rateLimited(ip)) return new NextResponse(null, { status: 202 }); // silently drop; don't break caller

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return new NextResponse(null, { status: 413 });

    let json: unknown;
    try { json = JSON.parse(raw); } catch { return new NextResponse(null, { status: 202 }); }

    const parsed = schema.safeParse(json);
    if (!parsed.success) return new NextResponse(null, { status: 202 });

    const v = parsed.data;
    if (!(ANALYTICS_EVENTS as readonly string[]).includes(v.event_name)) return new NextResponse(null, { status: 202 });

    // route allowlist + sanitize (also re-checked in DB); no query/private ids
    const route = sanitizeRoute(v.route);
    const device = v.device_category && DEVICES.has(v.device_category) ? (v.device_category as DeviceCategory) : null;
    const occurred = v.occurred_at && !Number.isNaN(Date.parse(v.occurred_at)) ? new Date(v.occurred_at).toISOString() : undefined;

    // server-only ingestion; identity derived server-side; NOT awaited by core UX at call sites.
    // We await here to validate; result not exposed as proof; failure doesn't break caller.
    await recordAnalyticsEvent({
      eventName: v.event_name,
      eventId: v.event_id,
      occurredAt: occurred,
      route,
      feature: v.feature ?? null,
      deviceCategory: device,
      metadata: (v.metadata as Record<string, unknown>) ?? {},
      // revised 0006: stable lowercase 64-hex HMAC; server-derived; never raw IP/event id. (authenticated ignores rateKey.)
      rateKey: guestRateKey(ip),
    });

    return new NextResponse(null, { status: 202 });
  } catch {
    return new NextResponse(null, { status: 202 }); // analytics never breaks core UX
  }
}
