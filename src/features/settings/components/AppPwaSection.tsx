"use client";

import { Info, Smartphone, WifiOff } from "lucide-react";
import { PwaInstallCard } from "@/features/pwa/PwaInstallCard";
import { SettingsSection } from "@/features/settings/components/SettingsShared";

export function AppPwaSection({ version }: { version: string }) {
  return (
    <SettingsSection
      id="aplikasi"
      title="Aplikasi"
      description="Pasang Daynest di perangkatmu untuk membuka lebih cepat. Instalasi tidak mengubah akun atau data yang sudah ada."
    >
      <PwaInstallCard version={version} />

      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
            <Info className="h-3.5 w-3.5" aria-hidden="true" /> Versi aplikasi
          </p>
          <p className="mt-1 text-sm text-ink">{version}</p>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            Pembaruan ditawarkan lewat notifikasi saat tersedia, tanpa memuat ulang paksa.
          </p>
        </div>
        <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" /> Saat offline
          </p>
          <p className="mt-1 text-sm text-ink">Panduan offline terbatas</p>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            Data terbaru, task, jurnal, dan fokus memerlukan koneksi. Daynest tidak menyimpan data pribadi di cache publik.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-border bg-canvas/50 px-4 py-3 text-xs leading-5 text-muted-foreground">
        <Smartphone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          Di iPhone atau iPad, pemasangan dilakukan lewat menu Bagikan Safari. Jika browser belum mendukung, Daynest tetap bisa dipakai
          lewat tab biasa.
        </p>
      </div>
    </SettingsSection>
  );
}
