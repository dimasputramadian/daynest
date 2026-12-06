"use client";


import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Search, CalendarDays, ChevronLeft, ChevronRight, RotateCcw, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { JOURNAL_ENTRY_TYPES, JOURNAL_TYPE_LABEL, type JournalEntry, type JournalSort } from "@/features/journal/types";
import { formatDateOnly } from "@/features/tasks/format";
import type { JournalEntryType } from "@/types/database";

/** Pure list rendering + local filtering fallback; server provides paginated `entries`. */
export function JournalList({
  entries, total, page, pageCount, query, onQueryChange, entryType, onTypeChange, fromDate, toDate, onDateChange, sort, onSortChange, onPageChange, baseHref = "/journal", highlightType,
}: {
  entries: JournalEntry[]; total: number; page: number; pageCount: number; query: string; onQueryChange: (q: string) => void;
  entryType: JournalEntryType | "all"; onTypeChange: (t: JournalEntryType | "all") => void; fromDate: string; toDate: string;
  onDateChange: (from: string, to: string) => void; sort: JournalSort; onSortChange: (s: JournalSort) => void; onPageChange: (p: number) => void;
  baseHref?: string; highlightType?: JournalEntryType;
}) {
  const reduce = useEffectiveReducedMotion();
  return (
    <div>
      {/* filters */}
      <section aria-label="Filter jurnal" className="mb-4 rounded-xl border border-border bg-surface p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-w-[160px] flex-1 items-center gap-2 rounded-md border border-border bg-canvas px-2 py-1.5">
            <Search className="h-4 w-4 text-muted-foreground" aria-hidden />
            <Input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder="Cari judul atau isi…" aria-label="Cari jurnal" className="h-8 border-0 bg-transparent px-0 focus-visible:ring-0" />
          </label>
          <select aria-label="Filter tipe" className={selectClass} value={entryType} onChange={(e) => onTypeChange(isType(e.target.value) ? e.target.value : "all")}>
            <option value="all">Semua tipe</option>
            {JOURNAL_ENTRY_TYPES.map((t) => <option key={t} value={t}>{JOURNAL_TYPE_LABEL[t]}</option>)}
          </select>
          <select aria-label="Urutkan" className={selectClass} value={sort} onChange={(e) => onSortChange(e.target.value === "oldest" ? "oldest" : "newest")}>
            <option value="newest">Terbaru</option><option value="oldest">Terlama</option>
          </select>
          <label className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" /><Input type="date" aria-label="Dari tanggal" className="h-8 w-auto" value={fromDate} onChange={(e) => onDateChange(e.target.value, toDate)} /></label>
          <label className="flex items-center gap-1 text-xs text-muted-foreground">s/d<Input type="date" aria-label="Sampai tanggal" className="h-8 w-auto" value={toDate} onChange={(e) => onDateChange(fromDate, e.target.value)} /></label>
          {(query || fromDate || toDate || entryType !== (highlightType ?? "all")) ? <Button variant="ghost" size="sm" onClick={() => { onQueryChange(""); onDateChange("", ""); onTypeChange(highlightType ?? "all"); }}><RotateCcw className="h-3.5 w-3.5" /></Button> : null}
        </div>
        <p className="mt-2 text-[11px] tabular-nums text-muted-foreground">{total} entri</p>
      </section>

      {entries.length === 0 ? (
        <motion.div initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
          <p className="font-serif text-xl tracking-tight text-ink">Belum ada tulisan. Mulai dari satu paragraf.</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Tidak harus sempurna. Tulis saja.</p>
          <Link href={`${baseHref}`}><Button variant="outline" className="mt-4"><Pencil className="h-4 w-4" /> Tulis jurnal</Button></Link>
        </motion.div>
      ) : (
        <AnimatePresence initial={false}>
          <motion.ul layout={!reduce} className="grid gap-2">
            {entries.map((e) => (
              <motion.li key={e.id} layout={!reduce} initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}>
                <Link href={`/journal/${e.id}`} className="block rounded-xl border border-border bg-surface p-4 transition-colors hover:border-[#c9c4b3] dark:hover:border-[#4a574b]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-serif text-lg tracking-tight text-ink">{e.title?.trim() ? e.title : <span className="italic text-muted-foreground">Tanpa judul</span>}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDateOnly(e.entry_date)} · {JOURNAL_TYPE_LABEL[e.entry_type]}</p>
                    </div>
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">{formatDateOnly(e.entry_date)}</span>
                  </div>
                  <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{preview(e.content)}</p>
                </Link>
              </motion.li>
            ))}
          </motion.ul>
        </AnimatePresence>
      )}

      {pageCount > 1 ? (
        <nav aria-label="Paginasi" className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}><ChevronLeft className="h-4 w-4" /> Sebelumnya</Button>
          <span className="text-sm tabular-nums text-muted-foreground">Halaman {page} / {pageCount}</span>
          <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>Berikutnya <ChevronRight className="h-4 w-4" /></Button>
        </nav>
      ) : null}
    </div>
  );
}

function preview(s: string): string { return s.length > 240 ? `${s.slice(0, 240)}…` : s; }
function isType(v: string): v is JournalEntryType { return (JOURNAL_ENTRY_TYPES as readonly string[]).includes(v); }
const selectClass = "h-9 rounded-[10px] border border-border bg-surface px-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring";

