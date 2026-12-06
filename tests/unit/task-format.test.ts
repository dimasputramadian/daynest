import { describe, it, expect } from "vitest";
import { subtaskProgress, formatDuration, formatTime, formatDateOnly } from "@/features/tasks/format";

describe("subtaskProgress", () => {
  it("empty => 0/0 ratio 0", () => {
    expect(subtaskProgress([])).toEqual({ done: 0, total: 0, ratio: 0 });
  });
  it("counts completed + ratio", () => {
    expect(subtaskProgress([{ is_completed: true }, { is_completed: false }, { is_completed: true }])).toEqual({ done: 2, total: 3, ratio: 2 / 3 });
  });
  it("all complete => ratio 1", () => {
    expect(subtaskProgress([{ is_completed: true }, { is_completed: true }]).ratio).toBe(1);
  });
});

describe("formatDuration", () => {
  it("minutes / hours", () => {
    expect(formatDuration(null)).toBe("");
    expect(formatDuration(25)).toBe("25 mnt");
    expect(formatDuration(60)).toBe("1 j");
    expect(formatDuration(90)).toBe("1 j 30 mnt");
  });
});

describe("formatTime", () => {
  it("normalizes HH:mm:ss", () => {
    expect(formatTime("09:05:00")).toBe("09:05");
    expect(formatTime("9:05")).toBe("09:05");
    expect(formatTime(null)).toBe("");
  });
});

describe("formatDateOnly", () => {
  it("empty passthrough", () => expect(formatDateOnly(null)).toBe(""));
  it("formats id-ID", () => expect(formatDateOnly("2026-12-05")).toMatch(/2026/));
});
