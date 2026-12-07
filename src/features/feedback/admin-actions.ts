"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { feedbackStatusSchema } from "@/features/feedback/schema";

export type UpdateStatusResult = { status: "success"; message: string } | { status: "error"; message: string };

/** Admin-only. Server verifies admin; DB update_feedback_status re-verifies is_admin() + writes audit. Renders safe; no role escalation. */
export async function updateFeedbackStatus(input: unknown): Promise<UpdateStatusResult> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") return { status: "error", message: "Tidak berwenang." };

  const parsed = feedbackStatusSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_feedback_status", {
    p_feedback_id: parsed.data.id,
    p_status: parsed.data.status,
    p_admin_note: parsed.data.admin_note ?? null,
  });
  if (error) return { status: "error", message: "Gagal memperbarui status." };

  revalidatePath("/admin/feedback");
  revalidatePath("/admin");
  revalidatePath("/feedback");
  return { status: "success", message: "Status feedback diperbarui." };
}
