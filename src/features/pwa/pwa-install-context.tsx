"use client";

import * as React from "react";
import { toast } from "sonner";
import { trackEvent } from "@/features/analytics/track";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallState = "idle" | "prompting" | "accepted" | "dismissed" | "installed" | "unavailable";
export type InstallGuide = "chrome-desktop" | "edge-desktop" | "chrome-android" | "safari-ios" | "unsupported";

export type PwaInstallContextValue = {
  canPrompt: boolean;
  showIosGuide: boolean;
  installed: boolean;
  ios: boolean;
  state: InstallState;
  guide: InstallGuide;
  promptInstall: () => Promise<"accepted" | "dismissed" | "installed" | "unavailable">;
};

const PwaInstallContext = React.createContext<PwaInstallContextValue | null>(null);

export function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

export function isIosDevice(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent.toLowerCase();
  return /iphone|ipad|ipod/.test(ua) || (ua.includes("mac") && "ontouchend" in document);
}

/**
 * Pure helper so browser-specific guidance is testable without a browser.
 * Installed apps do not need a guide.
 */
export function detectInstallGuide(userAgent: string, isIos: boolean, standalone: boolean): InstallGuide {
  if (standalone) return "unsupported";
  const ua = userAgent.toLowerCase();
  if (isIos) return "safari-ios";
  if (ua.includes("edg/")) return "edge-desktop";
  if (ua.includes("android")) return "chrome-android";
  if (ua.includes("chrome") && !ua.includes("opr/") && !ua.includes("brave")) return "chrome-desktop";
  return "unsupported";
}

export const INSTALL_GUIDE_COPY: Record<InstallGuide, { title: string; steps: string[]; note?: string }> = {
  "chrome-desktop": {
    title: "Chrome di desktop",
    steps: [
      "Buka menu tiga titik di kanan atas Chrome.",
      "Pilih “Instal Daynest” atau “Simpan dan bagikan › Instal halaman”.",
      "Konfirmasi dengan menekan Instal.",
    ],
  },
  "edge-desktop": {
    title: "Microsoft Edge di desktop",
    steps: [
      "Buka menu tiga titik di kanan atas Edge.",
      "Pilih “Aplikasi” lalu “Instal situs ini sebagai aplikasi”.",
      "Beri nama bila perlu, lalu tekan Instal.",
    ],
  },
  "chrome-android": {
    title: "Chrome di Android",
    steps: [
      "Buka menu tiga titik di kanan atas Chrome.",
      "Pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.",
      "Konfirmasi dengan menekan Instal atau Tambah.",
    ],
  },
  "safari-ios": {
    title: "Safari di iPhone atau iPad",
    steps: [
      "Ketuk tombol Bagikan di bilah Safari.",
      "Pilih “Tambah ke Layar Utama”.",
      "Ketuk Tambah untuk menyelesaikan.",
    ],
    note: "Pemasangan dari iPhone/iPad dilakukan lewat menu Bagikan Safari.",
  },
  unsupported: {
    title: "Browser ini belum mendukung pemasangan",
    steps: [
      "Coba Chrome atau Edge di desktop, atau Safari di iPhone/iPad.",
      "Kamu tetap bisa memakai Daynest lewat tab browser seperti biasa.",
    ],
  },
};

export function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const [deferred, setDeferred] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = React.useState(false);
  const [ios, setIos] = React.useState(false);
  const [state, setState] = React.useState<InstallState>("idle");
  const [guide, setGuide] = React.useState<InstallGuide>("unsupported");

  React.useEffect(() => {
    const syncEnvironment = () => {
      const standalone = isStandaloneMode();
      const iosDevice = isIosDevice();
      setInstalled(standalone);
      setIos(iosDevice);
      setGuide(detectInstallGuide(window.navigator.userAgent, iosDevice, standalone));
      if (standalone) setState("installed");
    };

    syncEnvironment();

    const mq = window.matchMedia("(display-mode: standalone)");
    const onChange = () => syncEnvironment();
    mq.addEventListener?.("change", onChange);

    const onBefore = (event: Event) => {
      // Suppress the browser mini-infobar; Daynest shows its own explicit entry point.
      event.preventDefault();
      if (isStandaloneMode()) return;
      setDeferred(event as BeforeInstallPromptEvent);
      setState("idle");
    };

    const onInstalled = () => {
      // Real install confirmation from the browser. Only now may we report success.
      setInstalled(true);
      setDeferred(null);
      setState("installed");
      setGuide("unsupported");
      toast.success("Daynest berhasil dipasang.");
      trackEvent("pwa_install_completed", {
        id: "pwa_install",
        route: window.location.pathname,
        feature: "pwa",
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") syncEnvironment();
    };

    window.addEventListener("beforeinstallprompt", onBefore);
    window.addEventListener("appinstalled", onInstalled);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mq.removeEventListener?.("change", onChange);
      window.removeEventListener("beforeinstallprompt", onBefore);
      window.removeEventListener("appinstalled", onInstalled);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const promptInstall = React.useCallback(async () => {
    if (installed || isStandaloneMode()) {
      setState("installed");
      return "installed" as const;
    }
    if (!deferred) {
      setState("unavailable");
      return "unavailable" as const;
    }

    setState("prompting");
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      setDeferred(null);
      if (choice.outcome === "accepted") {
        // Wait for the real `appinstalled` event before claiming success.
        setState("accepted");
        return "accepted" as const;
      }
      setState("dismissed");
      return "dismissed" as const;
    } catch {
      setState("unavailable");
      return "unavailable" as const;
    }
  }, [deferred, installed]);

  const value = React.useMemo<PwaInstallContextValue>(
    () => ({
      canPrompt: !installed && deferred !== null,
      showIosGuide: !installed && deferred === null && ios,
      installed,
      ios,
      state,
      guide,
      promptInstall,
    }),
    [deferred, guide, installed, ios, promptInstall, state],
  );

  return <PwaInstallContext.Provider value={value}>{children}</PwaInstallContext.Provider>;
}

export function usePwaInstall(): PwaInstallContextValue {
  const context = React.useContext(PwaInstallContext);
  if (!context) throw new Error("usePwaInstall must be used within PwaInstallProvider");
  return context;
}
