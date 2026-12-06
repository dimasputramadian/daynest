"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { JOURNAL_TYPE_LABEL, type JournalEntry } from "@/features/journal/types";
import { formatDateOnly } from "@/features/tasks/format";

export function BrainDumpHistory({ entries }: { entries: JournalEntry[] }) {
  const reduce = useEffectiveReducedMotion();
  if (entries.length === 0) return <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">Belum ada Brain Dump tersimpan.</p>;
  return (
    <ul className="mt-4 grid gap-2">
      {entries.map((e) => (
        <motion.li key={e.id} layout={!reduce} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
          <Link href={`/journal/${e.id}`} className="block rounded-xl border border-border bg-surface p-3 hover:border-[#c9c4b3] dark:hover:border-[#4a574b]">
            <p className="truncate font-medium text-ink">{e.title?.trim() ? e.title : <span className="italic text-muted-foreground">Tanpa judul</span>}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDateOnly(e.entry_date)} · {JOURNAL_TYPE_LABEL.brain_dump}</p>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.content}</p>
          </Link>
        </motion.li>
      ))}
    </ul>
  );
}
