import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Leaf, ArrowRight, CheckCircle2, Clock, NotebookPen, Wind } from "lucide-react";

export const metadata: Metadata = {
  title: "Daynest — Plan your day. Find your peace.",
  description: "Ruang tenang untuk merencanakan hari, menjaga fokus, dan berhenti tanpa rasa bersalah.",
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2 font-serif text-2xl tracking-tight text-[#354839] dark:text-[#b3c4a1]">
          <NestMark className="h-7 w-7" />
          <span>daynest</span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link href="/focus" className="hover:text-ink">Focus</Link>
          <Link href="/breathe" className="hover:text-ink">Breathe</Link>
          <Link href="/support" className="hover:text-ink">Support</Link>
          <Link href="/login" className="hover:text-ink">Masuk</Link>
          <Link href="/register" className="inline-flex h-10 items-center rounded-[10px] bg-primary px-4 font-medium text-primary-foreground hover:opacity-95">
            Mulai
          </Link>
        </nav>
        <div className="flex items-center gap-3 md:hidden">
          <Link href="/login" className="text-sm font-medium text-muted-foreground">Masuk</Link>
          <Link href="/register" className="inline-flex h-10 items-center rounded-[10px] bg-primary px-4 text-sm font-medium text-primary-foreground">Mulai</Link>
        </div>
      </header>

      <main>
        <section className="relative mx-auto grid w-full max-w-6xl gap-10 overflow-hidden rounded-[24px] px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:pb-24 lg:pt-14">
          <Image
            src="/images/landing-hero.webp"
            alt=""
            fill
            aria-hidden="true"
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 1152px"
            priority
          />
          <div className="absolute inset-0 bg-canvas/70 dark:bg-canvas/80" aria-hidden="true" />
          <div className="relative z-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5e6e4f] dark:text-[#93a57e]">Mindful productivity</p>
            <h1 className="mt-5 font-serif text-5xl leading-[0.98] tracking-tight text-ink sm:text-6xl lg:text-7xl">
              Plan your day.
              <span className="block text-[#5e6e4f] dark:text-[#b3c4a1]">Find your peace.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
              Ruang tenang untuk merencanakan hari, mengerjakan satu hal, dan berhenti tanpa rasa bersalah.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="inline-flex h-12 items-center justify-center rounded-[10px] bg-primary px-6 text-sm font-medium text-primary-foreground">
                Mulai dengan tenang
              </Link>
              <Link href="/focus" className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] border border-[#8c8878]/50 bg-transparent px-6 text-sm font-medium text-ink hover:bg-muted">
                Coba Focus Timer <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">Gratis. Tanpa skor produktivitas. Data pribadimu tetap milikmu.</p>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-lg lg:mx-0 lg:justify-self-end">
            <div className="absolute -left-4 top-8 h-24 w-24 rounded-full bg-[#e6d5a9]/50 blur-2xl dark:bg-[#8b9d77]/10" aria-hidden="true" />
            <div className="relative rounded-[24px] border border-border bg-surface p-8 shadow-[0_1px_0_rgba(41,47,41,0.04)]">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Hari ini</span>
                <span className="tabular-nums">Sabtu, 5 Desember</span>
              </div>
              <p className="mt-6 font-serif text-3xl leading-tight text-ink">Selamat pagi.</p>
              <p className="mt-2 text-sm text-muted-foreground">Pilih satu hal yang paling penting.</p>
              <div className="mt-8 space-y-3">
                {[
                  "Tulis tiga prioritas hari ini",
                  "Kerjakan satu tugas dengan fokus",
                  "Tutup hari dengan napas pelan",
                ].map((item, i) => (
                  <div key={item} className="flex items-start gap-3 border-b border-border/70 pb-3 last:border-b-0 last:pb-0">
                    <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#8c8878]/50 text-[11px] text-muted-foreground">
                      {i + 1}
                    </span>
                    <span className="text-sm leading-6 text-ink">{item}</span>
                  </div>
                ))}
              </div>
              <div className="mt-8 flex items-center gap-3 rounded-xl bg-[#e7ecdf] px-4 py-3 text-sm text-[#3f5745] dark:bg-[#2a332b] dark:text-[#c3cbbf]">
                <Leaf className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Satu hal pada satu waktu sudah cukup.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-[#efebdf]/60 dark:bg-[#222a23]/40">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-14 sm:px-8 md:grid-cols-3">
            {[
              { title: "Rencanakan", text: "Tulis tugas, pilih prioritas, dan tentukan tiga hal yang paling penting." },
              { title: "Fokus", text: "Kerjakan satu hal dengan timer yang tenang, tanpa distraksi berlebihan." },
              { title: "Refleksi", text: "Tutup hari dengan jurnal atau napas pelan, tanpa penilaian." },
            ].map((step, index) => (
              <div key={step.title}>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">0{index + 1}</p>
                <h2 className="mt-3 font-serif text-3xl tracking-tight text-ink">{step.title}</h2>
                <p className="mt-3 max-w-sm text-sm leading-7 text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Fitur inti</p>
            <h2 className="mt-4 font-serif text-4xl tracking-tight text-ink sm:text-5xl">Cukup yang kamu butuhkan.</h2>
          </div>
          <div className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2">
            <Feature icon={<CheckCircle2 className="h-5 w-5" />} title="Tasks & Priorities" text="Kelola tugas, kategori, dan prioritas dengan cara yang ringan. Fokus pada yang penting." />
            <Feature icon={<Clock className="h-5 w-5" />} title="Focus Timer" text="Pomodoro, custom timer, dan stopwatch untuk membantu kamu mulai dan tetap hadir." />
            <Feature icon={<NotebookPen className="h-5 w-5" />} title="Journal & Brain Dump" text="Tuliskan pikiran tanpa tekanan. Simpan sebagai jurnal atau ubah menjadi tugas." />
            <Feature icon={<Wind className="h-5 w-5" />} title="Breathe" text="Latihan napas sederhana untuk memberi jeda di antara aktivitas." />
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
          <div className="rounded-[24px] border border-border bg-[#354839] px-8 py-10 text-[#f5f3eb] sm:px-10 sm:py-12">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#dce3d3]">Privasi dulu</p>
            <h2 className="mt-4 max-w-2xl font-serif text-3xl tracking-tight sm:text-4xl">Ruang produktivitas yang tetap pribadi.</h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#dce3d3]">
              Task, jurnal, dan Brain Dump adalah milikmu. Admin hanya melihat data operasional agregat, bukan isi tulisan atau tugas pribadimu.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#f5f3eb] px-5 text-sm font-medium text-[#354839]">
                Buat akun gratis
              </Link>
              <Link href="/privacy" className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#dce3d3]/30 px-5 text-sm font-medium text-[#f5f3eb] hover:bg-white/5">
                Baca Privacy Policy
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-8 text-sm text-muted-foreground sm:px-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <NestMark className="h-5 w-5 text-[#354839] dark:text-[#b3c4a1]" />
            <span className="font-serif text-lg text-ink">daynest</span>
            <span className="text-muted-foreground">· Plan your day. Find your peace.</span>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/support" className="hover:text-ink">Support</Link>
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
            <Link href="/terms" className="hover:text-ink">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="border-t border-border pt-5">
      <div className="flex items-center gap-3 text-[#5e6e4f] dark:text-[#b3c4a1]">
        {icon}
        <h3 className="font-sans text-base font-semibold text-ink">{title}</h3>
      </div>
      <p className="mt-3 max-w-md text-sm leading-7 text-muted-foreground">{text}</p>
    </div>
  );
}

function NestMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M14 30c8 8 28 8 36 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M10 38c10 10 34 10 44 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18 22c7 6 21 6 28 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="32" cy="34" r="4.5" fill="#e6d5a9" />
    </svg>
  );
}
