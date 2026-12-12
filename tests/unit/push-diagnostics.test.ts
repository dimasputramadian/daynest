import { readFileSync } from "node:fs";
import vm from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";

const currentUser = vi.hoisted(() => vi.fn());
const adminClient = vi.hoisted(() => vi.fn());
const sendTest = vi.hoisted(() => vi.fn());

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: currentUser }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: adminClient }));
vi.mock("@/lib/notifications/process-notifications", () => ({ sendTestNotification: sendTest }));

import { POST as testPost } from "@/app/api/notifications/test/route";
import { POST as receiptPost } from "@/app/api/notifications/receipt/route";

const endpoint = "https://updates.push.services.mozilla.com/push/example";
const deliveryId = "a3d68b54-dcae-49e4-bc47-c008c2d1367b";
const post = (url: string, body: unknown) => new Request(`https://daynest.test${url}`, {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});

function fakeAdmin(subscription: object | null = null, delivery: object | null = null) {
  const updates: object[] = [];
  const admin = {
    from(table: string) {
      if (table === "push_subscriptions") return {
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: subscription, error: null }) }) }) }),
      };
      if (table === "notification_deliveries") return {
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: delivery, error: null }) }) }) }),
        update: (value: object) => {
          updates.push(value);
          return { eq: () => ({ eq: () => ({ is: async () => ({ error: null }) }) }) };
        },
      };
      throw new Error("unexpected table");
    },
  };
  return { admin, updates };
}

beforeEach(() => {
  vi.clearAllMocks();
  currentUser.mockResolvedValue({ id: "owner" });
});

describe("test push endpoint", () => {
  it("requires authentication", async () => {
    currentUser.mockResolvedValue(null);
    expect((await testPost(post("/api/notifications/test", { endpoint }))).status).toBe(401);
  });

  it("requires the current user's stored subscription", async () => {
    adminClient.mockReturnValue(fakeAdmin().admin);
    expect((await testPost(post("/api/notifications/test", { endpoint }))).status).toBe(404);
    expect(sendTest).not.toHaveBeenCalled();
  });

  it("returns acceptance and rate-limit outcomes honestly", async () => {
    adminClient.mockReturnValue(fakeAdmin({ id: "sub", user_id: "owner", endpoint }).admin);
    sendTest.mockResolvedValueOnce({ ok: true, deliveryId, statusCode: 201 });
    const accepted = await testPost(post("/api/notifications/test", { endpoint }));
    expect(accepted.status).toBe(200);
    expect(await accepted.json()).toMatchObject({ deliveryId, pushServiceStatus: 201 });
    sendTest.mockResolvedValueOnce({ ok: false, reason: "rate_limited" });
    expect((await testPost(post("/api/notifications/test", { endpoint }))).status).toBe(429);
  });
});

describe("receipt endpoint", () => {
  it("requires authentication and ownership", async () => {
    currentUser.mockResolvedValue(null);
    expect((await receiptPost(post("/api/notifications/receipt", { deliveryId, phase: "received" }))).status).toBe(401);
    currentUser.mockResolvedValue({ id: "owner" });
    adminClient.mockReturnValue(fakeAdmin().admin);
    expect((await receiptPost(post("/api/notifications/receipt", { deliveryId, phase: "received" }))).status).toBe(404);
  });

  it("records each phase once", async () => {
    const { admin, updates } = fakeAdmin(null, { id: deliveryId, user_id: "owner", browser_received_at: null });
    adminClient.mockReturnValue(admin);
    expect((await receiptPost(post("/api/notifications/receipt", { deliveryId, phase: "received" }))).status).toBe(200);
    expect(updates).toHaveLength(1);
    const alreadyRecorded = fakeAdmin(null, { id: deliveryId, user_id: "owner", browser_received_at: "2026-01-01T00:00:00Z" });
    adminClient.mockReturnValue(alreadyRecorded.admin);
    expect((await receiptPost(post("/api/notifications/receipt", { deliveryId, phase: "received" }))).status).toBe(200);
    expect(alreadyRecorded.updates).toHaveLength(0);
  });
});

describe("service worker push handler", () => {
  async function trigger(data: unknown, fail = false) {
    type PushEventFake = { data: { json: () => unknown }; waitUntil: (promise: Promise<void>) => void };
    const listeners = new Map<string, (event: PushEventFake) => void>();
    const showNotification = vi.fn().mockImplementation(async () => { if (fail) throw new Error("display blocked"); });
    const reports: string[] = [];
    const self = {
      location: { origin: "https://daynest.test" },
      registration: { showNotification },
      clients: { matchAll: async () => [] },
      addEventListener: (kind: string, handler: (event: PushEventFake) => void) => listeners.set(kind, handler),
    };
    const source = readFileSync("public/sw.js", "utf8");
    vm.runInNewContext(source, { self, URL, Date, Promise, caches: {}, console: { error: vi.fn(), warn: vi.fn() },
      fetch: async (_url: string, options: { body: string }) => { reports.push(JSON.parse(options.body).phase); return { ok: true }; },
    });
    let work: Promise<void> | undefined;
    listeners.get("push")!({ data: { json: () => data }, waitUntil: (promise: Promise<void>) => { work = promise; } });
    await work;
    return { showNotification, reports };
  }

  it("uses safe fallback content for malformed payloads", async () => {
    const result = await trigger(["bad"]);
    expect(result.showNotification).toHaveBeenCalledWith("Daynest", expect.objectContaining({ body: "" }));
  });

  it("reports receipt and display failures", async () => {
    const result = await trigger({ title: "Daynest", deliveryId }, true);
    expect(result.reports).toEqual(expect.arrayContaining(["received", "display_failed"]));
    expect(result.reports).not.toContain("displayed");
  });
});
