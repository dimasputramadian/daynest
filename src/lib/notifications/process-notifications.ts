import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";

import {
  DEFAULT_TIMEZONE,
  DEFAULT_REMINDER_TIME,
  TASK_REMINDER_LABEL,
  dailyPlanningDedupeKey,
  isTaskReminderDue,
  localDateInTimeZone,
  normalizeReminderTime,
  safeTimeZone,
  taskDeadlineAtUtcMs,
  taskDeadlineDedupeKey,
  taskReminderWindows,
  truncate,
  zonedTimeToUtc,
  type NotificationKind,
  type TaskDeadlineInput,
  type WebPushPayload,
} from "@/lib/notifications/schedule";
import { safePushAgent } from "@/lib/notifications/push-endpoint";
import { isSafePushEndpointSyntax } from "@/lib/notifications/push-endpoint-syntax";
import { vapidConfig, type VapidConfig } from "@/lib/notifications/vapid";

type Admin = SupabaseClient;

interface SubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  expiration_time?: string | null;
}

interface PreferenceRow {
  user_id: string;
  timezone: string | null;
  push_deadline_reminders: boolean | null;
  push_daily_planning: boolean | null;
  daily_planning_reminder_time: string | null;
}

interface TaskRow extends TaskDeadlineInput {
  user_id: string;
  title: string;
  status: string;
  due_date: string | null;
  due_time: string | null;
  created_at: string | null;
}

export interface ProcessNotificationsResult {
  users: number;
  tasksScanned: number;
  claimed: number;
  sent: number;
  failed: number;
  removedSubscriptions: number;
  dailyPlanningSent: number;
  skippedReason?: string;
}

function emptyResult(skippedReason?: string): ProcessNotificationsResult {
  return { users: 0, tasksScanned: 0, claimed: 0, sent: 0, failed: 0, removedSubscriptions: 0, dailyPlanningSent: 0, skippedReason };
}

export interface ClaimInput {
  user_id: string;
  kind: NotificationKind;
  dedupe_key: string;
  task_id: string | null;
  subscription_id: string;
  occurrence_at: string | null;
  /**
   * Exclusive instant after which this occurrence must not be sent, including
   * on retry. Optional so daily planning keeps its existing catch-up behavior.
   */
  expires_at?: string | null;
  /** Evaluation instant (scan time); defaults to `Date.now()`. */
  now_ms?: number;
}

export interface DeliveryClaim {
  id: string;
  attempts: number; // attempts started, including current
  maxAttempts: number;
}

/** Bounded retry policy; retries are separated by at least one cron interval. */
export const MAX_NOTIFICATION_ATTEMPTS = 3;
export const RETRY_DELAY_MS = 5 * 60 * 1000;

function retryAtIso(nowMs = Date.now(), attempts = 1): string {
  // Small linear backoff, still bounded; retry can only happen when next_retry_at <= now.
  const multiplier = Math.max(1, Math.min(attempts, MAX_NOTIFICATION_ATTEMPTS));
  return new Date(nowMs + RETRY_DELAY_MS * multiplier).toISOString();
}

export function isRetryableFailure(statusCode?: number, errorCode?: string): boolean {
  void errorCode; // error text is intentionally not persisted; status drives retry policy
  if (statusCode === 404 || statusCode === 410) return false; // subscription gone
  if (statusCode === 400 || statusCode === 401 || statusCode === 403 || statusCode === 413 || statusCode === 415) return false; // permanent
  if (statusCode !== undefined && statusCode >= 400 && statusCode < 500) {
    return statusCode === 408 || statusCode === 425 || statusCode === 429; // transient 4xx
  }
  return true; // server/network + unknown, still bounded
}

export async function claimDelivery(admin: Admin, input: ClaimInput): Promise<DeliveryClaim | null> {
  try {
    const nowMs =
      typeof input.now_ms === "number" && Number.isFinite(input.now_ms) ? input.now_ms : Date.now();

    // Never send a reminder whose occurrence window has closed. This guards
    // both fresh claims and retries that come due after the window end.
    const expiresAtMs = input.expires_at ? Date.parse(input.expires_at) : Number.NaN;
    if (Number.isFinite(expiresAtMs) && nowMs >= expiresAtMs) return null;

    const attemptsStarted = 1;
    const { data: inserted, error } = await admin
      .from("notification_deliveries")
      .insert({
        user_id: input.user_id,
        kind: input.kind,
        dedupe_key: input.dedupe_key,
        task_id: input.task_id,
        subscription_id: input.subscription_id,
        occurrence_at: input.occurrence_at,
        status: "pending",
        attempts: attemptsStarted,
        max_attempts: MAX_NOTIFICATION_ATTEMPTS,
        retryable: false,
        next_retry_at: retryAtIso(nowMs, attemptsStarted - 1),
        last_attempt_at: new Date(nowMs).toISOString(),
      })
      .select("id")
      .maybeSingle();
    if (!error) {
      const id = (inserted as { id?: string } | null)?.id;
      return typeof id === "string" ? { id, attempts: attemptsStarted, maxAttempts: MAX_NOTIFICATION_ATTEMPTS } : null;
    }

    const errorCode = (error as { code?: string }).code;
    if (errorCode && errorCode !== "23505") return null; // transient/other insertion error; never risk duplicates

    // Conflict: atomically re-claim ONLY a failed retryable occurrence, an
    // expired pending lease, or an unsent occurrence whose retry time arrived.
    // `sent` is permanently deduplicated. Conditional `attempts` + `status`
    // equality makes concurrent re-claims safe; only one run can win.
    const { data: existingRaw } = await admin
      .from("notification_deliveries")
      .select("id, status, attempts, max_attempts, retryable, next_retry_at")
      .eq("user_id", input.user_id)
      .eq("kind", input.kind)
      .eq("dedupe_key", input.dedupe_key)
      .eq("subscription_id", input.subscription_id)
      .maybeSingle();

    const existing = existingRaw as {
      id?: string;
      status?: string;
      attempts?: number;
      max_attempts?: number;
      retryable?: boolean;
      next_retry_at?: string | null;
    } | null;
    if (!existing?.id) return null;
    if (existing.status === "sent") return null;

    const attempts = typeof existing.attempts === "number" ? existing.attempts : 0;
    const maxAttempts = typeof existing.max_attempts === "number" ? existing.max_attempts : MAX_NOTIFICATION_ATTEMPTS;
    if (attempts >= maxAttempts) return null;

    const retryAtMs = existing.next_retry_at ? Date.parse(existing.next_retry_at) : 0;
    const retryTimeReached = Number.isFinite(retryAtMs) ? retryAtMs <= nowMs : false;

    const failedRetryable = existing.status === "failed" && existing.retryable === true && retryTimeReached;
    const pendingExpired = existing.status === "pending" && retryTimeReached; // crash recovery lease
    if (!failedRetryable && !pendingExpired) return null;

    const { data: reclaimed } = await admin
      .from("notification_deliveries")
      .update({
        status: "pending",
        attempts: attempts + 1,
        retryable: false,
        status_code: null,
        error_code: null,
        sent_at: null,
        next_retry_at: retryAtIso(nowMs, attempts),
        last_attempt_at: new Date(nowMs).toISOString(),
      })
      .eq("id", existing.id)
      .eq("user_id", input.user_id)
      .eq("attempts", attempts) // optimistic atomic claim
      .eq("status", existing.status ?? "failed")
      .select("id")
      .maybeSingle();

    if (!(reclaimed as { id?: string } | null)?.id) return null;
    return { id: existing.id, attempts: attempts + 1, maxAttempts };
  } catch {
    return null;
  }
}

export async function markClaim(
  admin: Admin,
  claim: DeliveryClaim,
  userId: string,
  status: "sent" | "failed",
  statusCode?: number,
  errorCode?: string,
  retryableFailure = false,
  acceptedStatusCode?: number,
): Promise<void> {
  try {
    const canRetry = status === "failed" && retryableFailure && claim.attempts < claim.maxAttempts;
    await admin
      .from("notification_deliveries")
      .update({
        status,
        status_code: statusCode ?? acceptedStatusCode ?? null,
        error_code: errorCode ?? null,
        retryable: canRetry,
        next_retry_at: canRetry ? retryAtIso(Date.now(), claim.attempts) : null,
        sent_at: status === "sent" ? new Date().toISOString() : null,
      })
      .eq("id", claim.id)
      .eq("user_id", userId);
  } catch {
    // Auditing failure must not cause a re-send (duplicate) later.
  }
}

function safeErrorCode(error: unknown): { statusCode?: number; errorCode: string } {
  const err = error as { statusCode?: number; code?: string; name?: string } | null;
  const statusCode = typeof err?.statusCode === "number" ? err.statusCode : undefined;
  const errorCode =
    (typeof err?.code === "string" && err.code.slice(0, 64)) ||
    (typeof err?.name === "string" && err.name.slice(0, 64)) ||
    "send_failed";
  return { statusCode, errorCode };
}

interface SendOutcome {
  sent: boolean;
  removedSubscription: boolean;
  statusCode?: number;
  errorCode?: string;
}

async function sendToSubscription(
  admin: Admin,
  vapid: VapidConfig,
  subscription: SubscriptionRow,
  payload: WebPushPayload,
  claim: DeliveryClaim,
): Promise<SendOutcome> {
  try {
    if (subscription.expiration_time && Date.parse(subscription.expiration_time) <= Date.now()) {
      await markClaim(admin, claim, subscription.user_id, "failed", 410, "subscription_expired");
      await admin.from("push_subscriptions").delete().eq("id", subscription.id).eq("user_id", subscription.user_id);
      return { sent: false, removedSubscription: true, statusCode: 410, errorCode: "subscription_expired" };
    }
    const response = await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
      JSON.stringify({ ...payload, deliveryId: claim.id }),
      {
        vapidDetails: { subject: vapid.subject, publicKey: vapid.publicKey, privateKey: vapid.privateKey },
        TTL: 60 * 60, // retention at push service; app retries are separately bounded
        timeout: 10_000,
        agent: safePushAgent, // DNS + private-IP SSRF checks at actual connection time
      },
    );
    const acceptedStatus = typeof response?.statusCode === "number" ? response.statusCode : undefined;
    await markClaim(admin, claim, subscription.user_id, "sent", undefined, undefined, false, acceptedStatus);
    return { sent: true, removedSubscription: false, statusCode: acceptedStatus };
  } catch (error) {
    const { statusCode, errorCode } = safeErrorCode(error);
    let removedSubscription = false;
    const retryableFailure = isRetryableFailure(statusCode, errorCode);
    await markClaim(admin, claim, subscription.user_id, "failed", statusCode, errorCode, retryableFailure);
    // Push service says this subscription no longer exists; stop sending.
    if (statusCode === 404 || statusCode === 410) {
      try {
        await admin.from("push_subscriptions").delete().eq("id", subscription.id).eq("user_id", subscription.user_id);
        removedSubscription = true;
      } catch {
        /* expired subscriptions are also removable on later verified re-registration */
      }
    }
    return { sent: false, removedSubscription, statusCode, errorCode };
  }
}

/** Send one diagnostic push to a verified device, independent of cron and preferences. */
export async function sendTestNotification(admin: Admin, userId: string, subscription: SubscriptionRow) {
  const vapid = vapidConfig();
  if (!vapid) return { ok: false, reason: "not_configured" } as const;
  if (subscription.user_id !== userId) return { ok: false, reason: "not_found" } as const;
  if (!isSafePushEndpointSyntax(subscription.endpoint)) return { ok: false, reason: "invalid_subscription" } as const;
  // Fixed five-minute bucket is enforced by notification_deliveries' unique key.
  const bucket = Math.floor(Date.now() / 300_000);
  const { data: inserted, error } = await admin.from("notification_deliveries")
    .insert({
      user_id: userId, kind: "test_notification", dedupe_key: `test:${bucket}`,
      task_id: null, subscription_id: subscription.id, occurrence_at: null,
      status: "pending", attempts: 1, max_attempts: MAX_NOTIFICATION_ATTEMPTS,
      retryable: false, next_retry_at: null, last_attempt_at: new Date().toISOString(),
    }).select("id").maybeSingle();
  if (error) return { ok: false, reason: error.code === "23505" ? "rate_limited" : "delivery_log_failed" } as const;
  if (!inserted?.id) return { ok: false, reason: "delivery_log_failed" } as const;
  const claim: DeliveryClaim = { id: inserted.id, attempts: 1, maxAttempts: MAX_NOTIFICATION_ATTEMPTS };
  const outcome = await sendToSubscription(admin, vapid, subscription, {
    title: "Daynest",
    body: "Notifikasi percobaan Daynest berhasil diterima.",
    url: "/settings#notifikasi",
    kind: "test_notification",
    tag: `daynest-test-${claim.id}`,
    timestamp: Date.now(),
  }, claim);
  return outcome.sent
    ? { ok: true, deliveryId: claim.id, statusCode: outcome.statusCode } as const
    : { ok: false, reason: outcome.errorCode ?? "send_failed", statusCode: outcome.statusCode } as const;
}

async function sendToAllSubscriptions(
  admin: Admin,
  vapid: VapidConfig,
  userId: string,
  subscriptions: SubscriptionRow[],
  kind: NotificationKind,
  dedupeKey: string,
  payload: WebPushPayload,
  taskId: string | null,
  occurrenceAtIso: string | null,
  expiresAtIso: string | null,
  nowMs: number,
  result: ProcessNotificationsResult,
): Promise<void> {
  for (const subscription of subscriptions) {
    // Account isolation: only ever deliver to subscriptions owned by this user.
    if (subscription.user_id !== userId) continue;
    const claim = await claimDelivery(admin, {
      user_id: userId,
      kind,
      dedupe_key: dedupeKey,
      task_id: taskId,
      subscription_id: subscription.id,
      occurrence_at: occurrenceAtIso,
      expires_at: expiresAtIso,
      now_ms: nowMs,
    });
    if (!claim) continue; // duplicate / not-yet-retryable / sent; prevents repeat notifications
    result.claimed += 1;
    const outcome = await sendToSubscription(admin, vapid, subscription, payload, claim);
    if (outcome.sent) result.sent += 1;
    else result.failed += 1;
    if (outcome.removedSubscription) result.removedSubscriptions += 1;
  }
}

/**
 * Scan + dispatch due notifications. Idempotent: a `notification_deliveries`
 * unique claim per (user, kind, occurrence, subscription) means repeated cron
 * runs, overlapping runs, or retried requests never produce duplicates.
 * Returns only aggregate counts; never echoes user/task/push data.
 */
export async function processNotifications(admin: Admin, now: Date = new Date()): Promise<ProcessNotificationsResult> {
  const vapid = vapidConfig();
  if (!vapid) return emptyResult("vapid_not_configured");

  const result = emptyResult();
  const nowMs = now.getTime();

  // ---- subscriptions (server-only read of secret keys; never logged) ----
  let subscriptionRows: SubscriptionRow[] = [];
  try {
    const { data, error } = await admin
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth, expiration_time");
    if (error) return emptyResult("subscriptions_query_failed");
    subscriptionRows = ((data as SubscriptionRow[] | null) ?? []).filter(
      (s) =>
        typeof s.id === "string" &&
        typeof s.user_id === "string" &&
        typeof s.endpoint === "string" &&
        isSafePushEndpointSyntax(s.endpoint),
    );
  } catch {
    return emptyResult("subscriptions_query_failed");
  }

  if (subscriptionRows.length === 0) return { ...result, skippedReason: "no_subscriptions" };

  const subscriptionsByUser = new Map<string, SubscriptionRow[]>();
  for (const subscription of subscriptionRows) {
    const list = subscriptionsByUser.get(subscription.user_id) ?? [];
    list.push(subscription);
    subscriptionsByUser.set(subscription.user_id, list);
  }

  const userIds = [...subscriptionsByUser.keys()];
  result.users = userIds.length;

  // ---- per-user preferences ----
  const prefsByUser = new Map<string, PreferenceRow>();
  try {
    const { data } = await admin
      .from("user_preferences")
      .select("user_id, timezone, push_deadline_reminders, push_daily_planning, daily_planning_reminder_time")
      .in("user_id", userIds);
    for (const row of (data as PreferenceRow[] | null) ?? []) {
      if (row && typeof row.user_id === "string") prefsByUser.set(row.user_id, row);
    }
  } catch {
    // Missing prefs => nobody receives; safe default.
  }

  // ---- tasks with incomplete + due_date; per-user filtering below ----
  let tasks: TaskRow[] = [];
  try {
    const { data, error } = await admin
      .from("tasks")
      .select("id, user_id, title, status, due_date, due_time, created_at")
      .in("user_id", userIds)
      .in("status", ["pending", "in_progress"])
      .not("due_date", "is", null);
    if (error) return emptyResult("tasks_query_failed");
    tasks = (data as TaskRow[] | null) ?? [];
  } catch {
    return emptyResult("tasks_query_failed");
  }
  result.tasksScanned = tasks.length;

  // ---- task deadline reminders (3h, 2h, and 1h before the deadline) ----
  for (const task of tasks) {
    if (task.status === "completed") continue; // defensive; query filters
    const subscriptions = subscriptionsByUser.get(task.user_id) ?? [];
    if (subscriptions.length === 0) continue;
    const prefs = prefsByUser.get(task.user_id);
    if (!prefs?.push_deadline_reminders) continue;

    const timezone = safeTimeZone(prefs.timezone, DEFAULT_TIMEZONE);
    const dueAtMs = taskDeadlineAtUtcMs(task, timezone);
    // No Web Push at/after the deadline; overdue work is covered by the in-app
    // notification center (migration 0008), which remains unchanged.
    if (dueAtMs === null || nowMs >= dueAtMs) continue;

    const createdAtMs = task.created_at ? Date.parse(task.created_at) : Number.NaN;
    const taskCreatedAtMs = Number.isFinite(createdAtMs) ? createdAtMs : null;
    const taskTitle = truncate((task.title ?? "").trim() || "Task", 140);

    for (const window of taskReminderWindows(task, timezone)) {
      if (!isTaskReminderDue(window, nowMs, taskCreatedAtMs)) continue;

      const payload: WebPushPayload = {
        title: taskTitle,
        body: `Deadline dalam ${TASK_REMINDER_LABEL[window.interval]}. Task ini masih belum selesai.`,
        url: `/tasks/${encodeURIComponent(task.id)}`,
        kind: "task_deadline",
        tag: `task-deadline-${task.id}-${window.interval}`,
        taskId: task.id,
        timestamp: nowMs,
      };

      await sendToAllSubscriptions(
        admin,
        vapid,
        task.user_id,
        subscriptions,
        "task_deadline",
        taskDeadlineDedupeKey(task, timezone, window.interval),
        payload,
        task.id,
        new Date(dueAtMs).toISOString(),
        new Date(window.expiresAtMs).toISOString(),
        nowMs,
        result,
      );
    }
  }

  // ---- daily planning reminders ----
  for (const userId of userIds) {
    const subscriptions = subscriptionsByUser.get(userId) ?? [];
    if (subscriptions.length === 0) continue;
    const prefs = prefsByUser.get(userId);
    if (!prefs?.push_daily_planning) continue;

    const timezone = safeTimeZone(prefs.timezone, DEFAULT_TIMEZONE);
    const reminderTime = normalizeReminderTime(prefs.daily_planning_reminder_time, DEFAULT_REMINDER_TIME);
    const localDate = localDateInTimeZone(timezone, now);
    const scheduledAtMs = zonedTimeToUtc(localDate, reminderTime, timezone);
    if (scheduledAtMs === null || scheduledAtMs > nowMs) continue;
    // `scheduledAt <= now` + per-day per-subscription claim gives correct
    // sending at chosen local time, catch-up after a missed scan, and bounded
    // retry. Already-`sent` / not-yet-due claims are rejected atomically.

    const payload: WebPushPayload = {
      title: "Daily planning",
      body: "Saatnya menyusun rencana hari ini. Buka Daynest untuk memilih fokusmu.",
      url: "/today",
      kind: "daily_planning",
      tag: `daily-planning-${localDateInTimeZone(timezone, now)}`,
      timestamp: nowMs,
    };

    const sentBefore = result.sent;
    await sendToAllSubscriptions(
      admin,
      vapid,
      userId,
      subscriptions,
      "daily_planning",
      dailyPlanningDedupeKey(timezone, now),
      payload,
      null,
      null,
      null,
      nowMs,
      result,
    );
    if (result.sent > sentBefore) result.dailyPlanningSent += result.sent - sentBefore;
  }

  return result;
}
