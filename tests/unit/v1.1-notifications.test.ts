import { describe, expect, it } from "vitest";

import {
  DATE_ONLY_DUE_TIME,
  DEFAULT_REMINDER_TIME,
  TASK_REMINDER_LEAD_MS,
  dailyPlanningDedupeKey,
  isDailyPlanningDue,
  isTaskReminderDue,
  isValidReminderTime,
  localDateInTimeZone,
  localTimeInTimeZone,
  normalizeReminderTime,
  safeTimeZone,
  taskDeadlineAtUtcMs,
  taskDeadlineDedupeKey,
  taskReminderWindows,
  zonedTimeToUtc,
} from "@/lib/notifications/schedule";
import { pushSubscriptionSchema, subscribeRequestSchema } from "@/lib/notifications/subscription-schema";
import { preferencesSchema } from "@/features/settings/schema";
import { urlBase64ToUint8Array } from "@/features/notifications/push-client";

describe("Daynest v1.1 push scheduling", () => {
  it("converts local wall-clock to UTC per IANA timezone", () => {
    // Asia/Jakarta is UTC+7 (no DST)
    expect(zonedTimeToUtc("2026-12-07", "08:00", "Asia/Jakarta")).toBe(Date.UTC(2026, 11, 7, 1, 0));
    // Asia/Makassar UTC+8
    expect(zonedTimeToUtc("2026-12-07", "08:00", "Asia/Makassar")).toBe(Date.UTC(2026, 11, 7, 0, 0));
    // UTC passthrough
    expect(zonedTimeToUtc("2026-12-07", "08:00", "UTC")).toBe(Date.UTC(2026, 11, 7, 8, 0));
  });

  it("DST-safe conversion (America/New_York spring forward 2026-03-08)", () => {
    // 09:00 local after spring-forward = UTC-4 => 13:00Z
    expect(zonedTimeToUtc("2026-03-08", "09:00", "America/New_York")).toBe(Date.UTC(2026, 2, 8, 13, 0));
    // 2026-03-07 still UTC-5
    expect(zonedTimeToUtc("2026-03-07", "09:00", "America/New_York")).toBe(Date.UTC(2026, 2, 7, 14, 0));
  });

  it("rejects invalid calendar dates + times; never throws", () => {
    expect(zonedTimeToUtc("2026-02-30", "08:00", "Asia/Jakarta")).toBeNull();
    expect(zonedTimeToUtc("2026-12-07", "25:00", "Asia/Jakarta")).toBeNull();
    expect(zonedTimeToUtc("2026-12-07", "8:00", "Asia/Jakarta")).toBeNull();
    expect(zonedTimeToUtc("nope", "08:00", "Asia/Jakarta")).toBeNull();
    expect(safeTimeZone("Not/AZone")).toBe("Asia/Jakarta");
    expect(safeTimeZone("Asia/Makassar")).toBe("Asia/Makassar");
  });

  it("localDateInTimeZone + localTimeInTimeZone reflect per-user timezone, not server UTC", () => {
    // 2026-12-07T20:30Z = 2026-12-08 03:30 in Jakarta (+7); 15:30 in London (UTC+0 in winter)
    const at = new Date(Date.UTC(2026, 11, 7, 20, 30));
    expect(localDateInTimeZone("Asia/Jakarta", at)).toBe("2026-12-08");
    expect(localTimeInTimeZone("Asia/Jakarta", at)).toBe("03:30");
    expect(localDateInTimeZone("Europe/London", at)).toBe("2026-12-07");
    expect(localTimeInTimeZone("Europe/London", at)).toBe("20:30");
  });

  it("normalizeReminderTime accepts HH:mm + Postgres HH:mm:ss; strict validation for user input", () => {
    expect(normalizeReminderTime("08:00")).toBe("08:00");
    expect(normalizeReminderTime("8:00")).toBe(DEFAULT_REMINDER_TIME); // must be zero-padded
    expect(normalizeReminderTime("08:00:00")).toBe("08:00");
    expect(normalizeReminderTime("08:00:30")).toBe("08:00");
    expect(normalizeReminderTime("25:00", "09:00")).toBe("09:00");
    expect(normalizeReminderTime(null, "09:00")).toBe("09:00");
    expect(isValidReminderTime("08:00")).toBe(true);
    expect(isValidReminderTime("8:00")).toBe(false);
    expect(isValidReminderTime("08:00:00")).toBe(false); // user input is HH:mm
    expect(isValidReminderTime("24:00")).toBe(false);
  });

  it("task deadlines: due_date + local due_time; date-only uses end-of-day local", () => {
    const tz = "Asia/Jakarta";
    expect(
      taskDeadlineAtUtcMs({ id: "t1", status: "pending", due_date: "2026-12-07", due_time: "09:30" }, tz),
    ).toBe(Date.UTC(2026, 11, 7, 2, 30));
    // Postgres time `09:30:00`
    expect(
      taskDeadlineAtUtcMs({ id: "t1", status: "pending", due_date: "2026-12-07", due_time: "09:30:00" }, tz),
    ).toBe(Date.UTC(2026, 11, 7, 2, 30));

    const dateOnly = taskDeadlineAtUtcMs({ id: "t1", status: "pending", due_date: "2026-12-07", due_time: null }, tz);
    expect(DATE_ONLY_DUE_TIME).toBe("23:59");
    expect(dateOnly).toBe(zonedTimeToUtc("2026-12-07", DATE_ONLY_DUE_TIME, tz));
    expect(dateOnly).toBe(Date.UTC(2026, 11, 7, 16, 59)); // 23:59 +7 => 16:59Z

    expect(taskDeadlineAtUtcMs({ id: "t1", status: "pending", due_date: null, due_time: null }, tz)).toBeNull();
    expect(taskDeadlineAtUtcMs({ id: "t1", status: "pending", due_date: "nope", due_time: null }, tz)).toBeNull();
  });

  it("reminder windows: 3h, 2h, then 1h before the deadline, never at/after the deadline", () => {
    const tz = "Asia/Jakarta";
    const task = { id: "abc", status: "pending", due_date: "2026-12-07", due_time: "10:00" };
    const dueAtMs = Date.UTC(2026, 11, 7, 3, 0); // 10:00 local (UTC+7)
    const windows = taskReminderWindows(task, tz);

    expect(windows.map((w) => w.interval)).toEqual(["3h", "2h", "1h"]);
    expect(windows[0]!.sendAtMs).toBe(dueAtMs - TASK_REMINDER_LEAD_MS["3h"]);
    expect(windows[0]!.expiresAtMs).toBe(dueAtMs - TASK_REMINDER_LEAD_MS["2h"]);
    expect(windows[1]!.sendAtMs).toBe(windows[0]!.expiresAtMs);
    expect(windows[1]!.expiresAtMs).toBe(windows[2]!.sendAtMs);
    expect(windows[2]!.sendAtMs).toBe(dueAtMs - TASK_REMINDER_LEAD_MS["1h"]);
    expect(windows[2]!.expiresAtMs).toBe(dueAtMs);

    const before3h = windows[0]!.sendAtMs - 60_000;
    const in3h = windows[0]!.sendAtMs + 60_000;
    const at1h = windows[2]!.sendAtMs;
    const atDeadline = dueAtMs;

    expect(isTaskReminderDue(windows[0]!, before3h)).toBe(false); // not yet
    expect(isTaskReminderDue(windows[0]!, in3h)).toBe(true);
    expect(isTaskReminderDue(windows[0]!, windows[1]!.sendAtMs)).toBe(false); // 3h window closed
    expect(isTaskReminderDue(windows[2]!, at1h)).toBe(true);
    expect(isTaskReminderDue(windows[2]!, atDeadline)).toBe(false); // never at/after deadline
    expect(isTaskReminderDue(windows[2]!, atDeadline + 60_000)).toBe(false);

    // Task created 30 min before the deadline skips the 3h reminder but still
    // receives the 1h reminder on the next cron check.
    const createdLate = dueAtMs - 30 * 60_000;
    expect(isTaskReminderDue(windows[0]!, createdLate + 60_000, createdLate)).toBe(false);
    expect(isTaskReminderDue(windows[2]!, createdLate + 60_000, createdLate)).toBe(true);

    // A task created after the 3h mark must not receive a late "3 hours left" push.
    const createdTwoHoursBefore = dueAtMs - 2 * 60 * 60_000;
    expect(isTaskReminderDue(windows[0]!, createdTwoHoursBefore + 60_000, createdTwoHoursBefore)).toBe(false);
    // A task that existed before the 3h mark still catches up on the next check.
    const createdSixHoursBefore = dueAtMs - 6 * 60 * 60_000;
    expect(isTaskReminderDue(windows[0]!, in3h, createdSixHoursBefore)).toBe(true);

    expect(taskReminderWindows({ ...task, due_date: null }, tz)).toEqual([]);
  });

  it("dedupe keys are stable per task + deadline occurrence + reminder interval", () => {
    const tz = "Asia/Jakarta";
    const task = { id: "abc", status: "pending", due_date: "2026-12-07", due_time: "09:00" };
    const key5 = taskDeadlineDedupeKey(task, tz, "3h");
    const key1 = taskDeadlineDedupeKey(task, tz, "1h");

    expect(key5).toContain("abc");
    expect(key5).not.toBe(key1);
    expect(key5.endsWith(":3h")).toBe(true);
    expect(key1.endsWith(":1h")).toBe(true);
    expect(taskDeadlineDedupeKey({ ...task, status: "in_progress" }, tz, "3h")).toBe(key5); // status change is not a new occurrence
    expect(taskDeadlineDedupeKey({ ...task, due_time: "10:00" }, tz, "3h")).not.toBe(key5); // reschedule => new occurrence
  });

  it("daily planning due when local time equals chosen HH:mm in user timezone", () => {
    const tz = "Asia/Jakarta";
    const at08Jakarta = new Date(zonedTimeToUtc(localDateInTimeZone(tz, new Date()), "08:00", tz) ?? 0);
    expect(isDailyPlanningDue(tz, "08:00", at08Jakarta)).toBe(true);
    expect(isDailyPlanningDue(tz, "08:30", at08Jakarta)).toBe(false);
    expect(isDailyPlanningDue(tz, "8:00", at08Jakarta)).toBe(true); // normalized
    // Same instant is a different local time in another timezone
    expect(isDailyPlanningDue("UTC", "08:00", at08Jakarta)).toBe(false);
  });

  it("daily planning dedupe key is per local date + timezone", () => {
    const tz = "Asia/Jakarta";
    const at = new Date(Date.UTC(2026, 11, 7, 1, 0)); // 08:00 local Dec 7
    expect(dailyPlanningDedupeKey(tz, at)).toBe("daily_planning:2026-12-07");
    expect(dailyPlanningDedupeKey(tz, at)).toBe(dailyPlanningDedupeKey(tz, new Date(at.getTime() + 60_000))); // within same day
    expect(dailyPlanningDedupeKey(tz, new Date(at.getTime() + 24 * 3600_000))).toBe("daily_planning:2026-12-08");
  });
});

describe("Daynest v1.1 push subscription schema", () => {
  const valid = {
    endpoint: "https://push.example.com/send/abc123",
    expirationTime: null,
    keys: { p256dh: "BCp4a_b-c", auth: "dGVzdA" },
  };

  it("accepts a real PushSubscription.toJSON() shape; rejects junk + extra fields", () => {
    expect(pushSubscriptionSchema.safeParse(valid).success).toBe(true);
    expect(subscribeRequestSchema.safeParse({ subscription: valid }).success).toBe(true);
    expect(pushSubscriptionSchema.safeParse({ ...valid, endpoint: "http://insecure" }).success).toBe(false);
    expect(pushSubscriptionSchema.safeParse({ ...valid, endpoint: "notaurl" }).success).toBe(false);
    expect(pushSubscriptionSchema.safeParse({ ...valid, keys: { p256dh: "x", auth: "" } }).success).toBe(false);
    expect(pushSubscriptionSchema.safeParse({ ...valid, user_id: "other" }).success).toBe(false); // cannot choose owner
    expect(pushSubscriptionSchema.safeParse({ ...valid, keys: { p256dh: "x", auth: "y", extra: 1 } }).success).toBe(false);
    expect(pushSubscriptionSchema.safeParse({ ...valid, endpoint: `https://x.example.com/${"a".repeat(3000)}` }).success).toBe(false);
  });
});

describe("Daynest v1.1 browser helpers", () => {
  it("urlBase64ToUint8Array decodes base64url (+padding restored)", () => {
    // "hello" base64 = aGVsbG8= ; base64url strips padding
    const bytes = urlBase64ToUint8Array("aGVsbG8");
    expect(Array.from(bytes)).toEqual([104, 101, 108, 108, 111]);
    const roundtrip = urlBase64ToUint8Array(btoa("world").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
    expect(Array.from(roundtrip)).toEqual([119, 111, 114, 108, 100]);
  });
});

describe("Daynest v1.1 preferences schema (notifications)", () => {
  const base = {
    theme: "system" as const,
    timezone: "Asia/Jakarta",
    defaultFocusMinutes: 25,
    defaultShortBreakMinutes: 5,
    defaultLongBreakMinutes: 15,
    timerSoundEnabled: true,
    timerSoundVolume: 0.7,
    reducedMotion: "system" as const,
  };

  it("new fields default off + 08:00; validates HH:mm", () => {
    const parsed = preferencesSchema.safeParse(base);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.pushDeadlineReminders).toBe(false);
      expect(parsed.data.pushDailyPlanning).toBe(false);
      expect(parsed.data.dailyPlanningReminderTime).toBe("08:00");
    }
    expect(
      preferencesSchema.safeParse({ ...base, pushDeadlineReminders: true, pushDailyPlanning: true, dailyPlanningReminderTime: "21:30" }).success,
    ).toBe(true);
    expect(preferencesSchema.safeParse({ ...base, dailyPlanningReminderTime: "8:00" }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, dailyPlanningReminderTime: "24:00" }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, dailyPlanningReminderTime: "08:60" }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, pushDailyPlanning: "yes" }).success).toBe(false);
  });
});
