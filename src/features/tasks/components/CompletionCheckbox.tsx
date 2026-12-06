"use client";

import { motion } from "motion/react";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { Checkbox } from "@/components/ui/checkbox";

/** Checkbox completion with a subtle scale animation; respects reduced motion. */
export function CompletionCheckbox({
  checked, disabled, onChange, ariaLabel, className,
}: {
  checked: boolean; disabled?: boolean; onChange: () => void; ariaLabel: string; className?: string;
}) {
  const reduce = useEffectiveReducedMotion();
  return (
    <motion.span
      key={checked ? "checked" : "unchecked"}
      initial={reduce ? false : { scale: 0.82, opacity: 0.6 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={reduce ? { duration: 0 } : { duration: 0.16, ease: "easeOut" }}
      className={className ?? "inline-flex"}
    >
      <Checkbox checked={checked} disabled={disabled} onChange={onChange} aria-label={ariaLabel} />
    </motion.span>
  );
}
