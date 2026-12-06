import type { TaskPriority } from "@/types/database";

// Phase 3 — Priority management + rule-based Eisenhower recommendation.
// Pure logic only (no AI, no DB). Shared by server and client code.

export const PRIORITY_LEVELS = ["P1", "P2", "P3", "P4"] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

/** Value stored in `tasks.priority`. `null` = Unprioritized. */
export type PriorityValue = TaskPriority | null;

export const UNPRIORITIZED_LABEL = "Unprioritized";
export const UNPRIORITIZED_LABEL_ID = "Belum ditentukan";

export const PRIORITY_LABEL: Record<PriorityLevel, string> = {
  P1: "Do First",
  P2: "Schedule",
  P3: "Delegate",
  P4: "Eliminate",
};

export const PRIORITY_LABEL_ID: Record<PriorityLevel, string> = {
  P1: "Kerjakan sekarang",
  P2: "Jadwalkan",
  P3: "Delegasikan",
  P4: "Hilangkan",
};

export const PRIORITY_MEANING: Record<PriorityLevel, string> = {
  P1: "Penting dan mendesak.",
  P2: "Penting tetapi tidak mendesak.",
  P3: "Tidak penting tetapi mendesak.",
  P4: "Tidak penting dan tidak mendesak.",
};

/** Quadrant copy for the Eisenhower matrix. */
export const QUADRANT: Record<PriorityLevel, { title: string; hint: string; important: boolean; urgent: boolean }> = {
  P1: { title: "P1 · Do First", hint: "Penting + mendesak", important: true, urgent: true },
  P2: { title: "P2 · Schedule", hint: "Penting + tidak mendesak", important: true, urgent: false },
  P3: { title: "P3 · Delegate", hint: "Tidak penting + mendesak", important: false, urgent: true },
  P4: { title: "P4 · Eliminate", hint: "Tidak penting + tidak mendesak", important: false, urgent: false },
};

/** Lower sorts first. Unprioritized sorts last. */
export const PRIORITY_ORDER: Record<string, number> = { P1: 0, P2: 1, P3: 2, P4: 3 };

export function isPriorityLevel(value: unknown): value is PriorityLevel {
  return typeof value === "string" && (PRIORITY_LEVELS as readonly string[]).includes(value);
}

export function normalizePriority(value: unknown): PriorityValue {
  return isPriorityLevel(value) ? value : null;
}

export function prioritySortRank(value: PriorityValue): number {
  return value ? PRIORITY_ORDER[value] ?? PRIORITY_LEVELS.length : PRIORITY_LEVELS.length;
}

export function comparePriority(a: PriorityValue, b: PriorityValue): number {
  return prioritySortRank(a) - prioritySortRank(b);
}

export function priorityLabel(value: PriorityValue): string {
  return value ? `${value} · ${PRIORITY_LABEL[value]}` : UNPRIORITIZED_LABEL;
}

export function priorityAriaLabel(value: PriorityValue): string {
  return value ? `Prioritas ${value}, ${PRIORITY_LABEL[value]}` : `Prioritas tidak ditentukan`;
}

// ---------------------------------------------------------------------------
// Rule-based recommendation (FR-07). NO AI.
// Deadline does NOT determine importance. Overdue does NOT automatically = P1.
// ---------------------------------------------------------------------------

export type ImportanceAnswer = boolean | null; // null = belum dijawab

/**
 * Mapping:
 *   Important + Urgent     => P1
 *   Important + !Urgent    => P2
 *   !Important + Urgent    => P3
 *   !Important + !Urgent   => P4
 */
export function recommendPriority(important: boolean, urgent: boolean): PriorityLevel {
  if (important && urgent) return "P1";
  if (important && !urgent) return "P2";
  if (!important && urgent) return "P3";
  return "P4";
}

/** Recommendation is only available once BOTH questions are answered. */
export function recommendPriorityOrNull(important: ImportanceAnswer, urgent: ImportanceAnswer): PriorityLevel | null {
  if (important === null || urgent === null) return null;
  return recommendPriority(important, urgent);
}

/** Eisenhower quadrant for a task priority (matrix placement). */
export function quadrantOf(priority: PriorityValue): PriorityLevel | "unprioritized" {
  return priority ?? "unprioritized";
}

// ---------------------------------------------------------------------------
// Design tokens (docs/DESIGN.md §4.5). Soft quadrant colors, text contrast kept.
// Never color-only: P1-P4 letters + labels always shown.
// ---------------------------------------------------------------------------

export type PriorityTokens = {
  fgLight: string;
  bgLight: string;
  borderLight: string;
  fgDark: string;
  bgDark: string;
  borderDark: string;
};

export const PRIORITY_TOKENS: Record<PriorityLevel, PriorityTokens> = {
  P1: { fgLight: "#8F4632", bgLight: "#F3E2DA", borderLight: "#E3C0AF", fgDark: "#E7A98F", bgDark: "#3A2A24", borderDark: "#5E3B30" },
  P2: { fgLight: "#4F6B4F", bgLight: "#E4EADF", borderLight: "#C7D4BC", fgDark: "#B4C9A5", bgDark: "#2A362B", borderDark: "#455A46" },
  P3: { fgLight: "#7C5F28", bgLight: "#F4EAD3", borderLight: "#E2D0A8", fgDark: "#E4C98C", bgDark: "#3A3322", borderDark: "#5E5230" },
  P4: { fgLight: "#5D675D", bgLight: "#E9ECE7", borderLight: "#CBD2C8", fgDark: "#B2BAB0", bgDark: "#303631", borderDark: "#4A554B" },
};

export const UNPRIORITIZED_TOKENS: PriorityTokens = {
  fgLight: "#667065",
  bgLight: "transparent",
  borderLight: "#8C8878",
  fgDark: "#A6B0A3",
  bgDark: "transparent",
  borderDark: "#5E6A5F",
};

export function priorityTokens(value: PriorityValue): PriorityTokens {
  return value ? PRIORITY_TOKENS[value] : UNPRIORITIZED_TOKENS;
}
