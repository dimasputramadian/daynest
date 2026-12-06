"use client";

import { useCallback, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Plus, PenLine, NotebookPen, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { JournalList } from "@/features/journal/components/JournalList";
import type { JournalEntry, JournalSort } from "@/features/journal/types";
import type { JournalEntryType } from "@/types/database";

export function JournalPageClient({
  entries, total, page, pageCount, query, entryType, fromDate, toDate, sort, today, loadError,
}: {
  entries: JournalEntry[]; total: number; page: number; pageCount: number; query: string; entryType: JournalEntryType | "all";
  fromDate: string; toDate: string; sort: JournalSort; today: string; loadError: string | null;
}) {
  const router = useRouter(); const reduce = useEffectiveReducedMotion(); const [, startTransition] = useTransition();
  const [q, setQ] = useState(query);

  const push = useCallback((params: Record<string, string>) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (entryType !== "all") sp.set("type", entryType);
    if (fromDate) sp.set("from", fromDate); if (toDate) sp.set("to", toDate);
    sp.set("sort", sort); sp.set("page", "1");
    for (const [k, v] of Object.entries(params)) { if (v === "") sp.delete(k); else sp.set(k, v); }
    startTransition(() => router.push(`/journal?${sp.toString()}`));
  }, [q, entryType, fromDate, toDate, sort, router]);

  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="mx-auto max-w-5xl">
      <div className="relative mb-4 flex flex-wrap items-end justify-between gap-3 overflow-hidden rounded-[12px] border border-border bg-surface/50 p-4">
        <Image
          src="/images/journal-cover.jpg"
          alt=""
          fill
          aria-hidden="true"
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 1024px"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-canvas/80 dark:bg-canvas/85" aria-hidden="true" />
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Journal</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">Journal</h1>
          <p className="mt-2 text-sm text-muted-foreground">Satu halaman, satu langkah untuk memahami dirimu. Ruang ini milikmu. Tidak harus sempurna. Tulis saja.</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Hanya kamu yang dapat membaca ini. Tidak ada AI. · hari ini {today}</p>
        </div>
        <div className="relative z-10 flex flex-wrap gap-2">
          <Link href="/journal/new"><Button><Plus className="h-4 w-4" /> Tulis</Button></Link>
          <Link href="/journal/brain-dump"><Button variant="outline"><NotebookPen className="h-4 w-4" /> Brain Dump</Button></Link>
        </div>
      </div>

      {/* write menu */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        <Link href="/journal/new" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs hover:bg-muted"><PenLine className="h-3.5 w-3.5" /> Free Journal</Link>
        <Link href="/journal/new?type=morning_reflection" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs hover:bg-muted"><Sparkles className="h-3.5 w-3.5" /> Morning Reflection</Link>
        <Link href="/journal/new?type=evening_reflection" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs hover:bg-muted">Evening Reflection</Link>
      </div>

      {loadError ? <div role="alert" className="mt-5 rounded-xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger"><p className="font-semibold">Jurnal gagal dimuat.</p><p className="mt-1">{loadError}</p><p className="mt-2 text-muted-foreground">Pastikan migration <code className="rounded bg-muted px-1 py-0.5">0005_journal_brain_dump.sql</code> sudah dijalankan.</p></div> : null}

      <div className="mt-6">
        <JournalList
          entries={entries} total={total} page={page} pageCount={pageCount}
          query={q} onQueryChange={(v) => { setQ(v); push({ q: v, page: "1" }); }}
          entryType={entryType} onTypeChange={(t) => push({ type: t === "all" ? "" : t })}
          fromDate={fromDate} toDate={toDate} onDateChange={(from, to) => push({ from, to })}
          sort={sort} onSortChange={(s) => push({ sort: s })}
          onPageChange={(p) => { const sp = new URLSearchParams(); if (q) sp.set("q", q); if (entryType !== "all") sp.set("type", entryType); if (fromDate) sp.set("from", fromDate); if (toDate) sp.set("to", toDate); sp.set("sort", sort); sp.set("page", String(p)); startTransition(() => router.push(`/journal?${sp.toString()}`)); }}
        />
      </div>
    </motion.div>
  );
}
