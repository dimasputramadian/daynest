"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { trackServerEvent } from "@/lib/analytics-server";
import { feedbackSubmitSchema } from "@/features/feedback/schema";

export type FeedbackActionResult = { status: "success"; message: string; id?: string } | { status: "error"; message: string };

/** Submit feedback. Authenticated only (PRD). Server-side Zod; length limits; no raw HTML; no spam dup; no private data to analytics beyond event name. */
export async function submitFeedback(input: unknown): Promise<FeedbackActionResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Silakan masuk untuk mengirim feedback." };

  const parsed = feedbackSubmitSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Periksa kembali feedback." };

  const v = parsed.data;
  const supabase = await createClient();

  // light anti-spam: one identical message per user per minute is ignored as duplicate
  const since = new Date(Date.now() - 60_000).toISOString();
  const { data: dup } = await supabase
    .from("feedback")
    .select("id")
    .eq("user_id", user.id)
    .eq("message", v.message)
    .gte("created_at", since)
    .limit(1)
    .maybeSingle();
  if (dup) return { status: "success", message: "Feedbackmu sudah terkirim. Terima kasih!" };

  const id = crypto.randomUUID();
  const { error } = await supabase.from("feedback").insert({
    id,
    user_id: user.id,
    rating: v.rating ?? null,
    category: v.category,
    message: v.message,
    status: "new",
    admin_note: null,
  });
  if (error) return { status: "error", message: "Gagal mengirim feedback. Coba lagi." };

  // privacy-safe analytics event (no message content); after success; fire-and-forget
  trackServerEvent({ eventName: "feedback_submitted", eventId: crypto.randomUUID(), route: "/feedback", feature: "feedback", metadata: { category: v.category } });
  revalidatePath("/feedback");
  revalidatePath("/admin/feedback");
  revalidatePath("/admin");
  return { status: "success", message: "Terima kasih! Feedbackmu sudah terkirim.", id };
}
