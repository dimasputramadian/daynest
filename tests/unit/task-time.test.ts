import { describe, it, expect } from "vitest";
import {
  todayInTimeZone, currentTimeInTimeZone, isValidTimeZone, addDays, compareDateOnly,
  isOverdue, isInboxTask, isUpcomingTask, isTodayTask, isDateOnly,
} from "@/features/tasks/time";

describe("timezone helpers", () => {
  it("computes today in a timezone", () => {
    // 2026-12-05T18:30:00Z -> Asia/Jakarta (UTC+7) is 2026-12-06 01:30
    const now = new Date("2026-12-05T18:30:00Z");
    expect(todayInTimeZone("Asia/Jakarta", now)).toBe("2026-12-06");
    expect(todayInTimeZone("UTC", now)).toBe("2026-12-05");
    expect(todayInTimeZone("America/New_York", now)).toBe("2026-12-05");
  });

  it("computes current HH:mm in a timezone", () => {
    const now = new Date("2026-12-05T18:30:00Z");
    expect(currentTimeInTimeZone("Asia/Jakarta", now)).toBe("01:30");
    expect(currentTimeInTimeZone("UTC", now)).toBe("18:30");
  });

  it("validates timezone names", () => {
    expect(isValidTimeZone("Asia/Jakarta")).toBe(true);
    expect(isValidTimeZone("Not/AZone")).toBe(false);
  });

  it("addDays works across month boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("compareDateOnly + isDateOnly", () => {
    expect(compareDateOnly("2026-12-05", "2026-12-06")).toBe(-1);
    expect(compareDateOnly("2026-12-06", "2026-12-05")).toBe(1);
    expect(compareDateOnly("2026-12-05", "2026-12-05")).toBe(0);
    expect(isDateOnly("2026-12-05")).toBe(true);
    expect(isDateOnly("nope")).toBe(false);
    expect(isDateOnly(null)).toBe(false);
  });
});

describe("overdue (derived, not a DB status)", () => {
  const tz = "UTC";
  const now = new Date("2026-12-05T12:00:00Z");

  it("completed tasks are never overdue", () => {
    expect(isOverdue({ status: "completed", due_date: "2020-01-01", due_time: null }, tz, now)).toBe(false);
  });
  it("no due_date => not overdue", () => {
    expect(isOverdue({ status: "pending", due_date: null, due_time: null }, tz, now)).toBe(false);
  });
  it("past due_date => overdue", () => {
    expect(isOverdue({ status: "pending", due_date: "2026-12-04", due_time: null }, tz, now)).toBe(true);
  });
  it("future due_date => not overdue", () => {
    expect(isOverdue({ status: "pending", due_date: "2026-12-06", due_time: null }, tz, now)).toBe(false);
  });
  it("due today without time => not overdue until end of day", () => {
    expect(isOverdue({ status: "pending", due_date: "2026-12-05", due_time: null }, tz, now)).toBe(false);
  });
  it("due today with past time => overdue; future time => not", () => {
    expect(isOverdue({ status: "in_progress", due_date: "2026-12-05", due_time: "11:59" }, tz, now)).toBe(true);
    expect(isOverdue({ status: "in_progress", due_date: "2026-12-05", due_time: "12:01" }, tz, now)).toBe(false);
  });
  it("respects timezone for due today", () => {
    // in Jakarta (UTC+7) it's already 2026-12-05 19:00; a task due 2026-12-05 18:00 local is past
    const jNow = new Date("2026-12-05T12:00:00Z"); // 19:00 Jakarta
    expect(isOverdue({ status: "pending", due_date: "2026-12-05", due_time: "18:00" }, "Asia/Jakarta", jNow)).toBe(true);
  });
});

describe("view classification", () => {
  const today = "2026-12-05";
  it("inbox = not completed + no planned_date", () => {
    expect(isInboxTask({ status: "pending", planned_date: null })).toBe(true);
    expect(isInboxTask({ status: "in_progress", planned_date: null })).toBe(true);
    expect(isInboxTask({ status: "pending", planned_date: "2026-12-05" })).toBe(false);
    expect(isInboxTask({ status: "completed", planned_date: null })).toBe(false);
  });
  it("upcoming = not completed + scheduled today/future", () => {
    expect(isUpcomingTask({ status: "pending", planned_date: "2026-12-06", due_date: null }, today)).toBe(true);
    expect(isUpcomingTask({ status: "pending", planned_date: "2026-12-05", due_date: null }, today)).toBe(true);
    expect(isUpcomingTask({ status: "pending", planned_date: "2026-12-04", due_date: null }, today)).toBe(false);
    expect(isUpcomingTask({ status: "pending", planned_date: null, due_date: "2026-12-10" }, today)).toBe(true);
    expect(isUpcomingTask({ status: "pending", planned_date: null, due_date: null }, today)).toBe(false);
    expect(isUpcomingTask({ status: "completed", planned_date: "2026-12-10", due_date: null }, today)).toBe(false);
  });
  it("today = not completed + planned or due today", () => {
    expect(isTodayTask({ status: "pending", planned_date: "2026-12-05", due_date: null }, today)).toBe(true);
    expect(isTodayTask({ status: "pending", planned_date: null, due_date: "2026-12-05" }, today)).toBe(true);
    expect(isTodayTask({ status: "pending", planned_date: "2026-12-06", due_date: null }, today)).toBe(false);
    expect(isTodayTask({ status: "completed", planned_date: "2026-12-05", due_date: null }, today)).toBe(false);
  });
});
