"use client";

import * as React from "react";

import { createClient } from "@/lib/supabase/client";
import { hasPublicEnv } from "@/lib/env";
import { unsubscribeBrowserPushOnly } from "@/features/notifications/push-client";

/**
 * Push subscriptions are device-scoped, but notifications are account-scoped.
 * On logout or account switch, stop + remove this browser's push registration
 * for the previous account. Server `signOutAction` removes its own server-side
 * row while the old session is still verified. Best-effort: never blocks auth.
 */
export function PushAccountIsolation() {
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (!hasPublicEnv()) return;

    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      return;
    }

    let previousUserId: string | null = null;
    let seenInitialSession = false;
    let disposed = false;

    const clearLocalPush = async () => {
      try {
        await unsubscribeBrowserPushOnly();
      } catch {
        /* never break logout / account switch */
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (disposed) return;
      const nextUserId = session?.user?.id ?? null;

      if (event === "SIGNED_OUT") {
        await clearLocalPush();
        previousUserId = null;
        seenInitialSession = true;
        return;
      }

      if (event === "INITIAL_SESSION") {
        // Logged-out loads: release any stale browser push registration.
        if (!nextUserId) await clearLocalPush();
        previousUserId = nextUserId;
        seenInitialSession = true;
        return;
      }

      const accountChanged = seenInitialSession && previousUserId !== nextUserId;
      const explicitlySwitchingAccount =
        event === "SIGNED_IN" && previousUserId !== null && previousUserId !== nextUserId;

      if (accountChanged || explicitlySwitchingAccount) {
        await clearLocalPush();
      }

      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") {
        previousUserId = nextUserId;
        seenInitialSession = true;
      }
    });

    return () => {
      disposed = true;
      subscription.unsubscribe();
    };
  }, []);

  return null;
}
