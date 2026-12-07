import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { AdminRange } from "@/features/admin/period-types";

export interface AdminOverviewData {
  total_users: number;
  new_users: number;
  page_views: number;
  guest_visits: number;
  registered_visits: number;
  active_users: number;
  feature_events: number;
  feedback_total: number;
  feedback_unreviewed: number;
  sanitized_errors: number | null; // null = unavailable (no data source); NOT zero
}

const NUM_KEYS: (keyof AdminOverviewData)[] = [
  "total_users","new_users","page_views","guest_visits","registered_visits","active_users","feature_events","feedback_total","feedback_unreviewed",
];

/** Admin-only. Caller must have passed requireAdmin(). Uses SECURITY DEFINER RPC; no private data. */
export async function adminOverview(range: AdminRange): Promise<{ ok: true; data: AdminOverviewData } | { ok: false; error: string }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("admin_overview", { p_from: range.from.toISOString(), p_to: range.to.toISOString() });
    if (error) return { ok: false, error: error.message };
    const raw = (data ?? {}) as Record<string, unknown>;
    const out = {} as AdminOverviewData;
    for (const k of NUM_KEYS) out[k] = raw[k] == null ? 0 : Number(raw[k]);
    out.sanitized_errors = raw.sanitized_errors == null ? null : Number(raw.sanitized_errors); // null unavailable, not zero
    return { ok: true, data: out };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal memuat overview." };
  }
}

export interface TrafficDay { day: string; page_views: number; active_users: number; guest_visits: number; registered_visits: number; }
export interface TrafficData { per_day: TrafficDay[]; top_routes: { route: string; count: number }[]; total_page_views: number; active_users: number; guest_visits: number; registered_visits: number; }

export async function adminTraffic(range: AdminRange): Promise<{ ok: true; data: TrafficData } | { ok: false; error: string }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("admin_traffic", { p_from: range.from.toISOString(), p_to: range.to.toISOString(), p_tz: range.tz });
    if (error) return { ok: false, error: error.message };
    const raw = (data ?? {}) as Record<string, unknown>;
    return {
      ok: true,
      data: {
        per_day: ((raw.per_day ?? []) as TrafficDay[]).map((d) => ({ day: d.day, page_views: Number(d.page_views ?? 0), active_users: Number(d.active_users ?? 0), guest_visits: Number(d.guest_visits ?? 0), registered_visits: Number(d.registered_visits ?? 0) })),
        top_routes: ((raw.top_routes ?? []) as { route: string; count: number }[]).map((r) => ({ route: r.route, count: Number(r.count ?? 0) })),
        total_page_views: Number(raw.total_page_views ?? 0),
        active_users: Number(raw.active_users ?? 0),
        guest_visits: Number(raw.guest_visits ?? 0),
        registered_visits: Number(raw.registered_visits ?? 0),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal memuat traffic." };
  }
}

export interface FeatureUsage { by_event: { event_name: string; count: number; unique_users: number }[]; by_feature: { feature: string; count: number }[]; }

export async function adminFeatureUsage(range: AdminRange): Promise<{ ok: true; data: FeatureUsage } | { ok: false; error: string }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("admin_feature_usage", { p_from: range.from.toISOString(), p_to: range.to.toISOString() });
    if (error) return { ok: false, error: error.message };
    const raw = (data ?? {}) as Record<string, unknown>;
    return {
      ok: true,
      data: {
        by_event: ((raw.by_event ?? []) as { event_name: string; count: number; unique_users: number }[]).map((e) => ({ event_name: e.event_name, count: Number(e.count ?? 0), unique_users: Number(e.unique_users ?? 0) })),
        by_feature: ((raw.by_feature ?? []) as { feature: string; count: number }[]).map((f) => ({ feature: f.feature, count: Number(f.count ?? 0) })),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal memuat feature usage." };
  }
}
