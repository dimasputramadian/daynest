"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type IconTooltipProps = {
  label: string;
  children: React.ReactNode;
  className?: string;
  side?: "top" | "bottom" | "right";
};

type Placement = { top: number; left: number; transform: string };

/**
 * Reusable tooltip for icon-only controls.
 * - Shows on hover and keyboard focus (focus-within).
 * - Keeps an sr-only label for touch/mobile (no hover reliance).
 * - Renders in a fixed-position portal, so it is never clipped by
 *   `overflow` containers (sidebar nav, drawers, dialogs).
 */
export function IconTooltip({ label, children, className, side = "bottom" }: IconTooltipProps) {
  const triggerRef = React.useRef<HTMLSpanElement>(null);
  const tooltipRef = React.useRef<HTMLSpanElement>(null);
  const [open, setOpen] = React.useState(false);
  const [placement, setPlacement] = React.useState<Placement | null>(null);

  const place = React.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const r = trigger.getBoundingClientRect();
    const tip = tooltipRef.current;
    const width = tip?.offsetWidth ?? 0;
    const height = tip?.offsetHeight ?? 0;
    const gap = 8;
    const margin = 8;

    if (side === "right") {
      const halfHeight = height / 2;
      setPlacement({
        top: Math.min(Math.max(r.top + r.height / 2, margin + halfHeight), window.innerHeight - margin - halfHeight),
        left: r.right + gap,
        transform: "translateY(-50%)",
      });
      return;
    }

    const halfWidth = width / 2;
    const center = Math.min(
      Math.max(r.left + r.width / 2, margin + halfWidth),
      window.innerWidth - margin - halfWidth,
    );
    setPlacement(
      side === "top"
        ? { top: r.top - gap, left: center, transform: "translate(-50%, -100%)" }
        : { top: r.bottom + gap, left: center, transform: "translate(-50%, 0)" },
    );
  }, [side]);

  // Measure the tooltip once mounted and keep it anchored while scrolling/resizing.
  React.useEffect(() => {
    if (!open) return;
    const tip = tooltipRef.current;
    const onReflow = () => place();
    const observer = tip ? new ResizeObserver(onReflow) : null;
    if (tip) observer?.observe(tip);
    window.addEventListener("scroll", onReflow, true);
    window.addEventListener("resize", onReflow);
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onReflow, true);
      window.removeEventListener("resize", onReflow);
    };
  }, [open, place]);

  const show = () => {
    place(); // anchor to the trigger before the portal paints
    setOpen(true);
  };

  // Portal into the active fullscreen element when there is one (Focus mode),
  // otherwise into <body>. Rendering outside a fullscreen subtree would make
  // the tooltip invisible while the Fullscreen API is active.
  const portalTarget = open && typeof document !== "undefined" ? document.fullscreenElement ?? document.body : null;

  return (
    <span
      ref={triggerRef}
      className={cn("relative inline-flex", className)}
      onPointerEnter={show}
      onPointerLeave={() => setOpen(false)}
      onFocus={show}
      onBlur={() => setOpen(false)}
    >
      {children}
      {portalTarget
        ? createPortal(
            <span
              ref={tooltipRef}
              role="tooltip"
              aria-hidden="true"
              style={
                placement
                  ? { position: "fixed", top: placement.top, left: placement.left, transform: placement.transform }
                  : { position: "fixed", top: 0, left: 0 }
              }
              className={cn(
                "pointer-events-none z-50 max-w-[min(240px,calc(100vw-16px))] whitespace-normal break-words rounded-md border border-border-strong bg-ink px-2 py-1 text-[11px] font-medium leading-tight text-canvas shadow-sm [overflow-wrap:anywhere]",
                "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95",
              )}
            >
              {label}
            </span>,
            portalTarget,
          )
        : null}
      <span className="sr-only">{label}</span>
    </span>
  );
}
