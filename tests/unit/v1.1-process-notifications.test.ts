import { beforeEach, describe, expect, it, vi } from "vitest";

const sendNotificationMock = vi.hoisted(() =>
  vi.fn(async (...args: unknown[]) => {
    void args;
    return undefined;
  }),
);

vi.mock("server-only", () => ({}));
vi.mock("web-push", () => ({
  default: { sendNotification: sendNotificationMock },
}));

import { processNotifications } from "@/lib/notifications/process-notifications";
import { localDateInTimeZone, zonedTimeToUtc } from "@/lib/notifications/schedule";

interface FakeSub {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}
interface FakePref {
  user_id: string;
  timezone: string | null;
  push_deadline_reminders: boolean;
  push_daily_planning: boolean;
  daily_planning_reminder_time: string | null;
}
interface FakeTask {
  id: string;
  user_id: string;
  title: string;
  status: string;
  due_date: string | null;
  due_time: string | null;
  created_at?: string | null;
}

function createFakeAdmin(opts: { subscriptions: FakeSub[]; prefs: FakePref[]; tasks: FakeTask[]; claimed?: Set<string> }) {
  const claimed = opts.claimed ?? new Set<string>();
  const claimRows: Record<string, unknown>[] = [];
  const statusUpdates: Record<string, unknown>[] = [];
  const deletedSubscriptions: Record<string, unknown>[] = [];

  const admin = {
    from(table: string) {
      if (table === "push_subscriptions") {
        return {
          select: () => Promise.resolve({ data: opts.subscriptions, error: null }),
          delete: () => ({
            eq: () => ({
              eq: () => Promise.resolve({}),
            }),
          }),
        };
      }
      if (table === "user_preferences") {
        return {
          select: () => ({
            in: () => Promise.resolve({ data: opts.prefs, error: null }),
          }),
        };
      }
      if (table === "tasks") {
        return {
          select: () => ({
            in: () => ({
              in: () => ({
                not: () => Promise.resolve({ data: opts.tasks, error: null }),
              }),
            }),
          }),
        };
      }
      if (table === "notification_deliveries") {
        return {
          insert: (row: Record<string, unknown>) => ({
            select: () => ({
              maybeSingle: () => {
                const key = `${row.user_id}|${row.kind}|${row.dedupe_key}|${row.subscription_id}`;
                if (claimed.has(key)) return Promise.resolve({ data: null, error: { code: "23505" } });
                claimed.add(key);
                claimRows.push(row);
                return Promise.resolve({ data: { id: `claim-${claimRows.length}` }, error: null });
              },
            }),
          }),
          select: () => {
            const filters: Record<string, unknown> = {};
            const query = {
              eq(column: string, value: unknown) {
                filters[column] = value;
                return query;
              },
              maybeSingle: () => {
                const key = `${filters.user_id}|${filters.kind}|${filters.dedupe_key}|${filters.subscription_id}`;
                if (claimed.has(key)) {
                  return Promise.resolve({
                    data: { id: "existing", status: "sent", attempts: 1, max_attempts: 3, retryable: false, next_retry_at: null },
                    error: null,
                  });
                }
                return Promise.resolve({ data: null, error: null });
              },
            };
            return query;
          },
          update: (values: Record<string, unknown>) => ({
            eq: () => ({
              eq: () => {
                statusUpdates.push(values);
                return Promise.resolve({});
              },
            }),
          }),
        };
      }
      throw new Error(`unexpected table ${table}`);
    },
  };

  return { admin, claimed, claimRows, statusUpdates, deletedSubscriptions };
}

function sub(id: string, userId: string, endpoint: string): FakeSub {
  return { id, user_id: userId, endpoint, p256dh: "p", auth: "a" };
}

function pref(userId: string, overrides: Partial<FakePref> = {}): FakePref {
  return {
    user_id: userId,
    timezone: "Asia/Jakarta",
    push_deadline_reminders: false,
    push_daily_planning: false,
    daily_planning_reminder_time: "08:00",
    ...overrides,
  };
}

function payloadOf(callIndex: number): Record<string, unknown> {
  const raw = sendNotificationMock.mock.calls[callIndex]?.[1];
  return JSON.parse(typeof raw === "string" ? raw : "{}") as Record<string, unknown>;
}

function endpointOf(call: unknown[]): string {
  const subscription = call[0] as { endpoint?: string } | undefined;
  return typeof subscription?.endpoint === "string" ? subscription.endpoint : "";
}

beforeEach(() => {
  sendNotificationMock.mockClear();
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "test-public";
  process.env.VAPID_PRIVATE_KEY = "test-private";
  process.env.VAPID_SUBJECT = "mailto:test@example.com";
});

describe("Daynest v1.1 processNotifications", () => {
  it("no VAPID => no-op (never throws); no subscriptions => no-op", async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    const { admin } = createFakeAdmin({ subscriptions: [sub("s1", "u1", "https://push.acme.com/a")], prefs: [], tasks: [] });
    const result = await processNotifications(admin as never, new Date());
    expect(result.sent).toBe(0);
    expect(result.skippedReason).toBe("vapid_not_configured");
    expect(sendNotificationMock).not.toHaveBeenCalled();

    process.env.VAPID_PRIVATE_KEY = "test-private";
    const empty = createFakeAdmin({ subscriptions: [], prefs: [], tasks: [] });
    const result2 = await processNotifications(empty.admin as never, new Date());
    expect(result2.sent).toBe(0);
    expect(sendNotificationMock).not.toHaveBeenCalled();
  });

  it("task deadline: sends 3h, 2h, then 1h before deadline, never at/after; opted-in + incomplete only; duplicate run sends nothing", async () => {
    const tz = "Asia/Jakarta";
    const localDate = "2026-12-07";
    const createdEarly = new Date(zonedTimeToUtc(localDate, "00:00", tz) ?? 0).toISOString();
    const at3h = new Date(zonedTimeToUtc(localDate, "07:01", tz) ?? 0);
    const at2h = new Date(zonedTimeToUtc(localDate, "08:01", tz) ?? 0);
    const at1h = new Date(zonedTimeToUtc(localDate, "09:01", tz) ?? 0);
    const atDeadline = new Date(zonedTimeToUtc(localDate, "10:00", tz) ?? 0);
    const afterDeadline = new Date(zonedTimeToUtc(localDate, "10:30", tz) ?? 0);

    const { admin, claimed, claimRows } = createFakeAdmin({
      subscriptions: [sub("s1", "u1", "https://push.acme.com/u1"), sub("s2", "u2", "https://push.acme.com/u2"), sub("s3", "u3", "https://push.acme.com/u3")],
      prefs: [
        pref("u1", { push_deadline_reminders: true, timezone: tz }),
        pref("u2", { push_deadline_reminders: true, timezone: tz }),
        pref("u3", { push_deadline_reminders: false, timezone: tz }), // opted out
      ],
      tasks: [
        { id: "t1", user_id: "u1", title: "Kirim proposal", status: "pending", due_date: localDate, due_time: "10:00", created_at: createdEarly },
        { id: "t2", user_id: "u1", title: "Done", status: "completed", due_date: localDate, due_time: "10:00", created_at: createdEarly },
        { id: "t3", user_id: "u1", title: "No date", status: "pending", due_date: null, due_time: null, created_at: createdEarly },
        { id: "t4", user_id: "u2", title: "U2 task", status: "pending", due_date: localDate, due_time: "10:00", created_at: createdEarly },
        { id: "t5", user_id: "u3", title: "U3 task", status: "pending", due_date: localDate, due_time: "10:00", created_at: createdEarly },
      ],
    });

    // 07:01 local is inside the 3h window.
    const first = await processNotifications(admin as never, at3h);
    expect(first.sent).toBe(2); // u1 + u2; u3 opted out; completed/no-date skipped
    expect(first.failed).toBe(0);
    expect(claimRows).toHaveLength(2);
    expect(claimRows.every((row) => String(row.dedupe_key).endsWith(":3h"))).toBe(true);

    const endpointsCalled = sendNotificationMock.mock.calls.map((call) => endpointOf(call));
    expect(endpointsCalled).toContain("https://push.acme.com/u1");
    expect(endpointsCalled).toContain("https://push.acme.com/u2");
    expect(endpointsCalled).not.toContain("https://push.acme.com/u3");

    // payload shape + safe URL + kind + tag + per-task title; no private extra fields
    const callsForU1 = sendNotificationMock.mock.calls.filter((call) => endpointOf(call) === "https://push.acme.com/u1");
    expect(callsForU1).toHaveLength(1);
    const p = payloadOf(sendNotificationMock.mock.calls.indexOf(callsForU1[0]!));
    expect(p.kind).toBe("task_deadline");
    expect(p.title).toBe("Kirim proposal");
    expect(p.url).toBe("/tasks/t1");
    expect(String(p.tag)).toContain("t1");
    expect(String(p.tag)).toContain("3h");
    expect(String(p.body)).toContain("3 jam");
    expect(p).not.toHaveProperty("p256dh");
    expect(p).not.toHaveProperty("auth");

    // Repeated cron run in the same window: claims already exist => no duplicates
    const afterFirstCount = sendNotificationMock.mock.calls.length;
    const duplicate3h = await processNotifications(admin as never, at3h);
    expect(duplicate3h.sent).toBe(0);
    expect(duplicate3h.claimed).toBe(0);
    expect(sendNotificationMock.mock.calls.length).toBe(afterFirstCount);

    const middle = await processNotifications(admin as never, at2h);
    expect(middle.sent).toBe(2);
    expect(claimRows.filter((row) => String(row.dedupe_key).endsWith(":2h"))).toHaveLength(2);
    expect(String(payloadOf(2).body)).toContain("2 jam");

    // 09:01 local = inside the 1h window; the 3h occurrence is expired.
    const second = await processNotifications(admin as never, at1h);
    expect(second.sent).toBe(2);
    const threeHourCalls = sendNotificationMock.mock.calls.filter((call) => String(call[1]).includes("3 jam"));
    const oneHourCalls = sendNotificationMock.mock.calls.filter((call) => String(call[1]).includes("1 jam"));
    expect(threeHourCalls).toHaveLength(2); // only the earlier 3h run, not re-sent
    expect(oneHourCalls).toHaveLength(2);
    expect(claimRows).toHaveLength(6);
    expect(claimRows.some((row) => String(row.dedupe_key).endsWith(":1h"))).toBe(true);

    // At and after the deadline: no Web Push at all (in-app center handles overdue).
    const sentBeforeDeadline = sendNotificationMock.mock.calls.length;
    const atDeadlineRun = await processNotifications(admin as never, atDeadline);
    const afterDeadlineRun = await processNotifications(admin as never, afterDeadline);
    expect(atDeadlineRun.sent).toBe(0);
    expect(afterDeadlineRun.sent).toBe(0);
    expect(sendNotificationMock.mock.calls.length).toBe(sentBeforeDeadline);

    // VAPID details passed server-side per send; never to payload
    const options = sendNotificationMock.mock.calls[0]?.[2] as { vapidDetails?: { privateKey?: string } } | undefined;
    expect(options?.vapidDetails?.privateKey).toBe("test-private");
    expect(JSON.stringify(p)).not.toContain("test-private");
    expect(claimed.size).toBeGreaterThan(0);
  });

  it("task created less than 1 hour before the deadline receives only the 1h reminder", async () => {
    const tz = "Asia/Jakarta";
    const localDate = "2026-12-07";
    const createdAt = new Date(zonedTimeToUtc(localDate, "09:30", tz) ?? 0).toISOString();
    const at0935 = new Date(zonedTimeToUtc(localDate, "09:35", tz) ?? 0);

    const { admin, claimRows } = createFakeAdmin({
      subscriptions: [sub("s1", "u1", "https://push.acme.com/u1")],
      prefs: [pref("u1", { push_deadline_reminders: true, timezone: tz })],
      tasks: [
        { id: "t1", user_id: "u1", title: "Baru dibuat", status: "pending", due_date: localDate, due_time: "10:00", created_at: createdAt },
      ],
    });

    const result = await processNotifications(admin as never, at0935);
    expect(result.sent).toBe(1);
    expect(claimRows).toHaveLength(1);
    expect(String(claimRows[0]!.dedupe_key).endsWith(":1h")).toBe(true);
    const payload = payloadOf(0);
    expect(String(payload.body)).toContain("1 jam");
    expect(String(payload.tag)).toContain("1h");
  });

  it("rescheduling follows the latest deadline occurrence and dedupes per interval", async () => {
    const tz = "Asia/Jakarta";
    const localDate = "2026-12-07";
    const createdEarly = new Date(zonedTimeToUtc(localDate, "00:00", tz) ?? 0).toISOString();
    const at0701 = new Date(zonedTimeToUtc(localDate, "07:01", tz) ?? 0);
    const at0901 = new Date(zonedTimeToUtc(localDate, "09:01", tz) ?? 0);

    const tasks: FakeTask[] = [
      { id: "t1", user_id: "u1", title: "Geser deadline", status: "pending", due_date: localDate, due_time: "10:00", created_at: createdEarly },
    ];
    const { admin, claimRows } = createFakeAdmin({
      subscriptions: [sub("s1", "u1", "https://push.acme.com/u1")],
      prefs: [pref("u1", { push_deadline_reminders: true, timezone: tz })],
      tasks,
    });

    const first = await processNotifications(admin as never, at0701);
    expect(first.sent).toBe(1);
    const originalKey = String(claimRows[0]!.dedupe_key);

    // Move the deadline to 12:00 local; the 3h occurrence for 12:00 opens at 09:00.
    tasks[0]!.due_time = "12:00";
    sendNotificationMock.mockClear();
    const second = await processNotifications(admin as never, at0901);
    expect(second.sent).toBe(1);
    expect(claimRows).toHaveLength(2);
    expect(String(claimRows[1]!.dedupe_key)).not.toBe(originalKey);

    const duplicate = await processNotifications(admin as never, at0901);
    expect(duplicate.sent).toBe(0);
  });

  it("daily planning: fires at chosen local time per user timezone; once per local day per device", async () => {
    const tz = "Asia/Jakarta";
    const todayLocal = localDateInTimeZone(tz, new Date());
    // We can't know localDateInTimeZone(tz, at08)=todayLocal; pick at08 = today's 08:00 local
    const at08 = new Date(zonedTimeToUtc(todayLocal, "08:00", tz) ?? 0);

    const { admin } = createFakeAdmin({
      subscriptions: [sub("s1", "u1", "https://push.acme.com/u1a"), sub("s2", "u1", "https://push.acme.com/u1b"), sub("s3", "u2", "https://push.acme.com/u2")],
      prefs: [
        pref("u1", { push_daily_planning: true, daily_planning_reminder_time: "08:00", timezone: tz }),
        pref("u2", { push_daily_planning: true, daily_planning_reminder_time: "08:30", timezone: tz }), // different time
      ],
      tasks: [],
    });

    const first = await processNotifications(admin as never, at08);
    expect(first.sent).toBe(2); // both devices of u1; not u2 (08:30)
    expect(first.dailyPlanningSent).toBe(2);

    // find one daily payload
    const dailyCall = sendNotificationMock.mock.calls.find((call) => {
      const parsed = JSON.parse(String(call[1])) as { kind?: string };
      return parsed.kind === "daily_planning";
    });
    expect(dailyCall).toBeDefined();
    const dailyPayload = JSON.parse(String(dailyCall![1])) as Record<string, unknown>;
    expect(dailyPayload.url).toBe("/today");
    expect(dailyPayload.title).toBe("Daily planning");
    expect(String(dailyPayload.tag)).toContain("daily-planning");

    // duplicate run in same minute/day
    const sentBefore = sendNotificationMock.mock.calls.length;
    const second = await processNotifications(admin as never, new Date(at08.getTime() + 15_000));
    expect(second.sent).toBe(0);
    expect(sendNotificationMock.mock.calls.length).toBe(sentBefore);

    // u2 fires at its chosen 08:30
    sendNotificationMock.mockClear();
    const at0830 = new Date(zonedTimeToUtc(todayLocal, "08:30", tz) ?? 0);
    const third = await processNotifications(admin as never, at0830);
    // u1 wouldn't re-fire (claimed); u2 fires once
    expect(third.sent).toBe(1);
    expect(endpointOf(sendNotificationMock.mock.calls[0] ?? [])).toBe("https://push.acme.com/u2");
  });

  it("different timezones see different scheduled instants for the same wall-clock reminder", async () => {
    const reminder = "08:00";
    // 08:00 in Jakarta = 01:00Z ; 08:00 in London (winter, UTC+0) = 08:00Z
    const at01Z = new Date(Date.UTC(2026, 11, 7, 1, 0));
    const { admin } = createFakeAdmin({
      subscriptions: [sub("s1", "u1", "https://push.acme.com/jakarta"), sub("s2", "u2", "https://push.acme.com/london")],
      prefs: [
        pref("u1", { push_daily_planning: true, daily_planning_reminder_time: reminder, timezone: "Asia/Jakarta" }),
        pref("u2", { push_daily_planning: true, daily_planning_reminder_time: reminder, timezone: "Europe/London" }),
      ],
      tasks: [],
    });

    const result = await processNotifications(admin as never, at01Z);
    expect(result.sent).toBe(1);
    expect(endpointOf(sendNotificationMock.mock.calls[0] ?? [])).toBe("https://push.acme.com/jakarta");
  });

  it("send failure: recorded failed, claim retained (no duplicate); 410 removes subscription", async () => {
    const localDate = "2026-12-07";
    // 09:30 local is inside the 1h window for a 10:00 deadline.
    const at0930Jakarta = new Date(zonedTimeToUtc(localDate, "09:30", "Asia/Jakarta") ?? 0);
    const base = {
      prefs: [pref("u1", { push_deadline_reminders: true })],
      tasks: [{ id: "t1", user_id: "u1", title: "X", status: "pending", due_date: localDate, due_time: "10:00" }],
      subscriptions: [sub("s1", "u1", "https://push.acme.com/gone")],
    };

    // transient failure
    const transient = createFakeAdmin(base);
    sendNotificationMock.mockRejectedValueOnce(new Error("boom"));
    const r1 = await processNotifications(transient.admin as never, at0930Jakarta);
    expect(r1.failed).toBe(1);
    expect(r1.sent).toBe(0);
    const statusFailed = transient.statusUpdates.find((u) => u.status === "failed");
    expect(statusFailed).toBeDefined();
    // no secrets in audit payload
    expect(JSON.stringify(statusFailed)).not.toContain("https://push.acme.com/gone");

    // permanent gone (410): subscription removal attempted
    const gone = createFakeAdmin(base);
    const err410 = Object.assign(new Error("Gone"), { statusCode: 410 });
    sendNotificationMock.mockRejectedValueOnce(err410);
    const r2 = await processNotifications(gone.admin as never, at0930Jakarta);
    expect(r2.failed).toBe(1);
    expect(r2.removedSubscriptions).toBe(1);
  });
});
