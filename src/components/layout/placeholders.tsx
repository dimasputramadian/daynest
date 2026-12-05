import Link from "next/link";
import type { ReactNode } from "react";

export function PhasePlaceholder({
  eyebrow,
  title,
  description,
  backHref = "/today",
  backLabel = "Kembali ke Today",
}: {
  eyebrow: string;
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">{eyebrow}</p>
      <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink">{title}</h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">{description}</p>
      <div className="mt-8 rounded-xl border border-border bg-surface p-6">
        <p className="text-sm font-medium text-ink">Belum tersedia di Phase 1</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Halaman ini sengaja disiapkan agar navigasi tidak kosong, tetapi fiturnya belum diimplementasikan.</p>
        <Link href={backHref} className="mt-4 inline-flex text-sm font-medium text-[#354839] underline underline-offset-4 dark:text-[#b3c4a1]">
          {backLabel}
        </Link>
      </div>
    </div>
  );
}

export function PublicPlaceholder({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <main className="min-h-screen bg-canvas px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="font-serif text-2xl tracking-tight text-[#354839] dark:text-[#b3c4a1]">daynest</Link>
        <h1 className="mt-10 font-serif text-4xl tracking-tight text-ink sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{description}</p>
        {children ? <div className="mt-8">{children}</div> : null}
        <div className="mt-10">
          <Link href="/" className="text-sm font-medium text-[#354839] underline underline-offset-4 dark:text-[#b3c4a1]">Kembali ke beranda</Link>
        </div>
      </div>
    </main>
  );
}
