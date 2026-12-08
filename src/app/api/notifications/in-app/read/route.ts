import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const readBodySchema = z.object({ id: z.string().uuid() });

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Mark ONE of the current account's notifications as read. Owner-only + RLS. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });

  const parsed = readBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_request" }, { status: 400 });

  try {
    // Authenticated session client (RLS enforced). Only read_at is client-updatable.
    const supabase = await createClient();
    const { error } = await supabase
      .from("in_app_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", parsed.data.id)
      .eq("user_id", user.id) // ownership scoping + RLS defense in depth
      .is("read_at", null);
    if (error) return Response.json({ ok: false, error: "update_failed" }, { status: 500 });
  } catch {
    return Response.json({ ok: false, error: "update_failed" }, { status: 500 });
  }

  return Response.json({ ok: true });
}
