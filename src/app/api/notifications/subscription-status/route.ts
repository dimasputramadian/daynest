import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({ endpoint: z.string().url().max(2000) }).strict();

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ connected: false }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ connected: false }, { status: 400 }); }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return Response.json({ connected: false }, { status: 400 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ connected: false }, { status: 503 });
  const { data, error } = await admin.from("push_subscriptions")
    .select("id, expiration_time")
    .eq("user_id", user.id).eq("endpoint", parsed.data.endpoint).maybeSingle();
  if (error) return Response.json({ connected: false }, { status: 503 });
  const connected = Boolean(data && (!data.expiration_time || Date.parse(data.expiration_time) > Date.now()));
  return Response.json({ connected });
}
