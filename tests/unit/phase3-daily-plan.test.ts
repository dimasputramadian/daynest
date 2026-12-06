import { describe, it, expect } from "vitest";
import { canAddToPlan, moveTaskToPosition, reorderTaskIds, DAILY_PLAN_MAX_ITEMS } from "@/features/planning/types";
import { reorderDailyPlanSchema, addDailyPlanTaskSchema } from "@/features/planning/schema";

describe("Phase 3 — Daily Top Three constraints", () => {
  it("max three items", () => {
    expect(DAILY_PLAN_MAX_ITEMS).toBe(3);
  });

  it("canAddToPlan: max 3 + no duplicate", () => {
    expect(canAddToPlan([], "a")).toBe(true);
    expect(canAddToPlan([{ task_id: "a" }], "b")).toBe(true);
    expect(canAddToPlan([{ task_id: "a" }, { task_id: "b" }, { task_id: "c" }], "d")).toBe(false); // full
    expect(canAddToPlan([{ task_id: "a" }], "a")).toBe(false); // duplicate
    expect(canAddToPlan([{ task_id: "a" }, { task_id: "b" }], "a")).toBe(false); // duplicate
  });

  it("optional: 1..3, not required to be 3", () => {
    expect(canAddToPlan([], "a")).toBe(true);
    // no requirement that list reach length 3
  });
});

describe("Phase 3 — atomic reorder (pure) + schema", () => {
  it("reorderTaskIds moves items", () => {
    expect(reorderTaskIds(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(reorderTaskIds(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(reorderTaskIds(["a", "b", "c"], 1, 1)).toEqual(["a", "b", "c"]);
  });

  it("rejects out-of-range", () => {
    expect(reorderTaskIds(["a", "b"], 5, 0)).toBeNull();
    expect(reorderTaskIds(["a", "b"], 0, 9)).toBeNull();
    expect(reorderTaskIds(["a", "b"], -1, 0)).toBeNull();
  });

  it("moveTaskToPosition (1-based) + Naikkan/Turunkan", () => {
    expect(moveTaskToPosition(["a", "b", "c"], "c", 1)).toEqual(["c", "a", "b"]);
    expect(moveTaskToPosition(["a", "b", "c"], "a", 2)).toEqual(["b", "a", "c"]);
    expect(moveTaskToPosition(["a", "b", "c"], "x", 1)).toBeNull();
  });

  it("schema rejects duplicates + >3 + bad ids", () => {
    const a = "11111111-1111-4111-8111-111111111111";
    const b = "22222222-2222-4222-8222-222222222222";
    expect(reorderDailyPlanSchema.safeParse({ orderedTaskIds: [a, b] }).success).toBe(true);
    expect(reorderDailyPlanSchema.safeParse({ orderedTaskIds: [a, a] }).success).toBe(false); // duplicate
    expect(reorderDailyPlanSchema.safeParse({ orderedTaskIds: [a, b, a] }).success).toBe(false);
    const four = [a, b, "33333333-3333-4333-8333-333333333333", "44444444-4444-4444-8444-444444444444"];
    expect(reorderDailyPlanSchema.safeParse({ orderedTaskIds: four }).success).toBe(false); // >3
    expect(reorderDailyPlanSchema.safeParse({ orderedTaskIds: ["nope"] }).success).toBe(false);
    expect(addDailyPlanTaskSchema.safeParse({ taskId: a }).success).toBe(true);
    expect(addDailyPlanTaskSchema.safeParse({ taskId: "nope" }).success).toBe(false);
  });
});
