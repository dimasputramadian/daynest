import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { FeedbackRow } from "@/features/feedback/schema";

function escapeIlike(q: string): string {
  return q.replace(/[\\%_,()*]/g, " ").trim().slice(0, 200);
}

export interface AdminFeedbackResult { items: FeedbackRow[]; total: number; page: number; pageSize: number; pageCount: number; }

/** Admin-only (RLS is_admin). Feedback is user-submitted administrative data; rendered as safe text. */
export async function listFeedback(opts: { status?: string; category?: string; search?: string; page?: number; pageSize?: number; focusId?: string }): Promise<{ ok: true; data: AdminFeedbackResult } | { ok: false; error: string }> {
  try {
    const supabase = await createClient();
    const page = Math.max(1, Math.trunc(opts.page ?? 1));
    const pageSize = Math.min(50, Math.max(1, Math.trunc(opts.pageSize ?? 20)));

    let query = supabase.from("feedback").select("*", { count: "exact" }).order("created_at", { ascending: false });
    if (opts.focusId) {
      // Notification deep-link: show exactly the related feedback, ignoring other filters.
      query = query.eq("id", opts.focusId);
    } else {
      if (opts.status && opts.status !== "all") query = query.eq("status", opts.status);
      if (opts.category && opts.category !== "all") query = query.eq("category", opts.category);
      const q = escapeIlike(opts.search ?? "");
      if (q) query = query.ilike("message", `%${q}%`);
    }

    const { data, error, count } = await query.range((page - 1) * pageSize, page * pageSize - 1);
    if (error) return { ok: false, error: error.message };

    const total = count ?? 0;
    return { ok: true, data: { items: (data ?? []) as FeedbackRow[], total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal memuat feedback." };
  }
}

/** User reads OWN feedback (RLS). */
export async function listOwnFeedback(userId: string): Promise<FeedbackRow[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("feedback").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50);
    if (error) return [];
    return (data ?? []) as FeedbackRow[];
  } catch {
    return [];
  }
}
