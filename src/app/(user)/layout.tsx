import { requireAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { MotionPreferences } from "@/components/layout/motion-preferences";
import { UserShell } from "@/components/layout/user-shell";
import type { ReducedMotionPreference } from "@/types/database";

function isReducedMotion(value: string | null | undefined): value is ReducedMotionPreference {
  return value === "system" || value === "on" || value === "off";
}

function toReducedMotion(value: string | null | undefined): ReducedMotionPreference {
  return isReducedMotion(value) ? value : "system";
}

/**
 * Authenticated app area. Server-side auth; applies user motion preference and
 * renders the shared <UserShell> once so it persists across client navigation
 * (no shell remount / layout flash between routes).
 */
export default async function UserAreaLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireAuth();

  let reducedMotion: ReducedMotionPreference = "system";
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("user_preferences").select("reduced_motion").eq("user_id", user.id).maybeSingle();
    reducedMotion = toReducedMotion(data?.reduced_motion ?? null);
  } catch {
    // fall back to system preference; never block rendering on preference read
  }

  return (
    <MotionPreferences preference={reducedMotion}>
      <UserShell
        displayName={profile.display_name || "Pengguna"}
        email={user.email ?? ""}
        isAdmin={profile.role === "admin"}
        avatarUrl={profile.avatar_url}
      >
        {children}
      </UserShell>
    </MotionPreferences>
  );
}
