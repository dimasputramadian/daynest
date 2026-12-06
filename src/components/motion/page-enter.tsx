"use client";

import { motion } from "motion/react";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";

type Props = {
  children: React.ReactNode;
  className?: string;
  /** Set true for above-the-fold/LCP-heavy wrappers to avoid hiding content. */
  immediate?: boolean;
};

export function PageEnter({ children, className, immediate = false }: Props) {
  const reduce = useEffectiveReducedMotion();
  // LCP-safe: the above-the-fold wrapper and its main content are never hidden.
  // Only non-critical wrappers opt into the fade/slide entrance.
  if (immediate || reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGroup({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduce = useEffectiveReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useEffectiveReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
      }}
    >
      {children}
    </motion.div>
  );
}
