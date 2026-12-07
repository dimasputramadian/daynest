import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";

/**
 * Server-ONLY service-role client. Used ONLY for privacy-safe analytics ingestion
 * (the validated /api/analytics endpoint + server-side recordAnalyticsEvent).
 * NEVER imported into browser code; service key read from server env; never logged.
 */
export function createAnalyticsServiceClient(): SupabaseClient {
  const env = getPublicEnv();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY tidak dikonfigurasi.");
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
