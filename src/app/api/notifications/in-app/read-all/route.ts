import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { IN_APP_NOTIFICATION_KINDS } from "@/lib/notifications/in-app";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const readAllBodySchema = z.object({ kind: z.enum(IN_APP_NOTIFICATION_KINDS).optional() }).optional();

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null; // empty body == mark all kinds read
  }
}

/** Mark ALL (or one kind's) unread notifications as read for the current account. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });

  const parsed = readAllBodySchema.safeParse((await readJson(request)) ?? undefined);
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_request" }, { status: 400 });

  try {
    // Authenticated session client (RLS enforced). Only read_at is client-updatable.
    const supabase = await createClient();
    let query = supabase
      .from("in_app_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id) // ownership scoping + RLS defense in depth
      .is("read_at", null);
    if (parsed.data?.kind) query = query.eq("kind", parsed.data.kind);

    const { error } = await query;
    if (error) return Response.json({ ok: false, error: "update_failed" }, { status: 500 });
  } catch {
    return Response.json({ ok: false, error: "update_failed" }, { status: 500 });
  }

  return Response.json({ ok: true });
}
