import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendTestNotification } from "@/lib/notifications/process-notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({ endpoint: z.string().url().max(2000) }).strict();

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ ok: false, error: "invalid_request" }, { status: 400 }); }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_request" }, { status: 400 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  const { data, error } = await admin.from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth, expiration_time")
    .eq("user_id", user.id).eq("endpoint", parsed.data.endpoint).maybeSingle();
  if (error) return Response.json({ ok: false, error: "lookup_failed" }, { status: 503 });
  if (!data) return Response.json({ ok: false, error: "subscription_missing" }, { status: 404 });
  const result = await sendTestNotification(admin, user.id, data);
  if (result.ok) return Response.json({ ok: true, deliveryId: result.deliveryId, pushServiceStatus: result.statusCode ?? null });
  const status = result.reason === "rate_limited" ? 429 : result.reason === "subscription_expired" ? 410
    : result.reason === "delivery_log_failed" || result.reason === "not_configured" ? 503 : 502;
  return Response.json({ ok: false, error: result.reason, pushServiceStatus: result.statusCode ?? null }, { status });
}
