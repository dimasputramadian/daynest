// Server-only usage; no `server-only` import so it stays unit-testable. Never sent to browser.
import { createHmac } from "node:crypto";

export const GUEST_ANALYTICS_HMAC_SECRET_ENV = "ANALYTICS_HMAC_SECRET";

/** Stable lowercase 64-hex HMAC of a server identity for guest rate limiting. Never raw IP. */
export function guestRateKey(identity: string): string {
  const secret = process.env[GUEST_ANALYTICS_HMAC_SECRET_ENV] ?? "";
  return createHmac("sha256", secret).update(identity).digest("hex"); // 64 hex
}
