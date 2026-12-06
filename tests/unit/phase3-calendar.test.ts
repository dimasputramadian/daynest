import { describe, it, expect } from "vitest";
import {
  buildMonthGrid, daysInMonth, weekdayMondayFirst, startOfWeekMonday, addDaysDateOnly,
  prevMonthKey, nextMonthKey, parseMonthKey, monthKeyOf, indicatorsForDate, tasksOnDate, WEEKDAY_LABELS_ID,
  type CalendarTaskLike,
} from "@/features/calendar/calendar";
import { todayInTimeZone, addDays, compareDateOnly } from "@/features/tasks/time";

describe("Phase 3 — calendar month grid", () => {
  it("Monday-first week", () => {
    expect(WEEKDAY_LABELS_ID[0]).toBe("Sen");
    expect(weekdayMondayFirst("2026-12-05")).toBe(5); // Saturday => index 5 (Mon=0)
    expect(weekdayMondayFirst("2026-12-07")).toBe(0); // Monday
    expect(weekdayMondayFirst("2026-12-06")).toBe(6); // Sunday last
  });

  it("daysInMonth incl. leap year", () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it("grid is full weeks, marks inMonth + today", () => {
    const cells = buildMonthGrid(2026, 12, "2026-12-05");
    expect(cells.length % 7).toBe(0);
    expect(cells[0].weekday).toBe(0);
    const inMonth = cells.filter((c) => c.inMonth);
    expect(inMonth.length).toBe(31); // December 2026 has 31 days
    expect(inMonth.find((c) => c.date === "2026-12-05")?.isToday).toBe(true);
    expect(cells.some((c) => !c.inMonth)).toBe(true); // adjacent-month padding
  });

  it("startOfWeekMonday", () => {
    expect(startOfWeekMonday("2026-12-05")).toBe("2026-11-30"); // Sat -> prior Monday
    expect(startOfWeekMonday("2026-12-07")).toBe("2026-12-07");
  });
});

describe("Phase 3 — calendar navigation", () => {
  it("prev/next month incl. year boundaries", () => {
    expect(prevMonthKey(2026, 1)).toEqual({ year: 2025, month: 12 });
    expect(nextMonthKey(2026, 12)).toEqual({ year: 2027, month: 1 });
    expect(nextMonthKey(2026, 11)).toEqual({ year: 2026, month: 12 });
  });

  it("parseMonthKey + monthKeyOf", () => {
    expect(parseMonthKey("2026-12")).toEqual({ year: 2026, month: 12 });
    expect(parseMonthKey("2026-13")).toBeNull();
    expect(parseMonthKey("nope")).toBeNull();
    expect(monthKeyOf("2026-12-05")).toBe("2026-12");
  });

  it("addDaysDateOnly", () => {
    expect(addDaysDateOnly("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysDateOnly("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("Phase 3 — planned vs deadline indicators", () => {
  const tasks: CalendarTaskLike[] = [
    { id: "1", planned_date: "2026-12-05", due_date: null, status: "pending" },
    { id: "2", planned_date: null, due_date: "2026-12-05", status: "pending" },
    { id: "3", planned_date: "2026-12-05", due_date: "2026-12-05", status: "pending" },
  ];

  it("hasPlanned vs hasDeadline distinct", () => {
    const ind = indicatorsForDate(tasks, "2026-12-05");
    expect(ind.hasPlanned).toBe(true);
    expect(ind.hasDeadline).toBe(true);
    expect(indicatorsForDate([tasks[1]], "2026-12-05").hasPlanned).toBe(false); // deadline-only
    expect(indicatorsForDate([tasks[0]], "2026-12-05").hasDeadline).toBe(false); // planned-only
  });

  it("tasksOnDate matches planned OR due", () => {
    expect(tasksOnDate(tasks, "2026-12-05").map((t) => t.id).sort()).toEqual(["1", "2", "3"]);
    expect(tasksOnDate(tasks, "2026-12-06")).toHaveLength(0);
  });
});

describe("Phase 3 — timezone & date boundaries", () => {
  it("todayInTimeZone respects local date, not UTC", () => {
    // 2026-12-05T23:30Z is already 2026-12-06 in Asia/Jakarta (+7)
    const instant = new Date("2026-12-05T23:30:00Z");
    expect(todayInTimeZone("UTC", instant)).toBe("2026-12-05");
    expect(todayInTimeZone("Asia/Jakarta", instant)).toBe("2026-12-06");
    // 2026-12-05T17:00Z is 2026-12-06 00:00 Jakarta
    expect(todayInTimeZone("Asia/Jakarta", new Date("2026-12-05T17:00:00Z"))).toBe("2026-12-06");
  });

  it("America/New_York can be a day behind UTC", () => {
    const instant = new Date("2026-12-06T02:00:00Z"); // Dec 5 21:00 EST
    expect(todayInTimeZone("America/New_York", instant)).toBe("2026-12-05");
    expect(todayInTimeZone("UTC", instant)).toBe("2026-12-06");
  });

  it("local-date strings compare correctly + addDays", () => {
    expect(compareDateOnly("2026-12-05", "2026-12-06")).toBe(-1);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
