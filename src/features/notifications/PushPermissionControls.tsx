"use client";

import * as React from "react";
import { BellRing, BellOff } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  disablePushNotifications,
  enablePushNotifications,
  notificationPermission,
  pushSubscribed,
  pushSupported,
  vapidPublicKeyConfigured,
  type PushPermissionState,
} from "@/features/notifications/push-client";

function permissionCopy(permission: PushPermissionState): { label: string; tone: string } {
  switch (permission) {
    case "granted":
      return { label: "Izin diberikan", tone: "text-[#354839] dark:text-[#b3c4a1]" };
    case "denied":
      return { label: "Izin diblokir di browser", tone: "text-destructive" };
    case "unsupported":
      return { label: "Browser tidak mendukung", tone: "text-muted-foreground" };
    default:
      return { label: "Izin belum diminta", tone: "text-muted-foreground" };
  }
}

/**
 * Permission + device subscription controls. Sits alongside server-side toggles;
 * nothing here can turn notifications on without explicit user permission.
 */
export function PushPermissionControls() {
  // Client-only values start false for hydration; `refresh` syncs after mount.
  const [mounted, setMounted] = React.useState(false);
  const supported = mounted && pushSupported();
  const keyReady = mounted && vapidPublicKeyConfigured();
  const [permission, setPermission] = React.useState<PushPermissionState>("unsupported");
  const [subscribed, setSubscribed] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [testMessage, setTestMessage] = React.useState("");

  const refresh = React.useCallback(async () => {
    setMounted(true);
    setPermission(notificationPermission());
    setSubscribed(await pushSubscribed());
  }, []);

  React.useEffect(() => {
    // Sync external browser push state on mount; setState happens async inside.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const copy = permissionCopy(permission);
  const canEnable = supported && keyReady && permission !== "denied";

  const enable = async () => {
    if (pending) return;
    setPending(true);
    try {
      const result = await enablePushNotifications();
      if (result.ok) toast.success("Notifikasi diaktifkan di perangkat ini.");
      else toast.info(result.message ?? "Notifikasi belum dapat diaktifkan.");
    } finally {
      setPending(false);
      await refresh();
    }
  };

  const disable = async () => {
    if (pending) return;
    setPending(true);
    try {
      const result = await disablePushNotifications();
      if (result.ok) toast.success("Notifikasi dinonaktifkan di perangkat ini.");
      else toast.info(result.message ?? "Gagal menonaktifkan notifikasi.");
    } finally {
      setPending(false);
      await refresh();
    }
  };

  const sendTest = async () => {
    if (testing || !subscribed) return;
    setTesting(true);
    setTestMessage("");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) throw new Error("subscription_missing");
      const response = await fetch("/api/notifications/test", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (response.ok && result.ok) {
        setTestMessage("Diterima layanan push. Periksa notifikasi perangkat.");
      } else if (response.status === 429) {
        setTestMessage("Tunggu beberapa menit sebelum mencoba lagi.");
      } else if (response.status === 404 || response.status === 410) {
        setTestMessage("Langganan perangkat tidak valid. Sambungkan ulang notifikasi.");
      } else {
        setTestMessage(`Pengiriman gagal${result.error ? ` (${result.error})` : ""}. Coba lagi.`);
      }
    } catch {
      setTestMessage("Tidak dapat mengirim notifikasi percobaan. Periksa koneksi.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">Izin perangkat</p>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            Kirim notifikasi ke perangkat ini. Izin browser tetap kamu kendalikan; toggle di bawah hanya memilih jenis pengingat.
          </p>
          <p className={cn("mt-1.5 text-xs font-medium", copy.tone)}>
            {copy.label}
            {subscribed ? " · perangkat terhubung" : supported ? " · perangkat belum terhubung" : ""}
          </p>
          {!keyReady ? <p className="mt-1 text-xs text-muted-foreground">Konfigurasi VAPID belum lengkap di server.</p> : null}
          {supported && permission === "denied" ? (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Buka pengaturan situs di browser untuk mengizinkan notifikasi, lalu kembali ke halaman ini.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => void enable()} disabled={pending || !canEnable}>
            <BellRing className="h-4 w-4" aria-hidden="true" />
            {pending ? "Memproses..." : subscribed ? "Sambungkan ulang" : "Aktifkan notifikasi"}
          </Button>
          {subscribed ? (
            <Button type="button" variant="outline" size="sm" onClick={() => void disable()} disabled={pending || !supported}>
              <BellOff className="h-4 w-4" aria-hidden="true" />
              Nonaktifkan di perangkat ini
            </Button>
          ) : null}
        </div>
        <div className="w-full border-t border-border pt-3">
          <Button type="button" variant="outline" size="sm" disabled={!subscribed || pending || testing}
            onClick={() => void sendTest()}>
            {testing ? "Mengirim..." : "Kirim notifikasi percobaan"}
          </Button>
          {testMessage ? <p role="status" className="mt-2 text-xs text-muted-foreground">{testMessage}</p> : null}
        </div>
      </div>
    </div>
  );
}
