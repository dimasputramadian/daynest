import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "Offline",
  description: "Koneksi sedang terputus.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-6 py-16 text-ink">
      <div className="w-full max-w-md rounded-[24px] border border-border bg-surface p-8 text-center shadow-[0_1px_0_rgba(41,47,41,0.04)]">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#e7ecdf] text-[#354839] dark:bg-[#3a4a3c] dark:text-[#b3c4a1]">
          <WifiOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-accent">Koneksi terputus</p>
        <h1 className="mt-3 font-serif text-3xl tracking-tight text-ink">Kamu sedang offline</h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          Koneksi sedang terputus. Tenang, coba sambungkan kembali untuk melanjutkan.
        </p>
        <p className="mt-2 text-xs leading-6 text-muted-foreground">
          Halaman pribadi tidak ditampilkan saat offline agar datamu tetap aman.
        </p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Coba lagi
          </Link>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            Saat koneksi kembali, muat ulang halaman ini.
          </p>
        </div>
      </div>
    </main>
  );
}
