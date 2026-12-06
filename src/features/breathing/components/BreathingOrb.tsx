"use client";

import type { RefObject } from "react";
import { ORB_IDLE_SCALE } from "@/features/breathing/breathing-engine";

/**
 * Calm concentric breathing orb. 2 concentric rings + core; moss/olive fill,
 * thin border, no gradient/particles. The `.breathe-orb-circles` node is scaled
 * imperatively (transform only) via `orbRef`; sibling text never scales.
 * When reduced motion is on, it renders as a static circle.
 */
export function BreathingOrb({
  orbRef,
  reduceMotion,
  sizeClass = "breathe-orb",
}: {
  orbRef: RefObject<HTMLDivElement | null>;
  reduceMotion: boolean;
  sizeClass?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center ${sizeClass}`} aria-hidden="true">
      <div
        ref={orbRef}
        className="breathe-orb-circles"
        style={{
          transform: reduceMotion ? `scale(${ORB_IDLE_SCALE})` : undefined,
          transformOrigin: "50% 50%",
          willChange: reduceMotion ? undefined : "transform",
        }}
      >
        <span className="breathe-orb-ring breathe-orb-ring-outer" />
        <span className="breathe-orb-ring breathe-orb-ring-inner" />
        <span className="breathe-orb-core" />
      </div>
    </div>
  );
}
