"use client";

import * as React from "react";

const GLOW_SIZE = 320; // px diameter of the soft spotlight

/**
 * Cursor spotlight for image containers. A soft sage/forest glow that follows
 * the pointer. Purely decorative (`pointer-events:none`), disabled on touch,
 * coarse pointers, reduced motion (system + in-app `.reduce-motion`), and while
 * the page is hidden. rAF-throttled; CSS vars + transform only; no React state
 * per pointermove. Listeners + rAF are cleaned up on unmount.
 */
export function CursorSpotlight() {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;

    const hoverFine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!hoverFine.matches) return;

    const root = document.documentElement;
    let raf = 0;
    let pendingX = 0;
    let pendingY = 0;
    let active = false;
    let visible = document.visibilityState === "visible";

    const appReduced = () => root.classList.contains("reduce-motion");
    const systemReduced = () => reduceMotion.matches && !root.classList.contains("motion-full");
    const motionBlocked = () => appReduced() || systemReduced();

    const flush = () => {
      raf = 0;
      if (!active || !visible || motionBlocked()) return;
      const rect = parent.getBoundingClientRect();
      el.style.setProperty("--spotlight-x", `${pendingX - rect.left - parent.clientLeft}px`);
      el.style.setProperty("--spotlight-y", `${pendingY - rect.top - parent.clientTop}px`);
      el.style.opacity = "1";
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      if (motionBlocked() || !visible) return;
      pendingX = event.clientX;
      pendingY = event.clientY;
      active = true;
      if (!raf) raf = window.requestAnimationFrame(flush);
    };

    const onLeave = () => {
      active = false;
      el.style.opacity = "0";
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      if (!visible) onLeave();
    };

    const onMotionChange = () => {
      if (motionBlocked()) onLeave();
    };

    parent.addEventListener("pointermove", onMove, { passive: true });
    parent.addEventListener("pointerleave", onLeave);
    parent.addEventListener("pointercancel", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    reduceMotion.addEventListener("change", onMotionChange);
    const observer = new MutationObserver(onMotionChange);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      parent.removeEventListener("pointermove", onMove);
      parent.removeEventListener("pointerleave", onLeave);
      parent.removeEventListener("pointercancel", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceMotion.removeEventListener("change", onMotionChange);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className="cursor-spotlight" aria-hidden="true">
      <div className="cursor-spotlight-glow" style={{ width: GLOW_SIZE, height: GLOW_SIZE }} />
    </div>
  );
}
