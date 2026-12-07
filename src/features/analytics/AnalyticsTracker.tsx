"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/features/analytics/track";

/**
 * Lightweight page_view tracker. Fire-and-forget; never blocks render/navigation;
 * no per-rerender spam; sanitized route (no query); respects nothing extra.
 * Mount once in a layout. Optional feature_opened for the current route.
 */
export function AnalyticsTracker({ feature }: { feature?: string }) {
  const pathname = usePathname();
  useEffect(() => {
    // stable id per path for dedup (sent-set + DB unique); no per-rerender spam; no query
    trackEvent("page_view", { id: `pv:${pathname}`, route: pathname, feature });
    // do NOT track on every rerender; only on route change
  }, [pathname, feature]);

  // pwa_install_completed dicatat sekali oleh handler `appinstalled` nyata di usePwaInstall.
  // Tracker ini tidak menduplikasi event tersebut.

  return null;
}
