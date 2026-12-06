import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { FocusHistory } from "@/features/focus/components/FocusHistory";
import { loadFocusSessions } from "@/features/focus/data";
import { getUserTimezone } from "@/features/tasks/data";
import { createClient } from "@/lib/supabase/server";
import { MotionPreferences } from "@/components/layout/motion-preferences";
import type { ReducedMotionPreference } from "@/types/database";
import { todayInTimeZone } from "@/features/tasks/time";
import type { FocusSession } from "@/features/focus/types";

export const metadata: Metadata = { title: "Focus History" };

/** /focus/history — authenticated owner-only. */
export default async function Page() {
  const { profile, user } = await requireAuth();

  const timezone = await getUserTimezone(user.id);

  let reducedMotion: ReducedMotionPreference = "system";
  try { const supabase = await createClient(); const { data } = await supabase.from("user_preferences").select("reduced_motion").eq("user_id", user.id).maybeSingle(); reducedMotion = data?.reduced_motion ?? "system"; } catch { /* default */ }
  const today = todayInTimeZone(timezone);

  let sessions: FocusSession[] = [];
  let loadError: string | null = null;
  try {
    sessions = await loadFocusSessions(user.id, timezone);
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Riwayat fokus gagal dimuat.";
  }

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      {loadError ? (
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Focus</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink">Riwayat fokus gagal dimuat</h1>
          <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger">
            <p className="font-semibold">{loadError}</p>
            <p className="mt-2 text-muted-foreground">Pastikan migration <code className="rounded bg-muted px-1 py-0.5">0004_focus_sessions.sql</code> sudah dijalankan, lalu muat ulang.</p>
          </div>
        </div>
      ) : (
        <MotionPreferences preference={reducedMotion}><FocusHistory sessions={sessions} timezone={timezone} today={today} /></MotionPreferences>
      )}
    </UserShell>
  );
}