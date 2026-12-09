"use client";

import * as React from "react";

import { createClient } from "@/lib/supabase/client";
import { hasPublicEnv } from "@/lib/env";
import {
  claimNotificationSoundOnce,
  newUnreadNotificationIds,
  NotificationSound,
  readNotificationSoundEnabled,
} from "@/lib/audio/notification-sound";
import type { InAppNotification, InAppNotificationKind } from "@/lib/notifications/in-app";

export const IN_APP_CHECK_INTERVAL_MS = 60_000; // check every 60s while app is active; no excessive polling
export const IN_APP_NOTIFICATIONS_CHANGED_EVENT = "daynest:in-app-notifications-changed";

export interface InAppNotificationsState {
  notifications: InAppNotification[];
  unreadCount: number;
  loading: boolean;
  error: boolean;
  refresh: () => Promise<void>;
  checkNow: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

function emitChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(IN_APP_NOTIFICATIONS_CHANGED_EVENT));
}

/**
 * In-app notification center hook.
 * - Fetches own notifications + unread count (server enforces ownership; RLS too).
 * - `checkNow()` runs a server scan (overdue tasks for `task_deadline`; refresh
 *   for `feedback_new`, which is created server-side on new feedback) then reloads.
 * - Automatic checks: on mount, when app becomes active/visible, on reopen
 *   (`pageshow`), on `focus`, when back online, and on a modest interval only
 *   while `document.visibilityState === "visible"`. Web Push (5-min cron) is
 *   independent; in-app checks never depend on it.
 * - Concurrent runs are collapsed; in-flight work is dropped on unmount.
 */
export function useInAppNotifications(
  kind: InAppNotificationKind,
  intervalMs: number = IN_APP_CHECK_INTERVAL_MS,
  active = true,
): InAppNotificationsState {
  const [notifications, setNotifications] = React.useState<InAppNotification[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const mountedRef = React.useRef(true);
  const inFlightRef = React.useRef<Promise<void> | null>(null);
  // `null` = no successful poll yet: the first load only baselines existing ids.
  const seenIdsRef = React.useRef<Set<string> | null>(null);
  const soundRef = React.useRef<NotificationSound | null>(null);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // A different notification kind is a different feed: baseline again.
  React.useEffect(() => {
    seenIdsRef.current = null;
  }, [kind]);

  // One chime per batch of new unread notifications, only while the app is
  // visible, only when enabled, and only once across tabs.
  const playSoundForNewNotifications = React.useCallback((ids: string[]) => {
    if (typeof document === "undefined" || document.visibilityState !== "visible") return;
    if (!readNotificationSoundEnabled()) return;
    const id = ids[0];
    if (!id || !claimNotificationSoundOnce(id)) return;
    try {
      if (!soundRef.current) soundRef.current = new NotificationSound();
      soundRef.current.setEnabled(true);
      void soundRef.current.play().catch(() => {
        /* autoplay blocked / missing asset; notifications stay usable */
      });
    } catch {
      /* audio unsupported; notifications stay usable */
    }
  }, []);

  React.useEffect(() => {
    if (!active || kind !== "task_deadline" || !("serviceWorker" in navigator)) return;
    const serviceWorker = navigator.serviceWorker;
    const onPush = (event: MessageEvent) => {
      if (event.source !== serviceWorker.controller) return;
      const data = event.data;
      if (data?.type === "daynest:deadline-push" && typeof data.id === "string") {
        playSoundForNewNotifications([data.id]);
      }
    };
    serviceWorker.addEventListener("message", onPush);
    return () => serviceWorker.removeEventListener("message", onPush);
  }, [active, kind, playSoundForNewNotifications]);

  // Release the lazily-created audio element on unmount.
  React.useEffect(() => {
    return () => {
      soundRef.current?.cleanup();
      soundRef.current = null;
    };
  }, []);

  const refresh = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/notifications/in-app?kind=${encodeURIComponent(kind)}&limit=50`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!mountedRef.current) return;
      if (!res.ok) {
        setError(res.status !== 401); // logged-out: silently empty, not an error
        if (res.status === 401) {
          seenIdsRef.current = null;
          setNotifications([]);
          setUnreadCount(0);
        }
        return;
      }
      const data = (await res.json()) as { ok: boolean; notifications?: InAppNotification[]; unreadCount?: number };
      if (!mountedRef.current) return;
      if (!data.ok) return;
      const items = Array.isArray(data.notifications) ? data.notifications : [];
      const previous = seenIdsRef.current;
      const newIds = newUnreadNotificationIds(previous, items);
      seenIdsRef.current = new Set(items.map((notification) => notification.id));
      setNotifications(items);
      setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
      setError(false);
      // First successful load (baseline) never rings; later polls only ring for
      // genuinely new unread items.
      if (previous !== null && newIds.length > 0) playSoundForNewNotifications(newIds);
    } catch {
      if (mountedRef.current) setError(true);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [kind, playSoundForNewNotifications]);

  const checkNow = React.useCallback(async () => {
    if (inFlightRef.current) return inFlightRef.current;

    const run = (async () => {
      if (kind === "task_deadline") {
        try {
          await fetch("/api/notifications/in-app/sync", { method: "POST", credentials: "same-origin" });
        } catch {
          /* scan failure must not hide already-delivered notifications */
        }
      }
      await refresh();
      emitChanged();
    })();

    inFlightRef.current = run;
    try {
      await run;
    } finally {
      inFlightRef.current = null;
    }
  }, [kind, refresh]);

  // Initial check + automatic checks when active / reopened; modest interval while visible.
  React.useEffect(() => {
    if (!active) return; // e.g. CSS-hidden duplicate (mobile + desktop headers): only one instance checks
    let cancelled = false;

    const runCheck = () => {
      if (!cancelled) void checkNow();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") runCheck();
    };
    const onFocus = () => runCheck();
    const onPageShow = () => runCheck();
    const onOnline = () => runCheck();

    runCheck(); // check when app opens

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") runCheck(); // check while app is active
    }, intervalMs);

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow); // reopened (incl. bfcache)
    window.addEventListener("online", onOnline);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("online", onOnline);
    };
  }, [checkNow, intervalMs, active]);

  // Keep in sync with other mounted notification centers on this page.
  React.useEffect(() => {
    if (!active) return;
    const onChanged = () => void refresh();
    window.addEventListener(IN_APP_NOTIFICATIONS_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(IN_APP_NOTIFICATIONS_CHANGED_EVENT, onChanged);
  }, [refresh, active]);

  // Account isolation: never leave another account's notifications on screen
  // after logout / account switch; re-scan for the newly signed-in account.
  React.useEffect(() => {
    if (!active) return;
    if (typeof window === "undefined") return;
    if (!hasPublicEnv()) return;

    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      return;
    }

    let disposed = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (disposed) return;
      if (event === "SIGNED_OUT") {
        seenIdsRef.current = null;
        setNotifications([]);
        setUnreadCount(0);
        return;
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        seenIdsRef.current = null; // baseline the new account's feed silently
        setNotifications([]);
        setUnreadCount(0);
        void checkNow();
      }
    });

    return () => {
      disposed = true;
      subscription.unsubscribe();
    };
  }, [checkNow, active]);

  const markRead = React.useCallback(
    async (id: string) => {
      // Optimistic update; server verifies ownership; `emitChanged` reconciles.
      const readAt = new Date().toISOString();
      const wasUnread = notifications.some((n) => n.id === id && n.read_at === null);
      setNotifications((current) => current.map((n) => (n.id === id ? { ...n, read_at: n.read_at ?? readAt } : n)));
      if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await fetch("/api/notifications/in-app/read", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ id }),
        });
      } finally {
        emitChanged();
      }
    },
    [notifications],
  );

  const markAllRead = React.useCallback(async () => {
    const readAt = new Date().toISOString();
    setNotifications((current) => current.map((n) => (n.read_at ? n : { ...n, read_at: readAt })));
    setUnreadCount(0);
    try {
      await fetch("/api/notifications/in-app/read-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ kind }),
      });
    } finally {
      emitChanged();
    }
  }, [kind]);

  return { notifications, unreadCount, loading, error, refresh, checkNow, markRead, markAllRead };
}
