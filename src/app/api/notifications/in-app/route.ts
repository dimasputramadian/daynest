import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  IN_APP_NOTIFICATION_KINDS,
  type InAppNotification,
  type InAppNotificationKind,
} from "@/lib/notifications/in-app";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
  kind: z.enum(IN_APP_NOTIFICATION_KINDS).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});

const NOTIFICATION_COLUMNS = "id, kind, title, message, url, entity_id, read_at, created_at";

/**
 * List the current account's in-app notifications (newest first) + unread count.
 * Ownership always comes from the verified session; RLS additionally restricts
 * rows to `user_id = auth.uid()` (+ admin check for feedback_new). No other
 * account's notifications (including tasks) are reachable. `kind` filters.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const parsed = listQuerySchema.safeParse({
    kind: url.searchParams.get("kind") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_request" }, { status: 400 });

  const kind: InAppNotificationKind | undefined = parsed.data.kind;
  const limit = parsed.data.limit;

  try {
    const supabase = await createClient();

    let listQuery = supabase
      .from("in_app_notifications")
      .select(NOTIFICATION_COLUMNS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit);
    let countQuery = supabase
      .from("in_app_notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null);

    if (kind) {
      listQuery = listQuery.eq("kind", kind);
      countQuery = countQuery.eq("kind", kind);
    }

    const [listResult, countResult] = await Promise.all([listQuery, countQuery]);
    if (listResult.error) return Response.json({ ok: false, error: "load_failed" }, { status: 500 });

    const notifications: InAppNotification[] = (listResult.data ?? []).map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      message: row.message,
      url: row.url,
      entity_id: row.entity_id,
      read_at: row.read_at,
      created_at: row.created_at,
    }));

    return Response.json({ ok: true, notifications, unreadCount: countResult.count ?? 0 });
  } catch {
    return Response.json({ ok: false, error: "load_failed" }, { status: 500 });
  }
}
