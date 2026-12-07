"use client";

import { useRef, useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { submitFeedback } from "@/features/feedback/actions";
import { FEEDBACK_CATEGORIES, MESSAGE_MAX, type FeedbackCategory } from "@/features/feedback/schema";
import { cn } from "@/lib/utils";

const CATEGORY_LABEL: Record<FeedbackCategory, string> = {
  "General Feedback": "Masukan umum",
  "Bug Report": "Laporan bug",
  "Feature Request": "Permintaan fitur",
  "UI/UX Suggestion": "Saran UI/UX",
  "Performance Issue": "Masalah performa",
  Other: "Lainnya",
};

export function FeedbackForm() {
  const [category, setCategory] = useState<FeedbackCategory>("General Feedback");
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pending || busy.current) return; // prevent duplicate submission
    const trimmed = message.trim();
    if (!trimmed) { toast.error("Tulis pesan terlebih dahulu."); return; }
    busy.current = true;
    startTransition(async () => {
      const res = await submitFeedback({ rating, category, message: trimmed });
      busy.current = false;
      if (res.status === "success") {
        toast.success(res.message);
        setDone(true);
        setMessage("");
        setRating(null);
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-border bg-surface p-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink">
          Kategori
          <select value={category} onChange={(e) => { setCategory(e.target.value as FeedbackCategory); setDone(false); }} className={field}>
            {FEEDBACK_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </label>
        <fieldset className="text-sm font-medium text-ink">
          <legend>Rating (opsional)</legend>
          <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Rating 1 sampai 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`Rating ${n}`}
                onClick={() => { setRating(rating === n ? null : n); setDone(false); }}
                className={cn("h-11 w-11 rounded-lg border text-sm", rating === n ? "border-[#354839] bg-[#e7ecdf] text-[#243128] dark:border-[#b3c4a1] dark:bg-[#3a4a3c] dark:text-[#eceae0]" : "border-border bg-canvas text-muted-foreground hover:text-ink")}
              >
                {n}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <label htmlFor="fb-message" className="mt-4 block text-sm font-medium text-ink">Pesan</label>
      <textarea
        id="fb-message"
        value={message}
        onChange={(e) => { setMessage(e.target.value); setDone(false); }}
        maxLength={MESSAGE_MAX}
        rows={5}
        required
        placeholder="Ceritakan bug, saran, kritik, atau masukanmu. Jangan masukkan informasi pribadi sensitif."
        className={cn(field, "mt-1 resize-y")}
        aria-describedby="fb-help fb-count"
      />
      <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
        <span id="fb-help">Feedback dapat dibaca admin. Jangan memasukkan informasi pribadi sensitif.</span>
        <span id="fb-count" className="tabular-nums">{message.trim().length}/{MESSAGE_MAX}</span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button type="submit" disabled={pending || message.trim() === ""} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {pending ? "Mengirim…" : "Kirim feedback"}
        </button>
        {done ? <span className="text-xs text-success">Terkirim.</span> : null}
      </div>
    </form>
  );
}

const field = "mt-1 w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring";
