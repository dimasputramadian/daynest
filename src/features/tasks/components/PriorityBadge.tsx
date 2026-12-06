"use client";

import { motion } from "motion/react";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PRIORITY_LABEL,
  UNPRIORITIZED_LABEL,
  priorityAriaLabel,
  type PriorityValue,
} from "@/features/tasks/priority";

/**
 * Consistent priority indicator (Phase 3).
 * Never color-only: always shows the P1-P4 code / "Unprioritized" label + accessible name.
 */
export function PriorityBadge({
  priority,
  className,
  showLabel = true,
  size = "md",
  animate = true,
}: {
  priority: PriorityValue;
  className?: string;
  showLabel?: boolean;
  size?: "sm" | "md";
  animate?: boolean;
}) {
  const reduce = useEffectiveReducedMotion();
  const code = priority ?? "unp";
  const codeLabel = priority ?? "—";
  const shortLabel = priority ? PRIORITY_LABEL[priority] : UNPRIORITIZED_LABEL;
  const fullText = priority ? `${priority} · ${shortLabel}` : UNPRIORITIZED_LABEL;

  return (
    <motion.span
      role="status"
      aria-label={priorityAriaLabel(priority)}
      title={fullText}
      layout={animate && !reduce ? true : undefined}
      transition={reduce ? { duration: 0 } : { duration: 0.18, ease: "easeOut" }}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border font-semibold",
        size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]",
        className,
      )}
      style={{
        color: `var(--p-${code}-fg)`,
        backgroundColor: `var(--p-${code}-bg)`,
        borderColor: `var(--p-${code}-border)`,
      }}
    >
      <Flag className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden />
      <span aria-hidden>{codeLabel}</span>
      {showLabel ? <span aria-hidden>{`· ${shortLabel}`}</span> : null}
      <span className="sr-only">{fullText}</span>
    </motion.span>
  );
}
