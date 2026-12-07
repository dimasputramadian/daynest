"use client";

import { useState, useTransition } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { updateFeedbackStatus } from "@/features/feedback/admin-actions";
import { FEEDBACK_STATUSES, FEEDBACK_STATUS_LABEL, type FeedbackStatus } from "@/features/feedback/schema";
import { cn } from "@/lib/utils";

export function FeedbackStatusForm({ id, status, adminNote }: { id: string; status: FeedbackStatus; adminNote: string }) {
  const [s, setS] = useState<FeedbackStatus>(status);
  const [note, setNote] = useState(adminNote);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const save = () => {
    if (pending) return;
    startTransition(async () => {
      const res = await updateFeedbackStatus({ id, status: s, admin_note: note.trim() === "" ? null : note.trim() });
      if (res.status === "success") { toast.success(res.message); setConfirming(false); }
      else toast.error(res.message);
    });
  };

  return (
    <div className="mt-3 min-w-0 rounded-lg border border-border bg-canvas p-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <label className="min-w-0 break-words text-[11px] font-medium text-muted-foreground">Status
          <select value={s} onChange={(e) => { setS(e.target.value as FeedbackStatus); setConfirming(false); }} className="ml-2 h-9 max-w-full rounded-lg border border-border bg-surface px-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Status feedback">
            {FEEDBACK_STATUSES.map((st) => <option key={st} value={st}>{FEEDBACK_STATUS_LABEL[st]}</option>)}
          </select>
        </label>
      </div>
      <label className="mt-2 block min-w-0 break-words text-[11px] font-medium text-muted-foreground">Catatan admin (opsional)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={2} className="mt-1 w-full rounded-lg border border-border bg-surface px-2 py-1.5 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      </label>
      {!confirming ? (
        <button type="button" onClick={() => setConfirming(true)} className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-ink hover:bg-muted"><Check className="h-3.5 w-3.5" />Perbarui status</button>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Konfirmasi perubahan status">
          <span className="text-xs text-muted-foreground">Simpan perubahan?</span>
          <button type="button" onClick={save} disabled={pending} className={cn("inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100")}><ShieldCheck className="h-3.5 w-3.5" />{pending ? "Menyimpan…" : "Ya, simpan"}</button>
          <button type="button" onClick={() => setConfirming(false)} className="inline-flex min-h-[40px] items-center rounded-lg border border-border px-3 py-2 text-xs">Batal</button>
        </div>
      )}
    </div>
  );
}
