import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Short contextual guidance: purpose + benefit + light use hint (1–2 sentences).
 * Calm, non-lecturing; no claims; doesn't shame; fits Daynest spacing. NOT a banner/card.
 */
export function FeatureIntro({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-2 max-w-2xl text-sm leading-6 text-muted-foreground", className)}>{children}</p>;
}
