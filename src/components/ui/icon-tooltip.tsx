import * as React from "react";
import { cn } from "@/lib/utils";

type IconTooltipProps = {
  label: string;
  children: React.ReactNode;
  className?: string;
  side?: "top" | "bottom";
};

/**
 * Reusable tooltip for icon-only controls.
 * - Shows on hover and keyboard focus (focus-within).
 * - Keeps an sr-only label for touch/mobile (no hover reliance).
 * - Uses high-contrast colors and is not clipped by overflow-hidden parents (positioned above/below).
 */
export function IconTooltip({ label, children, className, side = "bottom" }: IconTooltipProps) {
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 z-50 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-[#43584a] bg-[#292f29] px-2 py-1 text-[11px] font-medium leading-none text-[#f4f7f2] shadow-sm",
          "group-hover/tip:block group-focus-within/tip:block",
          "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95",
          side === "bottom" ? "top-full mt-2" : "bottom-full mb-2",
        )}
      >
        {label}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
