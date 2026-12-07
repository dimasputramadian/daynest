"use client";

import { useState } from "react";
import { CheckCircle2, Download, Smartphone, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePwaInstall } from "@/features/pwa/use-pwa-install";
import { INSTALL_GUIDE_COPY } from "@/features/pwa/pwa-install-context";

export function PwaInstallCard({ version }: { version?: string }) {
  const { canPrompt, installed, state, guide, promptInstall } = usePwaInstall();
  const [note, setNote] = useState<string | null>(null);
  const copy = INSTALL_GUIDE_COPY[guide];

  async function onInstall() {
    setNote(null);
    const result = await promptInstall();
    if (result === "accepted") {
      setNote("Permintaan instalasi dikirim. Selesaikan konfirmasi dari browser.");
    } else if (result === "dismissed") {
      setNote("Instalasi dibatalkan. Kamu bisa mencobanya lagi kapan saja.");
    } else if (result === "unavailable") {
      setNote("Prompt instalasi belum tersedia. Gunakan panduan di bawah.");
    }
  }

  if (installed || state === "installed") {
    return (
      <div className="rounded-xl border border-border bg-surface p-5" aria-live="polite">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink">Daynest berjalan dalam mode aplikasi</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Kamu membuka Daynest sebagai aplikasi terpasang. Pintasan ada di layar utama atau menu aplikasi perangkatmu.
            </p>
            {version ? <p className="mt-2 text-xs text-muted-foreground">Versi {version}</p> : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="flex items-start gap-3">
        <Smartphone className="mt-0.5 h-5 w-5 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink">Instal Daynest</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Buka Daynest lebih cepat dari layar utama. Data pribadimu tetap memakai akun dan koneksi yang sama.
          </p>

          {canPrompt ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button type="button" onClick={onInstall} disabled={state === "prompting"}>
                <Download className="h-4 w-4" aria-hidden="true" />
                {state === "prompting" ? "Menyiapkan..." : "Instal Daynest"}
              </Button>
            </div>
          ) : (
            <div className="mt-3 rounded-lg border border-border bg-canvas/60 px-4 py-3">
              <p className="text-sm font-medium text-ink">{copy.title}</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
                {copy.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {copy.note ? <p className="mt-2 text-xs text-muted-foreground">{copy.note}</p> : null}
            </div>
          )}

          {note ? (
            <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
              {note}
            </p>
          ) : null}

          <div className="mt-4 space-y-1 text-xs leading-5 text-muted-foreground">
            <p>Butuh koneksi internet untuk memuat data terbaru. Halaman offline hanya menampilkan panduan singkat.</p>
            {version ? <p>Versi aplikasi {version}.</p> : null}
            <p className="inline-flex items-center gap-1">
              <ExternalLink className="h-3 w-3" aria-hidden="true" /> Pembaruan akan ditawarkan saat tersedia.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
