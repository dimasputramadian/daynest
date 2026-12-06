"use client";

import { useId, useState } from "react";
import { motion } from "motion/react";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  PRIORITY_LABEL,
  PRIORITY_MEANING,
  recommendPriorityOrNull,
  type ImportanceAnswer,
  type PriorityLevel,
} from "@/features/tasks/priority";

/**
 * Rule-based priority recommendation (FR-07). Two questions, NO AI.
 * Deadline never determines importance; overdue never automatically becomes P1.
 * User may accept the recommendation, ignore it, or pick a priority themselves.
 */
export function PriorityRecommendation({
  onAccept,
  onManual,
  className,
  compact = false,
}: {
  /** Accept recommended priority. */
  onAccept: (priority: PriorityLevel) => void;
  /** "Pilih sendiri" — ignore recommendation. */
  onManual?: () => void;
  className?: string;
  compact?: boolean;
}) {
  const reduce = useEffectiveReducedMotion();
  const groupId = useId();
  const [important, setImportant] = useState<ImportanceAnswer>(null);
  const [urgent, setUrgent] = useState<ImportanceAnswer>(null);

  const recommended = recommendPriorityOrNull(important, urgent);

  return (
    <div className={cn("rounded-xl border border-border bg-muted/40 p-3", className)}>
      <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
        <Sparkles className="h-3.5 w-3.5 text-[#5e6e4f] dark:text-[#93a57e]" aria-hidden />
        Bantu tentukan prioritas
      </p>

      <fieldset className="mt-2" aria-describedby={`${groupId}-hint`}>
        <legend className="sr-only">Penentuan prioritas berbasis aturan</legend>
        <p id={`${groupId}-hint`} className="sr-only">
          Jawab dua pertanyaan. Rekomendasi memakai aturan sederhana tanpa AI. Kamu tetap bisa memilih sendiri.
        </p>

        <div className={cn("grid gap-2", !compact && "sm:grid-cols-2")}>
          <YesNoQuestion
            name={`${groupId}-important`}
            label="Apakah tugas ini penting?"
            value={important}
            onChange={setImportant}
          />
          <YesNoQuestion
            name={`${groupId}-urgent`}
            label="Apakah tugas ini mendesak?"
            value={urgent}
            onChange={setUrgent}
          />
        </div>
      </fieldset>

      <div className="mt-3" aria-live="polite" aria-atomic="true">
        {recommended ? (
          <motion.div
            key={recommended}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.18 }}
            className="rounded-lg border border-border bg-surface px-3 py-2"
          >
            <p className="text-xs text-muted-foreground">
              Rekomendasi:{" "}
              <span className="font-semibold text-ink">
                {recommended} · {PRIORITY_LABEL[recommended]}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">{PRIORITY_MEANING[recommended]}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => onAccept(recommended)}>
                Gunakan {recommended}
              </Button>
              {onManual ? (
                <Button type="button" size="sm" variant="outline" onClick={onManual}>
                  Pilih sendiri
                </Button>
              ) : null}
            </div>
          </motion.div>
        ) : (
          <p className="text-xs text-muted-foreground">Jawab kedua pertanyaan untuk melihat rekomendasi. Kamu selalu bisa mengabaikannya.</p>
        )}
      </div>

      <p className="mt-2 text-[11px] text-muted-foreground">
        Tidak penting ≠ harus dihapus. P3 tidak membutuhkan delegasi ke pengguna lain. Deadline tidak otomatis menentukan prioritas.
      </p>
    </div>
  );
}

function YesNoQuestion({
  name,
  label,
  value,
  onChange,
}: {
  name: string;
  label: string;
  value: ImportanceAnswer;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2">
      <p className="text-xs font-medium text-ink">{label}</p>
      <div className="mt-1.5 flex gap-3 text-xs">
        <label className="inline-flex items-center gap-1.5">
          <input type="radio" name={name} checked={value === true} onChange={() => onChange(true)} />
          Ya
        </label>
        <label className="inline-flex items-center gap-1.5">
          <input type="radio" name={name} checked={value === false} onChange={() => onChange(false)} />
          Tidak
        </label>
      </div>
    </div>
  );
}
