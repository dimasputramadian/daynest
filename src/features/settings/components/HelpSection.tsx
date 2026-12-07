"use client";

import Link from "next/link";
import { BookOpen, LifeBuoy, MessageSquareText, Sprout } from "lucide-react";
import { SettingsSection } from "@/features/settings/components/SettingsShared";

const GUIDES = [
  { href: "/today", label: "Today", description: "Rencanakan hari dan pilih satu prioritas." },
  { href: "/tasks", label: "Tasks", description: "Kelola task, kategori, dan matrix prioritas." },
  { href: "/focus", label: "Focus", description: "Mulai Pomodoro, custom timer, atau stopwatch." },
  { href: "/journal", label: "Journal", description: "Tulis jurnal, brain dump, dan refleksi." },
  { href: "/breathe", label: "Breathe", description: "Latihan napas singkat dengan panduan." },
];

export function HelpSection({ appVersion }: { appVersion: string }) {
  return (
    <SettingsSection
      id="bantuan"
      title="Bantuan & Info"
      description="Panduan singkat, tempat melapor, dan informasi aplikasi."
    >
      <div>
        <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
          <BookOpen className="h-4 w-4" aria-hidden="true" /> Panduan singkat
        </p>
        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {GUIDES.map((guide) => (
            <li key={guide.href}>
              <Link
                href={guide.href}
                className="block rounded-lg border border-border bg-canvas/40 px-3 py-2 text-sm text-ink transition-colors hover:bg-muted"
              >
                <span className="font-medium">{guide.label}</span>
                <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{guide.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
            <MessageSquareText className="h-4 w-4" aria-hidden="true" /> Feedback & laporan
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Temukan bug atau punya saran? Kirim lewat halaman Feedback agar tercatat dan bisa ditinjau.
          </p>
          <Link href="/feedback" className="mt-2 inline-block text-sm text-primary underline-offset-4 hover:underline">
            Buka Feedback
          </Link>
        </div>
        <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
            <LifeBuoy className="h-4 w-4" aria-hidden="true" /> Dukungan
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Untuk kendala akun, gunakan halaman Feedback. Kanal email dukungan resmi belum tersedia, jadi kami tidak mencantumkan alamat
            yang belum terverifikasi.
          </p>
          <Link href="/support" className="mt-2 inline-block text-sm text-primary underline-offset-4 hover:underline">
            Halaman Support
          </Link>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <div className="flex items-start gap-2">
          <Sprout className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-ink">Tentang Daynest</p>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
              Ruang tenang untuk merencanakan hari, menjaga fokus, dan berhenti tanpa rasa bersalah. Versi {appVersion}.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Plan your day. Find your peace.</p>
          </div>
        </div>
      </div>
    </SettingsSection>
  );
}
