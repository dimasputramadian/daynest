"use client";

import * as React from "react";

/** Scroll a server-rendered element into view after navigation (notification deep-links). */
export function ScrollToFocus({ targetId }: { targetId: string }) {
  React.useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const frame = window.requestAnimationFrame(() => el.scrollIntoView({ block: "center" }));
    return () => window.cancelAnimationFrame(frame);
  }, [targetId]);
  return null;
}
