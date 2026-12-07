"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { PushAccountIsolation } from "@/features/notifications/PushAccountIsolation";

function hasUnsavedWork(): boolean {
  // Journal editor / focus session set these flags while interruption would be harmful.
  try {
    const d = document.documentElement.dataset;
    return d.daynestUnsaved === "1" || d.daynestFocusActive === "1";
  } catch {
    return false;
  }
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [offline, setOffline] = useState<boolean>(false);
  const userRequestedUpdateRef = useRef(false);

  // Register SW only in production to avoid HMR/build-stale issues in dev.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      if (!userRequestedUpdateRef.current) return; // only reload after explicit user action
      if (hasUnsavedWork()) return; // never force reload over unsaved work
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        // If an update is already waiting, surface it (but never auto-activate).
        if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const sw = reg.installing;
          if (!sw) return;
          sw.addEventListener("statechange", () => {
            if (sw.state === "installed" && navigator.serviceWorker.controller) {
              setWaiting(sw);
            }
          });
        });
      } catch {
        // SW registration failure must never break the app.
      }
    };
    void register();

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  // Prompt user for update; never force-reload while focus/journal unsaved.
  useEffect(() => {
    if (!waiting) return;
    const id = "pwa-update";
    const apply = () => {
      if (hasUnsavedWork()) {
        toast.info("Simpan perubahan dulu sebelum memuat versi baru.", { id });
        return;
      }
      userRequestedUpdateRef.current = true;
      waiting.postMessage({ type: "SKIP_WAITING" });
    };
    toast("Versi baru tersedia.", {
      id,
      duration: Infinity,
      action: { label: "Muat ulang", onClick: apply },
      cancel: { label: "Nanti", onClick: () => undefined },
      description: "Muat ulang saat kamu siap agar pembaruan diterapkan.",
    });
  }, [waiting]);

  // Connection status feedback (truthful; no storage claims).
  useEffect(() => {
    const set = () => setOffline(!navigator.onLine);
    set();
    const onOffline = () => { setOffline(true); toast.warning("Koneksi terputus. Beberapa hal mungkin belum bisa dimuat.", { id: "net-offline" }); };
    const onOnline = () => { setOffline(false); toast.success("Koneksi kembali. Kamu bisa melanjutkan.", { id: "net-online" }); };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return (
    <>
      <PushAccountIsolation />
      {offline ? (
        <div className="sticky top-0 z-[60] border-b border-[#e2d0a8] bg-[#f4ead3] px-4 py-2 text-center text-xs text-[#7c5f28] dark:border-[#5e5230] dark:bg-[#3a3322] dark:text-[#e4c98c]" role="status" aria-live="polite">
          Koneksi sedang terputus. Tenang, coba sambungkan kembali untuk melanjutkan.
        </div>
      ) : null}
      {children}
    </>
  );
}
