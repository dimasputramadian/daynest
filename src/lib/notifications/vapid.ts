// VAPID + web-push configuration. Server-only. Secrets never reach the client.
// Private key + subject are read from server env; the public key is safe to expose.

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

/** Public key for browser `pushManager.subscribe`. Not secret. */
export function vapidPublicKey(): string | null {
  const key =
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ||
    process.env.VAPID_PUBLIC_KEY?.trim() ||
    "";
  return key.length > 0 ? key : null;
}

export function vapidConfig(): VapidConfig | null {
  const publicKey = vapidPublicKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() || "";
  const subject = process.env.VAPID_SUBJECT?.trim() || "";
  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

export function pushConfigured(): boolean {
  return vapidConfig() !== null;
}

export function cronSecret(): string | null {
  const secret = process.env.NOTIFICATION_CRON_SECRET?.trim() || "";
  return secret.length > 0 ? secret : null;
}
