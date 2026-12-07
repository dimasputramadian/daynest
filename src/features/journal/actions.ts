"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { trackServerEvent } from "@/lib/analytics-server";
/* Brain Dump -> Task uses direct idempotent insert; no auto-creation. */
import { journalIdSchema, journalSaveSchema, createTaskFromSelectionSchema } from "@/features/journal/schema";
import type { JournalActionResult } from "@/features/journal/types";

function invalid(message: string, fieldErrors?: Record<string, string[]>, conflict = false): JournalActionResult {
  return { status: "error", message, fieldErrors, conflict };
}
function ok(message: string, id?: string, updatedAt?: string): JournalActionResult {
  return { status: "success", message, id, updatedAt };
}
function fieldErrorsFrom(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) { const key = issue.path.length > 0 ? String(issue.path[0]) : "_form"; (fieldErrors[key] ??= []).push(issue.message); }
  return fieldErrors;
}

function revalidateJournal() { revalidatePath("/journal", "layout"); }

/**
 * Save (create or update) a journal entry. Owner-only. Server-side Zod.
 * Draft id created once client-side; no duplicate on repeated autosave.
 * Optimistic concurrency via `expected_updated_at`; never overwrites user text with stale server data.
 * Content NOT logged / NOT sent anywhere external.
 */
export async function saveJournal(input: unknown): Promise<JournalActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = journalSaveSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali jurnal.", fieldErrorsFrom(parsed.error));

  const v = parsed.data;
  const title = v.title && v.title.trim() !== "" ? v.title.trim() : null;
  const payload = { title, content: v.content, entry_date: v.entry_date, entry_type: v.entry_type };

  const supabase = await createClient();

  // Does this draft already exist (owned)?
  const { data: existing } = await supabase.from("journal_entries").select("id, updated_at").eq("id", v.id).eq("user_id", user.id).maybeSingle();

  if (existing) {
    // optimistic concurrency: if caller's known updated_at no longer matches, don't overwrite
    if (v.expected_updated_at && v.expected_updated_at !== existing.updated_at) {
      return invalid("Jurnal ini diubah di tempat lain. Muat ulang untuk melanjutkan.", undefined, true);
    }
    const expected = v.expected_updated_at ?? existing.updated_at;
    const { data, error } = await supabase
      .from("journal_entries")
      .update(payload)
      .eq("id", v.id)
      .eq("user_id", user.id)
      .eq("updated_at", expected)
      .select("id, updated_at")
      .maybeSingle();

    if (error) return invalid("Tidak dapat menyimpan. Coba lagi.");
    if (!data) return invalid("Jurnal ini diubah di tempat lain. Muat ulang untuk melanjutkan.", undefined, true); // concurrent change
    revalidateJournal();
    return ok("Jurnal tersimpan.", data.id, data.updated_at);
  }

  // create with client-provided id (idempotent; unique pk prevents duplicate)
  const { data, error } = await supabase.from("journal_entries").insert({ id: v.id, user_id: user.id, ...payload }).select("id, updated_at").single();
  if (error) {
    // race: someone inserted same id concurrently -> treat as update path
    const { data: again } = await supabase.from("journal_entries").select("id, updated_at").eq("id", v.id).eq("user_id", user.id).maybeSingle();
    if (again) { revalidateJournal(); return ok("Jurnal tersimpan.", again.id, again.updated_at); }
    return invalid("Tidak dapat menyimpan. Coba lagi.");
  }
  revalidateJournal();
  // PRD `journal_feature_opened` (feature usage); NO journal content/title; after success; fire-and-forget
  trackServerEvent({ eventName: "journal_feature_opened", eventId: crypto.randomUUID(), route: "/journal", feature: "journal" });
  return ok("Jurnal tersimpan.", data.id, data.updated_at);
}

export async function deleteJournal(input: unknown): Promise<JournalActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");
  const parsed = journalIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Jurnal tidak valid.");

  const supabase = await createClient();
  const { error, data } = await supabase.from("journal_entries").delete().eq("id", parsed.data.id).eq("user_id", user.id).select("id");
  if (error) return invalid("Tidak dapat menghapus. Coba lagi.");
  if (!data || data.length === 0) return invalid("Jurnal tidak ditemukan.");
  revalidateJournal();
  return ok("Jurnal dihapus.");
}

/**
 * Brain Dump -> Task. Manual confirm. NOT automatic; only selected text + chosen fields sent.
 * Original journal untouched. Task independent. No duplicate on repeated clicks (id idempotency).
 */
export async function createTaskFromSelection(input: unknown): Promise<JournalActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = createTaskFromSelectionSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali task.", fieldErrorsFrom(parsed.error));

  const v = parsed.data;
  const priority = v.priority === "" || v.priority == null ? null : v.priority;
  const categoryId = v.category_id === "" || v.category_id == null ? null : v.category_id;
  const dueDate = v.due_date === "" || v.due_date == null ? null : v.due_date;

  const supabase = await createClient();

  // idempotency: don't create duplicate if repeated
  const { data: existingTask } = await supabase.from("tasks").select("id").eq("id", v.id).eq("user_id", user.id).maybeSingle();
  if (existingTask) return ok("Task dibuat.", existingTask.id);

  // category ownership (trigger also enforces)
  if (categoryId) {
    const { data: cat } = await supabase.from("categories").select("id").eq("id", categoryId).eq("user_id", user.id).maybeSingle();
    if (!cat) return invalid("Kategori tidak ditemukan.");
  }

  // only selected-derived fields; not whole journal. direct insert preserves id + idempotency.

  const { error } = await supabase.from("tasks").insert({
    id: v.id,
    user_id: user.id,
    title: v.title,
    description: null,
    status: "pending",
    priority,
    planned_date: null,
    due_date: dueDate,
    due_time: null,
    estimated_duration_minutes: null,
    completed_at: null,
    category_id: categoryId,
  });

  if (error) {
    const { data: again } = await supabase.from("tasks").select("id").eq("id", v.id).eq("user_id", user.id).maybeSingle();
    if (again) return ok("Task dibuat.", again.id);
    return invalid("Tidak dapat membuat task. Coba lagi.");
  }

  revalidatePath("/tasks", "layout");
  revalidatePath("/tasks/matrix");
  revalidatePath("/calendar");
  revalidatePath("/today");
  revalidateJournal();
  return ok("Task dibuat.", v.id);
}
