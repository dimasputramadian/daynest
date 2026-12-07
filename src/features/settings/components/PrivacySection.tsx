"use client";

import * as React from "react";
import Link from "next/link";
import { Download, FileJson, FileSpreadsheet, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingsSection } from "@/features/settings/components/SettingsShared";
import { DeleteAccountDialog, DeletionBlockedNote } from "@/features/settings/components/DeleteAccountDialog";

export function PrivacySection({
  appVersion,
  deletionConfigured,
}: {
  appVersion: string;
  deletionConfigured: boolean;
}) {
  return (
    <SettingsSection
      id="privasi"
      title="Privasi & Data"
      description="Kamu memegang kendali atas datamu. Unduh salinan kapan saja, atau pelajari bagaimana Daynest menangani data."
    >
      <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
        <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
          <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" /> Data milikmu tetap pribadi
        </p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Task, jurnal, brain dump, dan riwayat fokus hanya dapat dibaca oleh pemilik akun lewat aturan akses database. Admin hanya melihat
          data agregat dan feedback yang dikirim secara eksplisit. Analytics tidak memuat isi task atau jurnal.
        </p>
      </div>

      <div>
        <p className="text-sm font-medium text-ink">Ekspor data</p>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
          Unduh salinan data akunmu. File dibuat langsung dari sesi akunmu dan tidak disimpan di server.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href="/api/account/export" download>
              <FileJson className="h-4 w-4" aria-hidden="true" /> JSON lengkap
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="/api/account/export/csv?type=tasks" download>
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> CSV task
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="/api/account/export/csv?type=focus" download>
              <Download className="h-4 w-4" aria-hidden="true" /> CSV fokus
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="/api/account/export/csv?type=journal" download>
              <Download className="h-4 w-4" aria-hidden="true" /> CSV jurnal
            </a>
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Ekspor memuat data akunmu saja. Jangan bagikan file ini ke tempat publik.</p>
      </div>

      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Analytics
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Daynest mencatat peristiwa penggunaan tanpa isi pribadi: halaman dibuka, fitur dipakai, task dibuat atau selesai, sesi fokus,
            dan instalasi aplikasi. Tidak ada isi task, jurnal, atau pesan feedback.
          </p>
        </div>
        <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Dokumen
          </p>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link href="/privacy" className="text-primary underline-offset-4 hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-primary underline-offset-4 hover:underline">
              Terms of Service
            </Link>
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Dokumen legal masih dalam peninjauan sebelum rilis produksi.</p>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        {deletionConfigured ? <DeleteAccountDialog /> : <DeletionBlockedNote appVersion={appVersion} />}
      </div>
    </SettingsSection>
  );
}
