import { beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("web-push", () => ({ default: { sendNotification: send } }));

import { sendTestNotification } from "@/lib/notifications/process-notifications";

const subscription = {
  id: "55b62d1c-61cd-4d27-9eb3-669840dd3bbc",
  user_id: "owner",
  endpoint: "https://updates.push.services.mozilla.com/push/example",
  p256dh: "key", auth: "secret", expiration_time: null as string | null,
};

function fakeAdmin() {
  const claims = new Set<string>();
  const updates: Record<string, unknown>[] = [];
  const deleted: string[] = [];
  const admin = {
    from(table: string) {
      if (table === "notification_deliveries") return {
        insert: (row: { dedupe_key: string }) => ({ select: () => ({ maybeSingle: async () => {
          if (claims.has(row.dedupe_key)) return { data: null, error: { code: "23505" } };
          claims.add(row.dedupe_key);
          return { data: { id: "cc609d5c-01f6-427b-a3a4-a1be22802959" }, error: null };
        } }) }),
        select: () => ({ eq: () => ({ eq: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: "cc609d5c-01f6-427b-a3a4-a1be22802959", status: "sent", attempts: 1 }, error: null }) }) }) }) }) }),
        update: (value: Record<string, unknown>) => { updates.push(value); return { eq: () => ({ eq: async () => ({ error: null }) }) }; },
      };
      if (table === "push_subscriptions") return { delete: () => ({ eq: (column: string, value: string) => { deleted.push(`${column}:${value}`); return { eq: async () => ({ error: null }) }; } }) };
      throw new Error("unexpected table");
    },
  };
  return { admin, updates, deleted };
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "test-public";
  process.env.VAPID_PRIVATE_KEY = "test-private";
  process.env.VAPID_SUBJECT = "mailto:test@example.com";
  send.mockResolvedValue({ statusCode: 201 });
});

describe("diagnostic push delivery", () => {
  it("records push-service acceptance and enforces one send per rate bucket", async () => {
    const { admin, updates } = fakeAdmin();
    const first = await sendTestNotification(admin as never, "owner", subscription);
    expect(first).toMatchObject({ ok: true, statusCode: 201 });
    expect(updates).toContainEqual(expect.objectContaining({ status: "sent", status_code: 201 }));
    expect(send).toHaveBeenCalledTimes(1);
    expect(await sendTestNotification(admin as never, "owner", subscription)).toMatchObject({ ok: false, reason: "rate_limited" });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does not send expired subscriptions and removes them", async () => {
    const { admin, deleted } = fakeAdmin();
    const result = await sendTestNotification(admin as never, "owner", { ...subscription, expiration_time: "2020-01-01T00:00:00Z" });
    expect(result).toMatchObject({ ok: false, reason: "subscription_expired" });
    expect(deleted.length).toBeGreaterThan(0);
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects another user's subscription", async () => {
    const { admin } = fakeAdmin();
    expect(await sendTestNotification(admin as never, "other", subscription)).toMatchObject({ ok: false, reason: "not_found" });
    expect(send).not.toHaveBeenCalled();
  });
});
