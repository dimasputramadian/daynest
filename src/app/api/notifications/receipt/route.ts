import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  deliveryId: z.string().uuid(),
  phase: z.enum(["received", "displayed", "display_failed"]),
}).strict();

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ ok: false, error: "invalid_request" }, { status: 400 }); }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_request" }, { status: 400 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  const { data: delivery, error } = await admin.from("notification_deliveries")
    .select("id, user_id, browser_received_at, notification_displayed_at, notification_display_error")
    .eq("id", parsed.data.deliveryId).eq("user_id", user.id).maybeSingle();
  if (error) return Response.json({ ok: false, error: "lookup_failed" }, { status: 503 });
  if (!delivery) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  const column = parsed.data.phase === "received" ? "browser_received_at"
    : parsed.data.phase === "displayed" ? "notification_displayed_at" : "notification_display_error";
  if (delivery[column]) return Response.json({ ok: true });
  const value = parsed.data.phase === "display_failed" ? "show_notification_failed" : new Date().toISOString();
  const { error: updateError } = await admin.from("notification_deliveries")
    .update({ [column]: value }).eq("id", delivery.id).eq("user_id", user.id).is(column, null);
  if (updateError) return Response.json({ ok: false, error: "save_failed" }, { status: 503 });
  return Response.json({ ok: true });
}
