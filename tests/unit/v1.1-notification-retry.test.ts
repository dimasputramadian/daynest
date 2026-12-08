import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("web-push", () => ({ default: { sendNotification: vi.fn() } }));

import {
  claimDelivery,
  isRetryableFailure,
  markClaim,
  MAX_NOTIFICATION_ATTEMPTS,
  RETRY_DELAY_MS,
  type ClaimInput,
  type DeliveryClaim,
} from "@/lib/notifications/process-notifications";

interface StoredClaim {
  id: string;
  user_id: string;
  kind: string;
  dedupe_key: string;
  subscription_id: string;
  task_id: string | null;
  occurrence_at: string | null;
  status: string;
  attempts: number;
  max_attempts: number;
  retryable: boolean;
  next_retry_at: string | null;
  last_attempt_at: string | null;
  status_code: number | null;
  error_code: string | null;
  sent_at: string | null;
}

function createClaimAdmin() {
  const rows = new Map<string, StoredClaim>();
  const keyOf = (v: object) => {
    const rec = v as Record<string, unknown>;
    return `${rec.user_id}|${rec.kind}|${rec.dedupe_key}|${rec.subscription_id}`;
  };

  const admin = {
    from(table: string) {
      if (table !== "notification_deliveries") throw new Error("wrong table");
      return {
        insert(row: Record<string, unknown>) {
          return {
            select: () => ({
              maybeSingle: () => {
                const key = keyOf(row);
                if (rows.has(key)) return Promise.resolve({ data: null, error: { code: "23505" } });
                const stored: StoredClaim = {
                  id: `claim-${rows.size + 1}`,
                  user_id: String(row.user_id),
                  kind: String(row.kind),
                  dedupe_key: String(row.dedupe_key),
                  subscription_id: String(row.subscription_id),
                  task_id: (row.task_id as string | null) ?? null,
                  occurrence_at: (row.occurrence_at as string | null) ?? null,
                  status: String(row.status ?? "pending"),
                  attempts: Number(row.attempts ?? 1),
                  max_attempts: Number(row.max_attempts ?? MAX_NOTIFICATION_ATTEMPTS),
                  retryable: Boolean(row.retryable),
                  next_retry_at: (row.next_retry_at as string | null) ?? null,
                  last_attempt_at: (row.last_attempt_at as string | null) ?? null,
                  status_code: null,
                  error_code: null,
                  sent_at: null,
                };
                rows.set(key, stored);
                return Promise.resolve({ data: { id: stored.id }, error: null });
              },
            }),
          };
        },
        select() {
          const filters: Record<string, unknown> = {};
          const query = {
            eq(column: string, value: unknown) {
              filters[column] = value;
              return query;
            },
            maybeSingle() {
              const key = `${filters.user_id}|${filters.kind}|${filters.dedupe_key}|${filters.subscription_id}`;
              const existing = rows.get(key);
              return Promise.resolve({ data: existing ? { ...existing } : null, error: null });
            },
          };
          return query;
        },
        update(values: Record<string, unknown>) {
          const filters: Record<string, unknown> = {};
          const query = {
            eq(column: string, value: unknown) {
              filters[column] = value;
              // Final conditional filters in claim retry; markClaim uses id + user.
              if (column === "status" || column === "attempts") {
                const entries = [...rows.values()].filter((r) => r.id === filters.id && r.user_id === filters.user_id);
                const target = entries[0];
                if (target) {
                  if (column === "attempts" && target.attempts !== value) return query;
                  if (column === "status" && target.status !== value) return query;
                }
              }
              return query;
            },
          };
          // We need awaitable final `.eq`, plus chained `.select()` for reclaim.
          const run = (extraFilters: Record<string, unknown> = {}) => {
            const allFilters = { ...filters, ...extraFilters };
            const matching = [...rows.values()].find((row) => {
              if (allFilters.id !== undefined && row.id !== allFilters.id) return false;
              if (allFilters.user_id !== undefined && row.user_id !== allFilters.user_id) return false;
              if (allFilters.attempts !== undefined && row.attempts !== allFilters.attempts) return false;
              if (allFilters.status !== undefined && row.status !== allFilters.status) return false;
              return true;
            });
            if (matching) Object.assign(matching, values);
            return Promise.resolve({ data: matching ? { id: matching.id } : null, error: null });
          };
          // Recursive chain: `.eq(...).eq(...)` OR `.eq(...).eq(...).eq(...).eq(...).select(...).maybeSingle()`.
          const chain = (depth = 0): Record<string, unknown> => ({
            eq(column: string, value: unknown) {
              filters[column] = value;
              return chain(depth + 1);
            },
            select() {
              return { maybeSingle: () => run() };
            },
            then(resolve: (value: unknown) => void) {
              // Await at `markClaim` (no select); `run()` uses accumulated filters.
              void run().then(resolve);
            },
          });
          void query;
          return chain();
        },
      };
    },
  };

  return { admin, rows, keyOf };
}

const input: ClaimInput = {
  user_id: "user-a",
  kind: "task_deadline",
  dedupe_key: "task-1:occurrence",
  task_id: "task-1",
  subscription_id: "sub-1",
  occurrence_at: null,
};

async function markFailed(admin: never, claim: DeliveryClaim, retryable: boolean) {
  await markClaim(admin, claim, input.user_id, "failed", 503, "WebPushError", retryable);
}

describe("Daynest v1.1 bounded retry + duplicate prevention", () => {
  it("failed reminders are retried in order; permanent failure + sent + exhausted are not; limited backoff", async () => {
    const { admin, rows, keyOf } = createClaimAdmin();
    const db = admin as never;
    const key = keyOf(input);

    let claim = await claimDelivery(db, input);
    for (let attempt = 1; attempt <= MAX_NOTIFICATION_ATTEMPTS; attempt += 1) {
      expect(claim?.attempts).toBe(attempt);
      const isLast = attempt === MAX_NOTIFICATION_ATTEMPTS;
      await markFailed(db, claim!, true);

      const stored = rows.get(key)!;
      expect(stored.status).toBe("failed");
      expect(stored.attempts).toBe(attempt);
      expect(stored.retryable).toBe(!isLast); // no retry scheduled once attempts exhausted
      expect(stored.next_retry_at === null).toBe(isLast);
      if (!isLast) {
        expect(Date.parse(stored.next_retry_at!)).toBeGreaterThan(Date.now() - 1000);
        expect(Date.parse(stored.next_retry_at!)).toBeLessThanOrEqual(Date.now() + RETRY_DELAY_MS * attempt + 1000);
        stored.next_retry_at = new Date(0).toISOString(); // cron time reached
      }

      claim = await claimDelivery(db, input);
      if (!isLast) expect(claim?.attempts).toBe(attempt + 1);
      else expect(claim).toBeNull();
    }

    expect(rows.get(key)?.attempts).toBe(MAX_NOTIFICATION_ATTEMPTS);
    expect(rows.get(key)?.retryable).toBe(false);

    // Permanent failure never retries.
    const permanent = createClaimAdmin();
    const permanentDb = permanent.admin as never;
    const pKey = permanent.keyOf(input);
    const pClaim = await claimDelivery(permanentDb, input);
    await markFailed(permanentDb, pClaim!, false);
    expect(permanent.rows.get(pKey)?.retryable).toBe(false);
    expect(await claimDelivery(permanentDb, input)).toBeNull();
  });

  it("successful send prevents any further retry / duplicate", async () => {
    const { admin, rows, keyOf } = createClaimAdmin();
    const db = admin as never;
    const key = keyOf(input);
    const claim = await claimDelivery(db, input);
    await markClaim(db, claim!, input.user_id, "sent");
    expect(rows.get(key)?.status).toBe("sent");
    expect(rows.get(key)?.retryable).toBe(false);
    expect(rows.get(key)?.next_retry_at).toBeNull();
    expect(await claimDelivery(db, input)).toBeNull();
  });

  it("expired reminder occurrences cannot be claimed or retried after their window closes", async () => {
    const { admin, rows, keyOf } = createClaimAdmin();
    const db = admin as never;

    // A reminder occurrence whose window already closed is never claimed.
    const expiredInput: ClaimInput = { ...input, expires_at: new Date(Date.now() - 1000).toISOString() };
    expect(await claimDelivery(db, expiredInput)).toBeNull();
    expect(rows.size).toBe(0);

    // A live claim can still be retried while inside its window...
    const liveInput: ClaimInput = { ...input, expires_at: new Date(Date.now() + 60_000).toISOString() };
    const claim = await claimDelivery(db, liveInput);
    expect(claim).not.toBeNull();
    await markFailed(db, claim!, true);
    const stored = rows.get(keyOf(liveInput))!;
    stored.next_retry_at = new Date(0).toISOString(); // retry time reached

    // ...but not once the window has closed, even if the retry time arrived.
    expect(await claimDelivery(db, expiredInput)).toBeNull();
    expect(stored.attempts).toBe(1);
    expect(stored.status).toBe("failed");
  });

  it("retry policy: transient 429/5xx + network retry; permanent 4xx + expired + invalid not; bounded", () => {
    expect(isRetryableFailure(429)).toBe(true);
    expect(isRetryableFailure(500)).toBe(true);
    expect(isRetryableFailure(502)).toBe(true);
    expect(isRetryableFailure(503)).toBe(true);
    expect(isRetryableFailure(504)).toBe(true);
    expect(isRetryableFailure(408)).toBe(true);
    expect(isRetryableFailure(425)).toBe(true);
    expect(isRetryableFailure(undefined, "ECONNRESET")).toBe(true); // bounded retry, atomic claim prevents app duplicates
    expect(isRetryableFailure(400)).toBe(false);
    expect(isRetryableFailure(401)).toBe(false);
    expect(isRetryableFailure(403)).toBe(false);
    expect(isRetryableFailure(413)).toBe(false);
    expect(isRetryableFailure(415)).toBe(false);
    expect(isRetryableFailure(404)).toBe(false); // subscription removed
    expect(isRetryableFailure(410)).toBe(false); // subscription removed
    expect(MAX_NOTIFICATION_ATTEMPTS).toBe(3);
    expect(RETRY_DELAY_MS).toBeGreaterThan(0);
  });
});
