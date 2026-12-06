"use client";

import * as React from "react";
import { MotionConfig, useReducedMotionConfig } from "motion/react";
import type { ReducedMotionPreference } from "@/types/database";

/**
 * Applies the user's `reduced_motion` preference (user_preferences.reduced_motion):
 *  - "system" => follow `prefers-reduced-motion` (CSS + Motion default)
 *  - "on"     => always reduce motion
 *  - "off"    => never reduce motion (user opt-out of reduction), even if system asks
 *
 * Also exposes `.reduce-motion` / `.motion-full` classes on <html> for CSS.
 */
export function MotionPreferences({
  preference = "system",
  children,
}: {
  preference?: ReducedMotionPreference;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("reduce-motion", preference === "on");
    el.classList.toggle("motion-full", preference === "off");
    return () => {
      el.classList.remove("reduce-motion");
      el.classList.remove("motion-full");
    };
  }, [preference]);

  // Motion: "user" = system; "always" = reduce; "never" = full motion.
  const reducedMotion = preference === "on" ? "always" : preference === "off" ? "never" : "user";

  return <MotionConfig reducedMotion={reducedMotion}>{children}</MotionConfig>;
}

/**
 * Effective reduced-motion for our own conditional rendering.
 * Combines applied user preference (MotionConfig) with system prefers-reduced-motion.
 */
export function useEffectiveReducedMotion(): boolean {
  return useReducedMotionConfig() ?? false;
}
