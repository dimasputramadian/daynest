"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { trackServerEvent } from "@/lib/analytics-server";
import { getSafeNextPath } from "@/lib/auth/redirect";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";
import type { ActionState } from "@/lib/validation/action-state";

function invalidFields(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }): ActionState {
  const flat = error.flatten().fieldErrors;
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(flat)) {
    if (value && value.length > 0) fieldErrors[key] = value;
  }
  return { status: "error", message: "Periksa kembali data yang kamu masukkan.", fieldErrors };
}

function safeAuthError(message?: string) {
  // Avoid leaking sensitive/internal details. Supabase messages are mapped to generic copy where needed.
  const lower = (message ?? "").toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau password tidak sesuai.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email belum diverifikasi. Periksa inbox kamu untuk tautan verifikasi.";
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "Kami tidak dapat membuat akun dengan data ini. Coba masuk atau gunakan email lain.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  }
  return "Terjadi kendala. Coba lagi.";
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) return invalidFields(parsed.error);

  const next = getSafeNextPath(String(formData.get("next") ?? ""), "/today");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { status: "error", message: safeAuthError(error.message) };
  }

  // Resolve destination by trusted server-side role.
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { status: "error", message: "Sesi tidak dapat dibuat. Coba lagi." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const destination = profile?.role === "admin" ? "/admin" : next === "/admin" ? "/today" : next;
  redirect(destination);
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    displayName: formData.get("displayName") || undefined,
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    acceptedTerms: formData.get("acceptedTerms") === "on",
  });

  if (!parsed.success) return invalidFields(parsed.error);

  const origin = (await headers()).get("origin");
  const callbackUrl = origin ? `${origin}/auth/callback?next=/today` : undefined;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: callbackUrl,
      data: {
        display_name: parsed.data.displayName ?? null,
      },
    },
  });

  if (error) {
    return { status: "error", message: safeAuthError(error.message) };
  }

  // If email confirmation is enabled, identities may be empty for an existing user depending on config.
  // We keep the message generic.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return {
      status: "error",
      message: "Kami tidak dapat membuat akun dengan data ini. Coba masuk atau gunakan email lain.",
    };
  }

  // `signup_completed` after success; trusted server userId (works with email-confirmation; no session needed);
  // deterministic eventId => no double count; no email/PII; feature allowlisted; fire-and-forget; non-blocking.
  if (data.user?.id) {
    trackServerEvent({ eventName: "signup_completed", eventId: "signup_completed", route: "/register", feature: "auth", userId: data.user.id });
  }

  return {
    status: "success",
    message: "Akun berhasil dibuat. Periksa email kamu untuk verifikasi sebelum masuk.",
  };
}

export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) return invalidFields(parsed.error);

  const origin = (await headers()).get("origin");
  const redirectTo = origin ? `${origin}/auth/callback?next=/reset-password` : undefined;
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo,
  });

  if (error) {
    // Keep response generic to avoid account enumeration.
    const lower = error.message.toLowerCase();
    if (lower.includes("rate limit") || lower.includes("too many requests")) {
      return { status: "error", message: "Terlalu banyak percobaan. Coba lagi beberapa saat lagi." };
    }
  }

  return {
    status: "success",
    message: "Jika email tersebut terdaftar, kami telah mengirim tautan reset password.",
  };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) return invalidFields(parsed.error);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return {
      status: "error",
      message: "Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { status: "error", message: safeAuthError(error.message) };
  }

  return { status: "success", message: "Password berhasil diperbarui. Silakan masuk." };
}

export async function signOutAction() {
  const supabase = await createClient();

  // Remove this account's Web Push registrations before dropping the verified
  // session. Browser-side PushAccountIsolation removes this device's local
  // subscription. Best-effort cleanup never blocks logout.
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const admin = createAdminClient();
      if (admin) {
        await admin.from("push_subscriptions").delete().eq("user_id", user.id); // scope: current verified account only
      }
    }
  } catch {
    /* push rows for expired subscriptions are also removed by push-service 410 responses */
  }

  await supabase.auth.signOut();
  redirect("/login");
}
