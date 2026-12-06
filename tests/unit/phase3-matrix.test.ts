import { describe, it, expect } from "vitest";
import { bucketOf, groupByBucket, matchesCategoryFilter, matchesDateFilter, compareMatrixTasks, isDateFilter, type MatrixTask } from "@/features/tasks/matrix";

function task(partial: Partial<MatrixTask> & { id: string }): MatrixTask {
  return { status: "pending", priority: null, planned_date: null, due_date: null, due_time: null, ...partial };
}

describe("Phase 3 — matrix grouping (no duplicates)", () => {
  it("each task lands in exactly one bucket", () => {
    const tasks = [
      task({ id: "a", priority: "P1" }),
      task({ id: "b", priority: "P2" }),
      task({ id: "c", priority: "P3" }),
      task({ id: "d", priority: "P4" }),
      task({ id: "e", priority: null }),
    ];
    const g = groupByBucket(tasks);
    expect(g.P1.map((t) => t.id)).toEqual(["a"]);
    expect(g.P2.map((t) => t.id)).toEqual(["b"]);
    expect(g.P3.map((t) => t.id)).toEqual(["c"]);
    expect(g.P4.map((t) => t.id)).toEqual(["d"]);
    expect(g.unprioritized.map((t) => t.id)).toEqual(["e"]);
    const total = g.P1.length + g.P2.length + g.P3.length + g.P4.length + g.unprioritized.length;
    expect(total).toBe(tasks.length); // no duplicate, no drop
  });

  it("moving a task between quadrants only changes its priority bucket", () => {
    const t = task({ id: "x", priority: "P1" });
    expect(bucketOf(t)).toBe("P1");
    expect(bucketOf({ ...t, priority: "P3" })).toBe("P3"); // same task, new bucket
    expect(bucketOf({ ...t, priority: null })).toBe("unprioritized");
  });

  it("unprioritized tasks are kept (not dropped)", () => {
    const g = groupByBucket([task({ id: "u", priority: null })]);
    expect(g.unprioritized).toHaveLength(1);
  });
});

describe("Phase 3 — matrix filters", () => {
  const tasks = [
    task({ id: "a", priority: "P1", planned_date: "2026-12-05" }),
    task({ id: "b", priority: "P2", due_date: "2026-12-04" }),
    task({ id: "c", priority: "P3", due_date: "2026-12-05" }),
  ];
  // fake `category_id` for category filter tests
  const withCat = (t: MatrixTask, category_id: string | null) => ({ ...t, category_id });

  it("category filter", () => {
    expect(matchesCategoryFilter(withCat(tasks[0], "c1"), "all")).toBe(true);
    expect(matchesCategoryFilter(withCat(tasks[0], "c1"), "c1")).toBe(true);
    expect(matchesCategoryFilter(withCat(tasks[0], "c1"), "c2")).toBe(false);
    expect(matchesCategoryFilter(withCat(tasks[0], null), "none")).toBe(true);
  });

  it("date filter: today / overdue / scheduled / unscheduled / specific", () => {
    const today = "2026-12-05";
    const tz = "Asia/Jakarta";
    const now = new Date("2026-12-05T03:00:00Z");
    expect(matchesDateFilter(tasks[0], "today", today, tz, now)).toBe(true); // planned today
    expect(matchesDateFilter(tasks[1], "overdue", today, tz, now)).toBe(true); // due yesterday
    expect(matchesDateFilter(tasks[0], "scheduled", today, tz, now)).toBe(true);
    expect(matchesDateFilter(task({ id: "z" }), "unscheduled", today, tz, now)).toBe(true);
    expect(matchesDateFilter(tasks[1], "date:2026-12-04", today, tz, now)).toBe(true); // due date match
    expect(matchesDateFilter(tasks[1], "date:2026-12-05", today, tz, now)).toBe(false);
    expect(matchesDateFilter(tasks[0], "all", today, tz, now)).toBe(true);
  });

  it("isDateFilter", () => {
    expect(isDateFilter("all")).toBe(true);
    expect(isDateFilter("date:2026-12-05")).toBe(true);
    expect(isDateFilter("date:bad")).toBe(false);
    expect(isDateFilter("nope")).toBe(false);
  });
});

describe("Phase 3 — matrix ordering", () => {
  it("planned/due asc, then priority, then created", () => {
    const a = { ...task({ id: "a", priority: "P4", planned_date: "2026-12-06" }), created_at: "2026-01-01" };
    const b = { ...task({ id: "b", priority: "P1", planned_date: "2026-12-05" }), created_at: "2026-01-02" };
    expect(compareMatrixTasks(b, a)).toBeLessThan(0); // earlier date first
  });
});
