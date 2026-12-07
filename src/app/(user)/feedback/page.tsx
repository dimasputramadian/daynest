import type { Metadata } from "next";

import { requireAuth } from "@/lib/auth/session";
import { PageEnter } from "@/components/motion/page-enter";
import { FeedbackForm } from "@/features/feedback/components/FeedbackForm";
import { listOwnFeedback } from "@/features/admin/feedback-data";
import { FEEDBACK_STATUS_LABEL, type FeedbackStatus } from "@/features/feedback/schema";

export const metadata: Metadata = { title: "Feedback" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const { user } = await requireAuth();
  const own = await listOwnFeedback(user.id);

  return (
    <div className="mx-auto max-w-2xl">
      <PageEnter immediate>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Feedback</p>
        <h1 className="mt-1 font-serif text-3xl tracking-tight text-ink sm:text-4xl">Kirim masukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">Laporan bug, saran fitur, kritik, dan masukan. Tanpa tekanan; admin membaca feedback yang kamu kirim. Tidak ada AI.</p>
        <p className="mt-1 max-w-2xl text-xs text-muted-foreground">Ceritakan apa yang kurang jelas atau bisa lebih baik. Kamu juga bisa melihat konfirmasi dan status riwayat yang kamu kirim.</p>
      </PageEnter>

      <div className="mt-5"><FeedbackForm /></div>

      <section className="mt-8" aria-labelledby="riwayat-title">
        <h2 id="riwayat-title" className="text-sm font-semibold text-ink">Riwayat feedbackmu</h2>
        {own.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">Belum ada feedback. Mulai dari satu masukan kecil.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {own.map((f) => (
              <li key={f.id} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{f.category}</span>
                  <span className="text-[11px] text-muted-foreground">{FEEDBACK_STATUS_LABEL[(f.status as FeedbackStatus) ?? "new"] ?? f.status}</span>
                </div>
                {/* rendered as safe text, no raw HTML */}
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink">{f.message}</p>
                {f.rating ? <p className="mt-1 text-[11px] text-muted-foreground">Rating {f.rating}/5</p> : null}
                {f.admin_note ? <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-xs text-muted-foreground"><span className="font-medium">Catatan admin: </span>{f.admin_note}</p> : null}
                <p className="mt-2 text-[11px] text-muted-foreground">{new Date(f.created_at).toLocaleString("id-ID")}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
