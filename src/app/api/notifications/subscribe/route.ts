import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { validatePushEndpoint } from "@/lib/notifications/push-endpoint";
import { subscribeRequestSchema, unsubscribeRequestSchema } from "@/lib/notifications/subscription-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Push subscription secrets (endpoint + keys) are never logged or echoed back.

async function readJson(request: Request): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 16_384) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function userAgent(request: Request): string | null {
  const raw = request.headers.get("user-agent");
  if (!raw) return null;
  return raw.slice(0, 512);
}

/**
 * Register the current user's PushSubscription. Ownership always comes from the
 * verified session; clients cannot choose `user_id`. An endpoint already
 * registered to ANOTHER account is never re-pointed (account isolation); the
 * other account must unsubscribe first. Keys are never returned.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });

  const body = await readJson(request);
  const parsed = subscribeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: "invalid_subscription" }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });

  const subscription = parsed.data.subscription;
  const expirationTime =
    typeof subscription.expirationTime === "number" && Number.isFinite(subscription.expirationTime)
      ? new Date(subscription.expirationTime).toISOString()
      : null;

  const endpoint = subscription.endpoint;
  // Server-side SSRF boundary. Browser checks are not trusted. Require HTTPS,
  // public DNS-only hosts, no credentials/custom ports, no private/reserved IPs;
  // `safePushAgent` rechecks resolved IPs again when push is actually sent.
  if (!(await validatePushEndpoint(endpoint))) {
    return Response.json({ ok: false, error: "unsafe_endpoint" }, { status: 400 });
  }
  const keyUpdate = {
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
    user_agent: userAgent(request),
    expiration_time: expirationTime,
    last_seen_at: new Date().toISOString(),
  };

  try {
    const { data: existing, error: lookupError } = await admin
      .from("push_subscriptions")
      .select("id, user_id")
      .eq("endpoint", endpoint)
      .maybeSingle();
    if (lookupError) return Response.json({ ok: false, error: "save_failed" }, { status: 500 });

    const existingRow = existing as { id: string; user_id: string } | null;
    if (existingRow && existingRow.user_id !== user.id) {
      // Never steal / re-point another account's push endpoint.
      return Response.json({ ok: false, error: "endpoint_in_use" }, { status: 409 });
    }

    if (existingRow) {
      const { error } = await admin
        .from("push_subscriptions")
        .update(keyUpdate)
        .eq("id", existingRow.id)
        .eq("user_id", user.id); // ownership scoping + RLS defense in depth
      if (error) return Response.json({ ok: false, error: "save_failed" }, { status: 500 });
    } else {
      const { error } = await admin.from("push_subscriptions").insert({ user_id: user.id, endpoint, ...keyUpdate });
      if (error) return Response.json({ ok: false, error: "save_failed" }, { status: 500 });
    }
  } catch {
    return Response.json({ ok: false, error: "save_failed" }, { status: 500 });
  }

  return Response.json({ ok: true });
}

/** Remove only the current user's subscription for `endpoint`. */
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });

  const body = await readJson(request);
  const parsed = unsubscribeRequestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_request" }, { status: 400 });

  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });

  try {
    // Ownership scoping: a user can only remove their own endpoint registration.
    await admin.from("push_subscriptions").delete().eq("user_id", user.id).eq("endpoint", parsed.data.endpoint);
  } catch {
    return Response.json({ ok: false, error: "remove_failed" }, { status: 500 });
  }

  return Response.json({ ok: true });
}

export type PushSubscribeRequestBody = z.infer<typeof subscribeRequestSchema>;
