import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv, hasPublicEnv } from "@/lib/env";

/**
 * Server-ONLY admin client for account deletion. Service-role key never reaches
 * browser code, logs, commits, or messages. Returns null when not configured so
 * callers can report a blocker instead of implementing insecure deletion.
 */
export function createAdminClient(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  const env = getPublicEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function accountDeletionConfigured(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && hasPublicEnv());
}
