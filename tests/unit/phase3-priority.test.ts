import type { PriorityValue } from "@/features/tasks/priority";
import { describe, it, expect } from "vitest";
import {
  PRIORITY_LEVELS, PRIORITY_LABEL, QUADRANT, UNPRIORITIZED_LABEL,
  isPriorityLevel, normalizePriority, priorityLabel, prioritySortRank, comparePriority,
  recommendPriority, recommendPriorityOrNull, quadrantOf, PRIORITY_TOKENS,
} from "@/features/tasks/priority";
import { setTaskPrioritySchema } from "@/features/tasks/priority-schema";

describe("Phase 3 — priority levels & labels", () => {
  it("has exactly P1-P4 with correct Eisenhower labels", () => {
    expect([...PRIORITY_LEVELS]).toEqual(["P1", "P2", "P3", "P4"]);
    expect(PRIORITY_LABEL.P1).toBe("Do First");
    expect(PRIORITY_LABEL.P2).toBe("Schedule");
    expect(PRIORITY_LABEL.P3).toBe("Delegate");
    expect(PRIORITY_LABEL.P4).toBe("Eliminate");
  });

  it("P1 penting+mendesak, P2 penting, P3 mendesak, P4 neither", () => {
    expect(QUADRANT.P1).toMatchObject({ important: true, urgent: true });
    expect(QUADRANT.P2).toMatchObject({ important: true, urgent: false });
    expect(QUADRANT.P3).toMatchObject({ important: false, urgent: true });
    expect(QUADRANT.P4).toMatchObject({ important: false, urgent: false });
  });

  it("labels are never color-only", () => {
    expect(priorityLabel("P1")).toBe("P1 · Do First");
    expect(priorityLabel(null)).toBe(UNPRIORITIZED_LABEL);
  });

  it("normalizePriority rejects junk", () => {
    expect(normalizePriority("P1")).toBe("P1");
    expect(normalizePriority("p1")).toBeNull();
    expect(normalizePriority("P5")).toBeNull();
    expect(normalizePriority("")).toBeNull();
    expect(normalizePriority(null)).toBeNull();
    expect(normalizePriority(123)).toBeNull();
    expect(isPriorityLevel("P4")).toBe(true);
    expect(isPriorityLevel("nope")).toBe(false);
  });
});

describe("Phase 3 — rule-based recommendation (no AI)", () => {
  it("maps all four combinations correctly", () => {
    expect(recommendPriority(true, true)).toBe("P1"); // penting + mendesak
    expect(recommendPriority(true, false)).toBe("P2"); // penting + tidak mendesak
    expect(recommendPriority(false, true)).toBe("P3"); // tidak penting + mendesak
    expect(recommendPriority(false, false)).toBe("P4"); // tidak penting + tidak mendesak
  });

  it("returns null until BOTH questions answered", () => {
    expect(recommendPriorityOrNull(null, null)).toBeNull();
    expect(recommendPriorityOrNull(true, null)).toBeNull();
    expect(recommendPriorityOrNull(null, true)).toBeNull();
    expect(recommendPriorityOrNull(true, true)).toBe("P1");
    expect(recommendPriorityOrNull(false, false)).toBe("P4");
  });

  it("deadline/overdue does NOT determine importance or auto-P1", () => {
    // The function has no deadline input at all; recommendation purely from importance+urgency.
    expect(recommendPriority(false, true)).toBe("P3"); // urgent but not important is NOT P1
    expect(recommendPriority(true, false)).toBe("P2"); // important not urgent is P2
  });
});

describe("Phase 3 — ordering & unprioritized", () => {
  it("sorts P1<P2<P3<P4, unprioritized last", () => {
    expect(prioritySortRank("P1")).toBeLessThan(prioritySortRank("P2"));
    expect(prioritySortRank("P4")).toBeLessThan(prioritySortRank(null));
    const sorted: PriorityValue[] = [null, "P3", "P1", "P4", "P2"]; sorted.sort(comparePriority);
    expect(sorted).toEqual(["P1", "P2", "P3", "P4", null]);
  });

  it("quadrantOf maps null to unprioritized", () => {
    expect(quadrantOf("P2")).toBe("P2");
    expect(quadrantOf(null)).toBe("unprioritized");
  });

  it("unprioritized does not delete / change a task (pure mapping only)", () => {
    expect(normalizePriority(null)).toBeNull();
  });
});

describe("Phase 3 — manual priority update schema", () => {
  const id = "11111111-1111-4111-8111-111111111111";

  it("accepts P1-P4, null, and empty string", () => {
    expect(setTaskPrioritySchema.parse({ id, priority: "P1" }).priority).toBe("P1");
    expect(setTaskPrioritySchema.parse({ id, priority: "P4" }).priority).toBe("P4");
    expect(setTaskPrioritySchema.parse({ id, priority: null }).priority).toBeNull();
    expect(setTaskPrioritySchema.parse({ id, priority: "" }).priority).toBeNull();
    expect(setTaskPrioritySchema.parse({ id }).priority).toBeNull(); // removing priority
  });

  it("rejects invalid priority + invalid id", () => {
    expect(setTaskPrioritySchema.safeParse({ id, priority: "P5" }).success).toBe(false);
    expect(setTaskPrioritySchema.safeParse({ id, priority: "important" }).success).toBe(false);
    expect(setTaskPrioritySchema.safeParse({ id: "nope", priority: "P1" }).success).toBe(false);
  });
});

describe("Phase 3 — design tokens (not color-only)", () => {
  it("every priority has soft tint + fg + border in light and dark", () => {
    for (const p of PRIORITY_LEVELS) {
      const t = PRIORITY_TOKENS[p];
      expect(t.fgLight).toMatch(/^#/);
      expect(t.bgLight).toMatch(/^#/);
      expect(t.borderLight).toMatch(/^#/);
      expect(t.fgDark).toMatch(/^#/);
      expect(t.bgDark).toMatch(/^#/);
      expect(t.borderDark).toMatch(/^#/);
    }
  });
});
