import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const migration = readFileSync(path.join(root, "supabase", "migrations", "0007_push_notifications.sql"), "utf8");
const cron = readFileSync(path.join(root, "supabase", "cron_notifications.sql"), "utf8");

describe("Daynest v1.1 migration + cron", () => {
  it("preference columns: push_deadline_reminders, push_daily_planning, daily_planning_reminder_time (+grants)", () => {
    expect(migration).toContain("add column if not exists push_deadline_reminders boolean not null default false");
    expect(migration).toContain("add column if not exists push_daily_planning boolean not null default false");
    expect(migration).toContain("add column if not exists daily_planning_reminder_time time not null default '08:00'");
    expect(migration).toContain("grant update (push_deadline_reminders, push_daily_planning, daily_planning_reminder_time)");
  });

  it("push_subscriptions: RLS owner-only, unique endpoint, key columns NOT readable by clients, cascade delete", () => {
    expect(migration).toContain("create table if not exists public.push_subscriptions");
    expect(migration).toContain("user_id uuid not null references public.profiles (id) on delete cascade");
    expect(migration).toContain("push_subscriptions_endpoint_unique");
    expect(migration).toContain("unique index if not exists push_subscriptions_endpoint_unique");
    expect(migration).toContain("alter table public.push_subscriptions enable row level security");
    expect(migration).toContain("revoke all on table public.push_subscriptions from anon");
    expect(migration).toContain("revoke all on table public.push_subscriptions from authenticated");
    expect(migration).toContain("push_subscriptions_select_own");
    expect(migration).toContain("push_subscriptions_delete_own");
    expect(migration).toContain("user_id = (select auth.uid())");
    expect(migration).not.toMatch(/grant insert[\s\S]{0,200}on table public\.push_subscriptions/i);
    expect(migration).not.toMatch(/grant update[\s\S]{0,200}on table public\.push_subscriptions/i);
    expect(migration).not.toMatch(/create policy "push_subscriptions_insert_own"/i);
    expect(migration).not.toMatch(/create policy "push_subscriptions_update_own"/i);
    expect(migration).toMatch(/NO client INSERT \/ UPDATE grants/i);

    const grantSelects = [...migration.matchAll(/grant select\s*\(([^)]*)\)\s*on table public\.push_subscriptions/gi)].map((m) => m[1]);
    expect(grantSelects.length).toBeGreaterThan(0);
    for (const cols of grantSelects) {
      expect(cols).not.toMatch(/\bp256dh\b/);
      expect(cols).not.toMatch(/\bauth\b/); // insert grant uses grant insert; select must not read secrets
    }
  });

  it("notification_deliveries: unique dedupe claim + RLS + kinds + no secrets", () => {
    expect(migration).toContain("create table if not exists public.notification_deliveries");
    expect(migration).toContain("notification_deliveries_dedupe_unique");
    expect(migration).toContain("unique (user_id, kind, dedupe_key, subscription_id)");
    expect(migration).toContain("attempts integer not null default 0");
    expect(migration).toContain("max_attempts integer not null default 3");
    expect(migration).toContain("retryable boolean not null default false");
    expect(migration).toContain("next_retry_at timestamptz");
    expect(migration).toContain("attempts <= max_attempts");
    expect(migration).toContain("max_attempts between 1 and 10");
    expect(migration).toContain("kind in ('task_deadline', 'daily_planning')");
    expect(migration).toContain("status in ('pending', 'sent', 'failed')");
    expect(migration).toContain("alter table public.notification_deliveries enable row level security");
    expect(migration).toContain("revoke all on table public.notification_deliveries from anon");
    expect(migration).toContain("revoke all on table public.notification_deliveries from authenticated");
    expect(migration).not.toMatch(/p256dh[^\n]*notification_deliveries/i);
  });

  it("timezone-aware daily reminder + per-user isolation", () => {
    expect(migration).toMatch(/timezone/i);
    expect(migration).toMatch(/user_preferences\.timezone/i);
    // app scheduling reads per-user timezone; DB stores local `time` not UTC
    expect(migration).toContain("daily_planning_reminder_time time not null default '08:00'");
  });

  it("no secrets in SQL source; Supabase Cron schedule posts to /api/notifications/cron with shared secret", () => {
    expect(migration + cron).not.toMatch(/VAPID_PRIVATE_KEY\s*=\s*\S/);
    expect(cron).toContain("create extension if not exists pg_cron");
    expect(cron).toContain("create extension if not exists pg_net");
    expect(cron).toContain("cron.schedule");
    expect(cron).toContain("'daynest-notifications-every-5-minutes'");
    expect(cron).toContain("'*/5 * * * *'");
    expect(cron).not.toContain("'* * * * *'"); // every-minute scan replaced by every-5-minute scan
    expect(cron).not.toMatch(/every minute POST|every minute \+|every minute;/i);
    expect(cron).toContain("net.http_post");
    expect(cron).toContain("/api/notifications/cron");
    expect(cron).toContain("Authorization");
    expect(cron).toContain("Bearer");
    expect(cron).toContain("daynest_cron_secret"); // Vault name, not the secret value
  });
});
