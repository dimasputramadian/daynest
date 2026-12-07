import { timingSafeEqual } from "node:crypto";

import { createAdminClient } from "@/lib/supabase/admin";
import { processNotifications } from "@/lib/notifications/process-notifications";
import { cronSecret } from "@/lib/notifications/vapid";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function isAuthorized(request: Request, secret: string): boolean {
  const authorization = request.headers.get("authorization") ?? "";
  const bearer = authorization.startsWith("Bearer ") ? authorization.slice("Bearer ".length).trim() : "";
  const headerSecret = (request.headers.get("x-cron-secret") ?? "").trim();
  // Accept either; never log the secret or received header values.
  return safeEqual(secret, bearer) || safeEqual(secret, headerSecret);
}

/**
 * Supabase Cron entrypoint. Called every minute by pg_cron + pg_net.
 * Requires shared secret `NOTIFICATION_CRON_SECRET`; requires
 * SUPABASE_SERVICE_ROLE_KEY + VAPID_* server env. Never trusts clients.
 */
export async function POST(request: Request) {
  const secret = cronSecret();
  if (!secret) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  if (!isAuthorized(request, secret)) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });

  try {
    const result = await processNotifications(admin, new Date());
    return Response.json({ ok: true, result });
  } catch {
    // Never echo internals (which may contain subscription material) to caller/logs.
    return Response.json({ ok: false, error: "processing_failed" }, { status: 500 });
  }
}
