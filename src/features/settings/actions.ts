"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { changePasswordSchema, deleteAccountSchema, displayNameUpdateSchema, preferencesSchema } from "@/features/settings/schema";
import { AVATAR_PRESETS } from "@/components/brand/user-avatar";
import { createAdminClient } from "@/lib/supabase/admin";

export type SettingsActionResult =
  | { status: "success"; message: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[]> };

function invalid(message: string, fieldErrors?: Record<string, string[]>): SettingsActionResult {
  return { status: "error", message, fieldErrors };
}

function ok(message: string): SettingsActionResult {
  return { status: "success", message };
}

function fieldErrorsFrom(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

function revalidateUserSurfaces() {
  revalidatePath("/settings");
  revalidatePath("/today");
  revalidatePath("/tasks");
  revalidatePath("/calendar");
  revalidatePath("/focus");
  revalidatePath("/journal");
  revalidatePath("/review");
}

/** Owner-only display name update. `profiles` grants update(display_name, avatar_url). */
export async function updateDisplayName(input: unknown): Promise<SettingsActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = displayNameUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid("Nama belum valid.", fieldErrorsFrom(parsed.error));

  const displayName = parsed.data.displayName.length > 0 ? parsed.data.displayName : null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return invalid("Gagal menyimpan nama. Coba lagi.");
  if (!data) return invalid("Profil tidak ditemukan. Coba muat ulang halaman.");

  revalidateUserSurfaces();
  return ok("Nama tampilan diperbarui.");
}

/** Owner-only avatar preset (initials or named color). No uploads. */
export async function updateAvatar(input: unknown): Promise<SettingsActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  // `input` is `{ avatar: string | null }`; validate strictly against known presets.
  const avatarRaw = typeof input === "object" && input !== null && "avatar" in input ? (input as { avatar: unknown }).avatar : undefined;
  const avatar =
    avatarRaw === null || avatarRaw === undefined || avatarRaw === ""
      ? null
      : typeof avatarRaw === "string" && AVATAR_PRESETS.some((p) => p.key === avatarRaw)
        ? avatarRaw
        : undefined;

  if (avatar === undefined) return invalid("Pilihan avatar tidak valid.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ avatar_url: avatar })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return invalid("Gagal menyimpan avatar. Coba lagi.");
  if (!data) return invalid("Profil tidak ditemukan. Coba muat ulang halaman.");

  revalidateUserSurfaces();
  return ok("Avatar diperbarui.");
}

/** Owner-only preferences update using the existing `user_preferences` columns. */
export async function updatePreferences(input: unknown): Promise<SettingsActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");

  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali pengaturan yang kamu ubah.", fieldErrorsFrom(parsed.error));

  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_preferences")
    .update({
      theme: v.theme,
      timezone: v.timezone,
      default_focus_minutes: v.defaultFocusMinutes,
      default_short_break_minutes: v.defaultShortBreakMinutes,
      default_long_break_minutes: v.defaultLongBreakMinutes,
      timer_sound_enabled: v.timerSoundEnabled,
      timer_sound_volume: Math.round(v.timerSoundVolume * 100) / 100,
      reduced_motion: v.reducedMotion,
      push_deadline_reminders: v.pushDeadlineReminders,
      push_daily_planning: v.pushDailyPlanning,
      daily_planning_reminder_time: v.dailyPlanningReminderTime,
    })
    .eq("user_id", user.id)
    .select("user_id")
    .maybeSingle();

  if (error) return invalid("Gagal menyimpan pengaturan. Coba lagi.");
  if (!data) return invalid("Preferensi belum tersedia. Coba muat ulang halaman.");

  revalidateUserSurfaces();
  return ok("Pengaturan disimpan.");
}

/**
 * Change password through Supabase Auth. Re-authenticates with the current
 * password first, then updates. Never logs or returns password material.
 */
export async function changePassword(input: unknown): Promise<SettingsActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");
  if (!user.email) return invalid("Akun ini tidak memiliki email. Password tidak dapat diubah di sini.");

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa kembali password yang kamu masukkan.", fieldErrorsFrom(parsed.error));

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError) return invalid("Password saat ini tidak cocok.");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) {
    const message = (error.message ?? "").toLowerCase();
    if (message.includes("weak") || message.includes("password")) {
      return invalid("Password baru belum memenuhi syarat keamanan.");
    }
    return invalid("Gagal mengubah password. Coba lagi.");
  }

  revalidatePath("/settings");
  return ok("Password berhasil diubah.");
}


/**
 * Owner-only account deletion. Requires strong confirmation (`HAPUS`) plus
 * current-password re-authentication, then server-side service-role admin
 * deletion. Database `on delete cascade` removes owned app data; analytics
 * events are purged first. If service-role verification/configuration is
 * unavailable, report a blocker rather than providing insecure deletion.
 */
export async function deleteAccount(input: unknown): Promise<SettingsActionResult> {
  const user = await getCurrentUser();
  if (!user) return invalid("Sesi tidak ditemukan. Silakan masuk kembali.");
  if (!user.email) return invalid("Akun ini tidak memiliki email. Penghapusan tidak dapat diverifikasi.");

  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) return invalid("Periksa konfirmasi penghapusan.", fieldErrorsFrom(parsed.error));

  const admin = createAdminClient();
  if (!admin) {
    return invalid("Penghapusan akun belum aktif karena SUPABASE_SERVICE_ROLE_KEY server-side belum dikonfigurasi.");
  }

  // Re-authenticate current user before any irreversible action.
  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError) return invalid("Password saat ini tidak cocok.");

  try {
    // Analytics events are pseudonymous but owned by user_id; purge owned
    // analytics records. Remaining owned app rows cascade from profiles.
    const { error: analyticsError } = await admin.from("analytics_events").delete().eq("user_id", user.id);
    if (analyticsError) return invalid("Penghapusan akun gagal. Tidak ada data di layar ini ditandai terhapus.");

    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return invalid("Penghapusan akun gagal. Coba lagi atau hubungi dukungan.");

    // Clear local session cookies on this device. Other devices lose access
    // because the auth user + session was removed server-side.
    await supabase.auth.signOut().catch(() => undefined);
    return ok("Akun kamu dihapus.");
  } catch {
    return invalid("Penghapusan akun gagal. Coba lagi; periksa akun sebelum mencoba lagi.");
  }
}