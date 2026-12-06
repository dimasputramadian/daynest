import { describe, it, expect } from "vitest";
import { computeReviewStats, type TaskRow, type FocusRow } from "@/features/review/compute";
import {
  dayOfWeek,
  localDateOf,
  mondayOf,
  parseOffset,
  parsePeriod,
  rangeFor,
  REVIEW_PERIODS,
} from "@/features/review/review-period";

// ---- period math ----
describe("Phase 7 - review period", () => {
  it("known filters", () => {
    expect([...REVIEW_PERIODS]).toEqual(["today", "this_week", "last_week", "this_month"]);
    expect(parsePeriod("this_month")).toBe("this_month");
    expect(parsePeriod("nope")).toBe("this_week");
    expect(parsePeriod(null)).toBe("this_week");
    expect(parseOffset("2")).toBe(2);
    expect(parseOffset("-1")).toBe(-1);
    expect(parseOffset("x")).toBe(0);
    expect(parseOffset(null)).toBe(0);
  });

  it("week starts Monday (Minggu Senin–Minggu)", () => {
    // 2026-12-06 is a Sunday
    expect(dayOfWeek("2026-12-06")).toBe(0);
    expect(mondayOf("2026-12-06")).toBe("2026-11-30");
    expect(mondayOf("2026-11-30")).toBe("2026-11-30"); // Monday
    expect(mondayOf("2026-12-04")).toBe("2026-11-30"); // Friday
  });

  it("today", () => {
    const r = rangeFor("today", 0, "2026-12-06");
    expect(r.start).toBe("2026-12-06");
    expect(r.end).toBe("2026-12-06");
    expect(r.days).toEqual(["2026-12-06"]);
  });

  it("this_week = Monday..Sunday, 7 days", () => {
    const r = rangeFor("this_week", 0, "2026-12-06"); // Sunday
    expect(r.start).toBe("2026-11-30");
    expect(r.end).toBe("2026-12-06");
    expect(r.days.length).toBe(7);
  });

  it("last_week = previous Monday..Sunday", () => {
    const r = rangeFor("last_week", 0, "2026-12-06");
    expect(r.start).toBe("2026-11-23");
    expect(r.end).toBe("2026-11-29");
    expect(r.days.length).toBe(7);
  });

  it("this_month = first..last of month", () => {
    const r = rangeFor("this_month", 0, "2026-12-06");
    expect(r.start).toBe("2026-12-01");
    expect(r.end).toBe("2026-12-31");
    expect(r.days.length).toBe(31);
  });

  it("offset shifts periods", () => {
    expect(rangeFor("this_week", 1, "2026-12-06").start).toBe("2026-12-07");
    expect(rangeFor("this_week", -1, "2026-12-06").start).toBe("2026-11-23");
    expect(rangeFor("this_month", 1, "2026-12-06").start).toBe("2027-01-01");
    expect(rangeFor("today", 1, "2026-12-06").start).toBe("2026-12-07");
    // last_week + offset
    expect(rangeFor("last_week", 1, "2026-12-06").start).toBe("2026-11-30");
  });

  it("handles leap February", () => {
    const r = rangeFor("this_month", 0, "2028-02-10"); // 2028 leap
    expect(r.end).toBe("2028-02-29");
  });

  it("UTC buffers padded ±1 day", () => {
    const r = rangeFor("today", 0, "2026-12-06");
    expect(r.utcStartBuffer).toBe("2026-12-05T00:00:00.000Z");
    expect(r.utcEndBuffer).toBe("2026-12-07T23:59:59.999Z");
  });
});

// ---- timezone bucketing ----
describe("Phase 7 - timezone", () => {
  it("localDateOf converts UTC instant to user-local date", () => {
    // 2026-12-05T18:30Z -> Asia/Jakarta (+7) = 2026-12-06 01:30
    expect(localDateOf("2026-12-05T18:30:00Z", "Asia/Jakarta")).toBe("2026-12-06");
    expect(localDateOf("2026-12-05T18:30:00Z", "UTC")).toBe("2026-12-05");
    expect(localDateOf("2026-12-05T18:30:00Z", "America/New_York")).toBe("2026-12-05");
  });

  it("day boundary in user timezone vs UTC", () => {
    // completed just after midnight Jakarta = previous UTC day
    const ts = "2026-12-05T17:30:00Z"; // Jakarta 2026-12-06 00:30
    expect(localDateOf(ts, "Asia/Jakarta")).toBe("2026-12-06");
    expect(localDateOf(ts, "UTC")).toBe("2026-12-05");
  });
});

// ---- helpers to build rows ----
const TZ = "UTC";
function task(over: Partial<TaskRow> & { id: string }): TaskRow {
  return { status: "pending", priority: null, category_id: null, created_at: "2026-12-01T00:00:00Z", completed_at: null, ...over };
}
function range(today = "2026-12-06") {
  return rangeFor("this_week", 0, today); // 2026-11-30..2026-12-06 UTC
}
function base(over: Partial<Parameters<typeof computeReviewStats>[0]> = {}) {
  return {
    range: range(),
    tz: TZ,
    tasks: [] as TaskRow[],
    tasksById: {} as Record<string, TaskRow>,
    categories: [{ id: "c1", name: "Kuliah" }, { id: "c2", name: "Kerja" }],
    focus: [] as FocusRow[],
    journal: [],
    plans: [],
    planItems: [],
    ...over,
  };
}

describe("Phase 7 - task statistics accuracy", () => {
  it("completed in period uses completed_at, NOT updated_at; status required", () => {
    const r = range();
    const tasks = [
      task({ id: "a", status: "completed", completed_at: "2026-12-03T10:00:00Z", created_at: "2026-12-01T00:00:00Z", priority: "P1", category_id: "c1" }),
      // completed before period -> not counted
      task({ id: "b", status: "completed", completed_at: "2026-11-01T10:00:00Z", created_at: "2026-11-01T00:00:00Z" }),
      // pending (no completed_at)
      task({ id: "c", status: "pending", created_at: "2026-12-02T00:00:00Z" }),
      // in_progress
      task({ id: "d", status: "in_progress", created_at: "2026-12-04T00:00:00Z", priority: "P3" }),
    ];
    const s = computeReviewStats(base({ tasks, range: r }));
    expect(s.tasksCompleted).toBe(1); // only "a"
    expect(s.tasksCreated).toBe(3); // a,c,d created in period
    expect(s.unfinished).toBe(2); // c,d
    expect(s.considered).toBe(3); // a,c,d (b neither created nor completed in period)
    expect(s.completionRate).toBeCloseTo(1 / 3, 5);
  });

  it("reopened task is NOT counted as completed (status pending + completed_at null)", () => {
    const r = range();
    const tasks = [
      task({ id: "a", status: "pending", completed_at: null, created_at: "2026-12-01T00:00:00Z", priority: "P2" }),
    ];
    const s = computeReviewStats(base({ tasks, range: r }));
    expect(s.tasksCompleted).toBe(0);
    expect(s.unfinished).toBe(1);
  });

  it("does not fabricate; empty => zeros but hasAnyData=false", () => {
    const s = computeReviewStats(base({ tasks: [] }));
    expect(s.tasksCompleted).toBe(0);
    expect(s.completionRate).toBe(0);
    expect(s.hasAnyData).toBe(false);
  });

  it("completed by category (PRD), null -> Tanpa kategori", () => {
    const r = range();
    const tasks = [
      task({ id: "a", status: "completed", completed_at: "2026-12-02T00:00:00Z", created_at: "2026-12-01T00:00:00Z", category_id: "c1" }),
      task({ id: "b", status: "completed", completed_at: "2026-12-03T00:00:00Z", created_at: "2026-12-01T00:00:00Z", category_id: "c1" }),
      task({ id: "c", status: "completed", completed_at: "2026-12-04T00:00:00Z", created_at: "2026-12-01T00:00:00Z", category_id: null }),
      task({ id: "d", status: "completed", completed_at: "2026-12-05T00:00:00Z", created_at: "2026-12-01T00:00:00Z", category_id: "c2" }),
    ];
    const s = computeReviewStats(base({ tasks, range: r }));
    expect(s.completedByCategory).toEqual([
      { category: "Kuliah", count: 2 },
      { category: "Kerja", count: 1 },
      { category: "Tanpa kategori", count: 1 },
    ]);
  });

  it("priority distribution incl Tanpa prioritas, order P1..P4", () => {
    const r = range();
    const tasks = [
      task({ id: "a", status: "pending", created_at: "2026-12-02T00:00:00Z", priority: "P1" }),
      task({ id: "b", status: "pending", created_at: "2026-12-02T00:00:00Z", priority: "P4" }),
      task({ id: "c", status: "pending", created_at: "2026-12-02T00:00:00Z", priority: null }),
      task({ id: "d", status: "pending", created_at: "2026-12-02T00:00:00Z", priority: "P1" }),
      // completed in period created before -> still considered
      task({ id: "e", status: "completed", created_at: "2026-11-01T00:00:00Z", completed_at: "2026-12-03T00:00:00Z", priority: "P2" }),
    ];
    const s = computeReviewStats(base({ tasks, range: r }));
    expect(s.priorityDistribution).toEqual([
      { priority: "P1", count: 2 },
      { priority: "P2", count: 1 },
      { priority: "P4", count: 1 },
      { priority: "Tanpa prioritas", count: 1 },
    ]);
  });

  it("tasksPerDay buckets created & completed by local date; full day list", () => {
    const r = rangeFor("today", 0, "2026-12-06");
    const tasks = [task({ id: "a", status: "completed", created_at: "2026-12-06T05:00:00Z", completed_at: "2026-12-06T06:00:00Z" })];
    const s = computeReviewStats(base({ tasks, range: r }));
    expect(s.tasksPerDay.length).toBe(1);
    expect(s.tasksPerDay[0]).toEqual({ date: "2026-12-06", created: 1, completed: 1 });
  });


});

// ---- focus ----
describe("Phase 7 - focus statistics accuracy", () => {
  const r = range();
  function focus(over: Partial<FocusRow>): FocusRow {
    return { session_type: "focus", status: "completed", actual_duration_seconds: 1500, started_at: "2026-12-02T09:00:00Z", ended_at: "2026-12-02T09:25:00Z", ...over };
  }

  it("counts only session_type=focus, status completed|stopped, actual_duration>0", () => {
    const rows = [
      focus({ status: "completed", actual_duration_seconds: 1500 }),
      focus({ status: "stopped", actual_duration_seconds: 600, started_at: "2026-12-03T09:00:00Z", ended_at: "2026-12-03T09:10:00Z" }),
      // breaks excluded
      focus({ session_type: "short_break", actual_duration_seconds: 300 }),
      focus({ session_type: "long_break", actual_duration_seconds: 900 }),
      // cancelled/skipped/active/paused excluded
      focus({ status: "cancelled", actual_duration_seconds: 1000 }),
      focus({ status: "skipped", actual_duration_seconds: 1000 }),
      focus({ status: "active", actual_duration_seconds: 1000, ended_at: null }),
      focus({ status: "paused", actual_duration_seconds: 1000, ended_at: null }),
      // zero duration excluded
      focus({ status: "stopped", actual_duration_seconds: 0, ended_at: "2026-12-04T09:10:00Z" }),
      focus({ status: "completed", actual_duration_seconds: null }),
    ];
    const s = computeReviewStats(base({ focus: rows, range: r }));
    expect(s.focusSessionCount).toBe(2);
    expect(s.totalFocusSeconds).toBe(1500 + 600);
    expect(s.totalFocusMinutes).toBe(35);
    expect(s.averageFocusSeconds).toBe(Math.round(2100 / 2));
    // break time NOT included (only 1500 + 600 counted; 300/900 breaks excluded)
  });

  it("stopped focus counts real run time; break not counted", () => {
    const rows = [focus({ status: "stopped", actual_duration_seconds: 120, ended_at: "2026-12-02T09:02:00Z" })];
    const s = computeReviewStats(base({ focus: rows, range: r }));
    expect(s.totalFocusSeconds).toBe(120);
  });

  it("period bucket = local date of ended_at (fallback started_at); focusPerDay", () => {
    const rToday = rangeFor("today", 0, "2026-12-06");
    const rows = [
      focus({ started_at: "2026-12-06T09:00:00Z", ended_at: "2026-12-06T09:25:00Z", actual_duration_seconds: 1500 }),
      focus({ started_at: "2026-12-06T10:00:00Z", ended_at: "2026-12-06T10:10:00Z", actual_duration_seconds: 600 }),
    ];
    const s = computeReviewStats(base({ focus: rows, range: rToday }));
    expect(s.focusPerDay[0].sessions).toBe(2);
    expect(s.focusPerDay[0].seconds).toBe(2100);
    expect(s.focusPerDay[0].minutes).toBe(35);
  });

  it("session ended outside period not counted", () => {
    const rToday = rangeFor("today", 0, "2026-12-06");
    const rows = [focus({ started_at: "2026-12-05T23:50:00Z", ended_at: "2026-12-05T23:55:00Z" })];
    const s = computeReviewStats(base({ focus: rows, range: rToday }));
    expect(s.focusSessionCount).toBe(0);
  });
});

// ---- journaling ----
describe("Phase 7 - journaling", () => {
  it("counts entries by entry_date in period, all types incl brain_dump; per-day", () => {
    const r = rangeFor("this_week", 0, "2026-12-06");
    const journal = [
      { entry_date: "2026-12-01", entry_type: "free_journal" },
      { entry_date: "2026-12-01", entry_type: "morning_reflection" },
      { entry_date: "2026-12-03", entry_type: "evening_reflection" },
      { entry_date: "2026-12-05", entry_type: "brain_dump" },
      { entry_date: "2026-11-01", entry_type: "free_journal" }, // outside
    ];
    const s = computeReviewStats(base({ journal, range: r }));
    expect(s.journalCount).toBe(4);
    expect(s.journalByType.find((j) => j.category === "brain_dump")?.count).toBe(1);
    expect(s.journalPerDay.find((d) => d.date === "2026-12-01")?.count).toBe(2);
    expect(s.journalPerDay.length).toBe(7);
  });
});

// ---- daily top three ----
describe("Phase 7 - Daily Top Three", () => {
  it("summarizes filled slots + days + completed, no score/penalty", () => {
    const r = rangeFor("this_week", 0, "2026-12-06");
    const plans = [
      { id: "p1", plan_date: "2026-12-01" },
      { id: "p2", plan_date: "2026-12-02" },
    ];
    const planItems = [
      { daily_plan_id: "p1", task_id: "t1" },
      { daily_plan_id: "p1", task_id: "t2" },
      { daily_plan_id: "p1", task_id: "t3" },
      { daily_plan_id: "p2", task_id: "t4" },
    ];
    const tasksById: Record<string, TaskRow> = {
      t1: task({ id: "t1", status: "completed", completed_at: "2026-12-01T12:00:00Z" }),
      t2: task({ id: "t2", status: "pending" }),
      t3: task({ id: "t3", status: "completed", completed_at: "2026-12-01T13:00:00Z" }),
      t4: task({ id: "t4", status: "pending" }),
    };
    const s = computeReviewStats(base({ plans, planItems, tasksById, range: r }));
    expect(s.topThree.daysWithTopThree).toBe(2);
    expect(s.topThree.slotsFilled).toBe(4);
    expect(s.topThree.maxSlots).toBe(6);
    expect(s.topThree.completed).toBe(2); // t1,t3 completed in period
  });

  it("clamps to 3 per day; ignores plans outside period", () => {
    const r = rangeFor("today", 0, "2026-12-06");
    const plans = [{ id: "p1", plan_date: "2026-12-06" }, { id: "pX", plan_date: "2026-12-01" }];
    const planItems = [{ daily_plan_id: "pX", task_id: "t1" }, ...[1, 2, 3, 4].map((n) => ({ daily_plan_id: "p1", task_id: `t${n}` }))];
    const s = computeReviewStats(base({ plans, planItems, range: r }));
    expect(s.topThree.daysWithTopThree).toBe(1);
    expect(s.topThree.slotsFilled).toBe(3); // clamped
  });
});

// ---- period scoping for tasks ----
describe("Phase 7 - task period scoping", () => {
  it("created & completed can be on different sides of period; created before period completed inside counts completed", () => {
    const r = rangeFor("today", 0, "2026-12-06");
    const tasks = [task({ id: "a", status: "completed", created_at: "2026-11-01T00:00:00Z", completed_at: "2026-12-06T10:00:00Z" })];
    const s = computeReviewStats(base({ tasks, range: r }));
    expect(s.tasksCreated).toBe(0);
    expect(s.tasksCompleted).toBe(1);
    expect(s.considered).toBe(1);
    expect(s.completionRate).toBe(1);
  });
});
