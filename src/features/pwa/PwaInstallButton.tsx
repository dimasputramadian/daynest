"use client";

import { useState } from "react";
import { CheckCircle2, Download } from "lucide-react";
import { usePwaInstall } from "@/features/pwa/use-pwa-install";
import { INSTALL_GUIDE_COPY } from "@/features/pwa/pwa-install-context";

export function PwaInstallButton() {
  const { canPrompt, installed, state, guide, promptInstall } = usePwaInstall();
  const [note, setNote] = useState<string | null>(null);
  const copy = INSTALL_GUIDE_COPY[guide];

  async function onInstall() {
    setNote(null);
    const result = await promptInstall();
    if (result === "accepted") setNote("Ikuti konfirmasi dari browser untuk menyelesaikan instalasi.");
    else if (result === "dismissed") setNote("Instalasi dibatalkan. Kamu bisa mencobanya lagi kapan saja.");
  }

  if (installed || state === "installed") {
    return (
      <p className="mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
        <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
        Mode aplikasi.
      </p>
    );
  }

  return (
    <div className="mt-5">
      {canPrompt ? (
        <button
          type="button"
          onClick={onInstall}
          disabled={state === "prompting"}
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-border-strong/50 px-4 text-sm font-medium text-ink transition-colors hover:bg-muted disabled:opacity-60"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {state === "prompting" ? "Menyiapkan..." : "Instal Daynest"}
        </button>
      ) : (
        <details className="group">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-[10px] border border-border-strong/50 px-4 text-sm font-medium text-ink transition-colors hover:bg-muted">
            <Download className="h-4 w-4" aria-hidden="true" />
            Cara memasang Daynest
          </summary>
          <div className="mt-3 max-w-sm rounded-xl border border-border bg-surface px-4 py-3">
            <p className="text-sm font-medium text-ink">{copy.title}</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
              {copy.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </details>
      )}
      {note ? (
        <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
          {note}
        </p>
      ) : null}
    </div>
  );
}
