// Browser Web Push client (Daynest v1.1). No secrets; VAPID public key only.
// Everything degrades gracefully: unsupported browsers / denied permission /
// missing VAPID key / push service errors never break the app.

export type PushPermissionState = NotificationPermission | "unsupported";

export type PushResult =
  | { ok: true }
  | { ok: false; reason: "unsupported" | "denied" | "not_configured" | "error"; message?: string };

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext === true &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function notificationPermission(): PushPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export function vapidPublicKeyConfigured(): boolean {
  return Boolean((process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim());
}

async function getRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing && registrationUsesDaynestWorker(existing)) return existing;
  // PwaProvider registers in production; register explicitly if absent.
  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  return registration;
}

function registrationUsesDaynestWorker(registration: ServiceWorkerRegistration): boolean {
  const worker = registration.active ?? registration.waiting ?? registration.installing;
  if (!worker) return false;
  try { return new URL(worker.scriptURL).pathname === "/sw.js"; } catch { return false; }
}

async function applicationServerKeyMatches(subscription: PushSubscription, expected: string): Promise<boolean> {
  const actual = subscription.options.applicationServerKey;
  if (!expected || !actual) return false;
  const expectedBytes = urlBase64ToUint8Array(expected);
  const actualBytes = new Uint8Array(actual);
  return expectedBytes.length === actualBytes.length && expectedBytes.every((byte, i) => byte === actualBytes[i]);
}

export async function pushSubscribed(): Promise<boolean> {
  if (!pushSupported()) return false;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    if (!registration || !registrationUsesDaynestWorker(registration)) return false;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return false;
    const expected = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim();
    if (!(await applicationServerKeyMatches(subscription, expected))) return false;
    const response = await fetch("/api/notifications/subscription-status", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    });
    if (!response.ok) return false;
    const status = await response.json() as { connected?: boolean };
    return status.connected === true;
  } catch {
    return false;
  }
}

/** Request permission (if needed), subscribe via PushManager, persist server-side. */
export async function enablePushNotifications(): Promise<PushResult> {
  if (!pushSupported()) return { ok: false, reason: "unsupported", message: "Browser ini tidak mendukung notifikasi push." };

  const vapidPublicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim();
  if (!vapidPublicKey) return { ok: false, reason: "not_configured", message: "Notifikasi belum dikonfigurasi." };

  let permission: NotificationPermission;
  try {
    permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  } catch {
    return { ok: false, reason: "error", message: "Gagal meminta izin notifikasi." };
  }
  if (permission !== "granted") return { ok: false, reason: "denied", message: "Izin notifikasi tidak diberikan." };

  try {
    const registration = await getRegistration();
    // `navigator.serviceWorker.ready` resolves once an active SW controls scope.
    await navigator.serviceWorker.ready;

    const existingSubscription = await registration.pushManager.getSubscription();
    let createdNew = existingSubscription === null;
    let subscription = existingSubscription;
    if (subscription && !(await applicationServerKeyMatches(subscription, vapidPublicKey))) {
      await subscription.unsubscribe();
      subscription = null;
      createdNew = true;
    }
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
      });
    }

    const response = await fetch("/api/notifications/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subscription: subscription.toJSON() }),
    });
    if (!response.ok) {
      // Roll back a freshly created browser subscription if the server refused;
      // pre-existing subscriptions stay untouched.
      if (createdNew) {
        try {
          await subscription.unsubscribe();
        } catch {
          /* nothing to roll back */
        }
      }
      let serverError = "";
      try {
        const body = (await response.clone().json()) as { error?: string };
        serverError = typeof body.error === "string" ? body.error : "";
      } catch {
        /* ignore */
      }
      return {
        ok: false,
        reason: "error",
        message:
          serverError === "endpoint_in_use"
            ? "Perangkat ini sudah terhubung ke akun lain. Nonaktifkan notifikasi di akun itu dulu."
            : serverError === "not_configured"
              ? "Notifikasi belum dikonfigurasi."
              : "Gagal menyimpan langganan notifikasi.",
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "error", message: "Gagal mengaktifkan notifikasi. Coba lagi." };
  }
}

/** Remove only this browser's push registration; does not call server. */
export async function unsubscribeBrowserPushOnly(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = registration ? await registration.pushManager.getSubscription() : null;
    if (subscription) await subscription.unsubscribe();
  } catch {
    /* never break logout / account switching */
  }
}

/** Remove server record + browser subscription for this device. */
export async function disablePushNotifications(): Promise<PushResult> {
  if (!pushSupported()) return { ok: false, reason: "unsupported" };

  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = registration ? await registration.pushManager.getSubscription() : null;

    if (subscription) {
      const endpoint = subscription.endpoint;
      // Server first; then local. Either failure still stops future pushes.
      try {
        await fetch("/api/notifications/subscribe", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ endpoint }),
        });
      } catch {
        /* still try to unsubscribe locally */
      }
      try {
        await subscription.unsubscribe();
      } catch {
        /* server record already removed */
      }
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "error", message: "Gagal menonaktifkan notifikasi. Coba lagi." };
  }
}
