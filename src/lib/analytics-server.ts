import "server-only";

import { getCurrentUser } from "@/lib/auth/session";
import { createAnalyticsServiceClient } from "@/lib/supabase/service";
import { guestRateKey } from "@/lib/analytics-hmac";
import {
  ANALYTICS_EVENTS,
  GUEST_ANALYTICS_EVENTS,
  clampEventId,
  isAnalyticsEvent,
  sanitizeFeature,
  sanitizeMetadata,
  sanitizeRoute,
  type AnalyticsEvent,
  type DeviceCategory,
} from "@/lib/analytics";

export { guestRateKey };

export type RecordAnalyticsResult = { ok: true } | { ok: false; error: string; retryable?: boolean };

export interface RecordAnalyticsInput {
  eventName: AnalyticsEvent | string;
  eventId?: string;
  /** DB records server receipt time; kept for RPC compatibility only. */
  occurredAt?: string;
  route?: string | null;
  feature?: string | null;
  deviceCategory?: DeviceCategory | null;
  metadata?: Record<string, unknown>;
  /** force guest; else derive from verified session. */
  guest?: boolean;
  /** Trusted server-side user id (e.g. auth.signUp user.id) when no session exists yet. Never from request body. */
  userId?: string | null;
  /** stable rate-limit identity (guest HMAC handled internally); never event id / raw IP. */
  rateKey?: string;
}

/**
 * Server-ONLY analytics ingestion. Validates + sanitizes; calls SECURITY DEFINER RPC
 * (service role; NOT callable by clients). Returns ok/false — caller must NOT assume stored.
 * NOT awaited by core user actions; core UX never depends on analytics. No private data.
 * Rate-limit identity is server-stable, NOT event_id. Throttled events are not claimed stored.
 */
export async function recordAnalyticsEvent(input: RecordAnalyticsInput): Promise<RecordAnalyticsResult> {
  try {
    if (!isAnalyticsEvent(input.eventName)) return { ok: false, error: "invalid_event" };
    if (!(ANALYTICS_EVENTS as readonly string[]).includes(input.eventName)) return { ok: false, error: "invalid_event" };

    const sessionUser = input.guest ? null : await getCurrentUser().catch(() => null);
    const userId = input.userId ?? sessionUser?.id ?? null;

    if (!input.guest && !userId) return { ok: false, error: "unauthenticated" };

    const useGuest = input.guest === true || !userId;
    if (useGuest && !(GUEST_ANALYTICS_EVENTS as readonly string[]).includes(input.eventName)) {
      return { ok: false, error: "event_not_allowed_for_guest" };
    }

    const route = sanitizeRoute(input.route);
    const feature = sanitizeFeature(input.feature);
    const metadata = sanitizeMetadata(input.metadata);
    const eventId = clampEventId(input.eventId);
    const device = input.deviceCategory && ["mobile", "tablet", "desktop", "unknown"].includes(input.deviceCategory) ? input.deviceCategory : null;

    const supabase = createAnalyticsServiceClient();

    const { error } = useGuest
      ? await supabase.rpc("record_guest_analytics_event", {
          p_event_name: input.eventName,
          p_event_id: eventId,
          p_route: route,
          p_feature: feature,
          p_device_category: device,
          p_occurred_at: new Date().toISOString(),
          p_rate_key: input.rateKey && /^[0-9a-f]{64}$/.test(input.rateKey) ? input.rateKey : null,
        })
      : await supabase.rpc("record_analytics_event", {
          p_event_name: input.eventName,
          p_event_id: eventId,
          p_route: route,
          p_feature: feature,
          p_device_category: device,
          p_metadata: metadata,
          p_occurred_at: new Date().toISOString(),
          p_user_id: userId,
        });

    if (error) return { ok: false, error: "storage_failed", retryable: true };
    return { ok: true };
  } catch {
    return { ok: false, error: "storage_failed", retryable: true };
  }
}

/** Fire-and-forget for server actions: never blocks/awaits; never throws; does not claim stored. */
export function trackServerEvent(input: RecordAnalyticsInput): void {
  void recordAnalyticsEvent(input).catch(() => {});
}
