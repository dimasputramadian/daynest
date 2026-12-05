import type { ReactNode } from "react";
import Link from "next/link";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-canvas px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-6xl overflow-hidden rounded-[20px] border border-border bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-14">
          <Link href="/" className="inline-flex w-fit items-center gap-2 text-sm font-medium text-muted-foreground hover:text-ink">
            <span aria-hidden="true">←</span> Kembali ke beranda
          </Link>
          <div className="mt-10 max-w-md">
            <Link href="/" className="font-serif text-2xl tracking-tight text-[#354839] dark:text-[#b3c4a1]">
              daynest
            </Link>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Ruang kerja yang tenang</p>
            <h1 className="mt-3 font-serif text-4xl leading-[1.1] tracking-tight text-ink sm:text-5xl">{title}</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">{description}</p>
            <div className="mt-8">{children}</div>
            {footer ? <div className="mt-6 text-sm text-muted-foreground">{footer}</div> : null}
          </div>
        </div>

        <div className="relative hidden border-l border-border bg-[#e7ecdf] px-10 py-12 text-[#243128] dark:bg-[#243128] dark:text-[#eceae0] lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_1px_1px,#8b9d77_1px,transparent_0)] [background-size:28px_28px]" aria-hidden="true" />
          <div className="relative">
            <div className="inline-flex items-center gap-3">
              <NestMark className="h-10 w-10" />
              <span className="font-serif text-3xl tracking-tight">daynest</span>
            </div>
            <p className="mt-16 max-w-sm font-serif text-4xl leading-tight tracking-tight">
              Satu hal pada satu waktu sudah cukup.
            </p>
            <p className="mt-5 max-w-sm text-base leading-7 text-[#3f5745] dark:text-[#c3cbbf]">
              Rencanakan hari, kerjakan dengan fokus, lalu beri ruang untuk berhenti tanpa rasa bersalah.
            </p>
          </div>
          <div className="relative flex items-end justify-between gap-6">
            <div className="max-w-xs text-sm leading-6 text-[#4f6b55] dark:text-[#a6b0a3]">
              Data pribadi kamu tetap milik kamu. Admin tidak memiliki akses ke task atau jurnal pribadi.
            </div>
            <LeafIllustration className="h-40 w-40 shrink-0 text-[#5e6e4f] dark:text-[#93a57e]" />
          </div>
        </div>
      </div>
    </main>
  );
}

function NestMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M14 30c8 8 28 8 36 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M10 38c10 10 34 10 44 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18 22c7 6 21 6 28 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="32" cy="34" r="4.5" fill="#e6d5a9" />
    </svg>
  );
}

function LeafIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 160" fill="none" className={className} aria-hidden="true">
      <path d="M24 118c28-10 49-28 67-56 9 24 24 40 45 48-16 14-44 22-72 16-16-3-29-6-40-8Z" fill="currentColor" fillOpacity="0.12" />
      <path d="M30 116c30-10 52-30 70-62" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M54 92c8 1 16-1 25-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M70 74c2 9 1 18-3 28" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M86 56c8 2 16 1 24-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M102 52c2 9 2 18-1 28" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
