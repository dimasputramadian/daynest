"use client";

import { useEffect, useState } from "react";

/**
 * Standalone prefers-reduced-motion listener (works without a global Motion provider).
 * Combined by callers with the app-level `useEffectiveReducedMotion`.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduce(mq.matches);
    queueMicrotask(onChange); // avoid synchronous setState inside effect
    mq.addEventListener?.("change", onChange);
    // Legacy Safari
    mq.addListener?.(onChange);
    return () => {
      mq.removeEventListener?.("change", onChange);
      mq.removeListener?.(onChange);
    };
  }, []);

  return reduce;
}
