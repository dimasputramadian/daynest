import type { Metadata } from "next";
import Image from "next/image";

import { CursorSpotlight } from "@/components/brand/cursor-spotlight";
import { BreathingExercise } from "@/features/breathing/components/BreathingExercise";
import { canonicalFor } from "@/lib/site-url";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { ReducedMotionPreference } from "@/types/database";

export const metadata: Metadata = {
  title: "Breathe",
  description:
    "Latihan pernapasan sederhana dan menenangkan di Daynest. Tarik napas, tahan sebentar jika nyaman, hembuskan perlahan. Bukan pengganti bantuan profesional.",
  alternates: canonicalFor("/breathe"),
};

/**
 * /breathe — Phase 6 Breathing Exercise. Public (guest + authenticated).
 * Immersive shell (no app sidebar/bottom nav, no double shell). LCP-safe:
 * optimized breathe-cover.webp with `priority`; no opacity-0 on content;
 * orb is CSS/SVG + transform-only, never blocks first paint.
 */
export default async function Page() {
  let reducedMotion: ReducedMotionPreference = "system";
  let isAuthenticated = false;
  try {
    const user = await getCurrentUser();
    isAuthenticated = Boolean(user);
    if (user) {
      const supabase = await createClient();
      const { data } = await supabase.from("user_preferences").select("reduced_motion").eq("user_id", user.id).maybeSingle();
      const value = data?.reduced_motion ?? null;
      if (value === "on" || value === "off" || value === "system") reducedMotion = value;
    }
  } catch {
    // System preference remains the safe fallback; never block Breathing.
  }

  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-canvas text-ink">
      <Image
        src="/images/breathe-cover.webp"
        alt=""
        fill
        aria-hidden="true"
        className="object-cover"
        sizes="100vw"
        priority
      />
      {/* soft warm-paper/moss wash over the photo for readable, calm content */}
      <div className="absolute inset-0 bg-canvas/75 dark:bg-canvas/85" aria-hidden="true" />
      <CursorSpotlight />
      <div className="relative z-10 min-h-dvh">
        <BreathingExercise reducedMotion={reducedMotion} isAuthenticated={isAuthenticated} />
      </div>
    </div>
  );
}
