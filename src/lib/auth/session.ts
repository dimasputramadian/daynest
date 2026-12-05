import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { hasPublicEnv } from "@/lib/env";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export const getCurrentUser = cache(async () => {
  if (!hasPublicEnv()) return null;
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;
  return user;
});

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  if (!hasPublicEnv()) return null;
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url, role, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !data) return null;
  if (data.role !== "user" && data.role !== "admin") return null;
  return data;
});

export async function requireAuth() {
  if (!hasPublicEnv()) {
    redirect("/login?setup=1");
  }
  const user = await getCurrentUser();
  const profile = await getCurrentProfile();

  if (!user || !profile) {
    redirect("/login");
  }

  return { user, profile };
}

export async function requireAdmin() {
  const { user, profile } = await requireAuth();
  if (profile.role !== "admin") {
    redirect("/today");
  }
  return { user, profile };
}

export function getRoleHomePath(role: Profile["role"]) {
  return role === "admin" ? "/admin" : "/today";
}
