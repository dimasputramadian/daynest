"use client";

import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Download } from "lucide-react";
import { usePwaInstall } from "@/features/pwa/use-pwa-install";

/**
 * A single install entry reinforces the same provider state used by the landing
 * page and Settings. Never shows a dead button: when the native prompt is not
 * available it links to the browser-specific guide in Settings.
 */
export function PwaInstallMenuItem({ onNavigate, menuItem = false }: { onNavigate?: () => void; menuItem?: boolean }) {
  const { canPrompt, installed, state, promptInstall } = usePwaInstall();
  const role = menuItem ? "menuitem" : undefined;

  if (installed || state === "installed") {
    return (
      <div className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground" role={role} aria-disabled="true">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        Mode aplikasi
      </div>
    );
  }

  if (!canPrompt) {
    return (
      <Link
        href="/settings#aplikasi"
        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-ink"
        role={role}
        onClick={onNavigate}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Cara memasang aplikasi
      </Link>
    );
  }

  async function onInstall() {
    const result = await promptInstall();
    if (result === "accepted") toast.info("Ikuti konfirmasi dari browser untuk menyelesaikan instalasi.");
    else if (result === "dismissed") toast.info("Instalasi dibatalkan. Kamu bisa mencobanya lagi kapan saja.");
    else if (result === "unavailable") toast.error("Prompt instalasi belum tersedia di browser ini.");
    onNavigate?.();
  }

  return (
    <button
      type="button"
      onClick={() => void onInstall()}
      disabled={state === "prompting"}
      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-ink disabled:opacity-60"
      role={role}
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      {state === "prompting" ? "Menyiapkan..." : "Instal aplikasi"}
    </button>
  );
}
