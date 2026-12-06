"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, PenLine } from "lucide-react";
import { toast } from "sonner";

import { saveJournal } from "@/features/journal/actions";
import { cn } from "@/lib/utils";

const PROMPTS = [
  "Apa yang berhasil kamu selesaikan?",
  "Apa yang ingin kamu perbaiki?",
  "Apa yang ingin kamu prioritaskan berikutnya?",
];

// warm, non-guilt nudges (PRD FR-22 / DESIGN 8.11)
const NUDGES = [
  "Setiap langkah kecil berarti.",
  "Beristirahat juga bagian dari proses.",
  "Kamu tidak harus menyelesaikan semuanya hari ini.",
];

/**
 * Optional weekly/daily reflection. NOT a second journaling system:
 * saves to the existing `journal_entries` via `saveJournal`. Pick prompts freely; no AI.
 */
export function ReviewReflection({ todayLocal, periodLabel }: { todayLocal: string; periodLabel: string }) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const idRef = useRef<string | null>(null);

  const insertPrompt = (prompt: string) => {
    setSaved(false);
    setText((prev) => (prev.trim() ? `${prev.trim()}\n\n${prompt} ` : `${prompt} `));
  };

  const save = () => {
    const content = text.trim();
    if (!content || pending) return;
    if (!idRef.current) idRef.current = crypto.randomUUID();
    const id = idRef.current;
    startTransition(async () => {
      const res = await saveJournal({
        id,
        title: `Refleksi — ${periodLabel}`,
        content,
        entry_date: todayLocal,
        entry_type: "evening_reflection",
      });
      if (res.status === "success") {
        setSaved(true);
        toast.success("Tersimpan di Journal.");
        setText("");
        idRef.current = null;
      } else {
        toast.error(res.message || "Gagal menyimpan refleksi.");
      }
    });
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5" aria-labelledby="refleksi-title">
      <h3 id="refleksi-title" className="text-sm font-semibold text-ink">Refleksi</h3>
      <p className="mt-1 text-xs text-muted-foreground">Opsional. Ringan, tanpa penilaian. Tersimpan sebagai jurnal pribadi.</p>

      <div className="mt-3 flex flex-wrap gap-2" aria-label="Saran pertanyaan refleksi">
        {PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => insertPrompt(p)}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-muted-foreground hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {p}
          </button>
        ))}
      </div>

      <label htmlFor="refleksi-text" className="sr-only">Tulis refleksi</label>
      <textarea
        id="refleksi-text"
        value={text}
        onChange={(e) => { setSaved(false); setText(e.target.value); }}
        rows={4}
        placeholder="Tulis apa yang berjalan, apa yang ingin diperbaiki, apa yang jadi fokus berikutnya…"
        className="mt-3 w-full resize-y rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />

      <p className="mt-2 text-xs text-muted-foreground">{NUDGES.join(" · ")}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={pending || text.trim() === ""}
          className={cn("inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50")}
        >
          <PenLine className="h-4 w-4" aria-hidden="true" />
          {pending ? "Menyimpan…" : "Simpan sebagai jurnal"}
        </button>
        <Link href="/journal/new?type=evening_reflection" className="inline-flex min-h-[44px] items-center rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-ink hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Buka Journal
        </Link>
        {saved ? <span className="inline-flex items-center gap-1 text-xs text-success"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />Tersimpan</span> : null}
      </div>
    </section>
  );
}
