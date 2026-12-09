import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronDown, Search } from "lucide-react";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { AdminPagination } from "@/features/admin/components/AdminPagination";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { listFeedback } from "@/features/admin/feedback-data";
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, FEEDBACK_STATUS_LABEL, type FeedbackStatus } from "@/features/feedback/schema";
import { SectionError } from "@/features/admin/components/Stat";
import { FeedbackStatusForm } from "@/features/feedback/components/FeedbackStatusForm";
import { ScrollToFocus } from "@/features/admin/components/ScrollToFocus";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function first(v: string | string[] | undefined): string { return Array.isArray(v) ? v[0] ?? "" : v ?? ""; }

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();
  const sp = await searchParams;

  const status = first(sp.status) || "all";
  const category = first(sp.category) || "all";
  const search = first(sp.q);
  const page = Math.max(1, Number(first(sp.page) || "1") || 1);
  const focusId = first(sp.focus);
  const FOCUS_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const validFocusId = FOCUS_ID_RE.test(focusId) ? focusId : "";

  const result = await listFeedback({
    status,
    category,
    search,
    page,
    pageSize: 20,
    focusId: validFocusId || undefined,
  });

  const href = (p: number) => {
    const u = new URLSearchParams();
    if (status !== "all") u.set("status", status);
    if (category !== "all") u.set("category", category);
    if (search) u.set("q", search);
    if (p !== 1) u.set("page", String(p));
    return `/admin/feedback?${u.toString()}`;
  };

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <AdminPageHeader title="Feedback" description="Tinjau masukan pengguna, ubah status, dan tambahkan catatan." />

        <form method="get" className="mt-5 flex min-w-0 flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-4" aria-label="Filter feedback">
          <label className="min-w-0 flex-[1_0_100%] text-sm font-medium text-ink sm:flex-[1_1_13rem]">Cari
            <div className="relative mt-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input name="q" defaultValue={search} placeholder="Cari pesan" className="h-11 w-full min-w-0 rounded-lg border border-border bg-canvas pl-9 pr-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring" /></div>
          </label>
          <label className="min-w-0 flex-1 text-sm font-medium text-ink sm:flex-none">Status
            <select name="status" defaultValue={status} className="mt-1 h-11 w-full max-w-full rounded-lg border border-border bg-canvas px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="all">Semua</option>
              {FEEDBACK_STATUSES.map((s) => <option key={s} value={s}>{FEEDBACK_STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <label className="min-w-0 flex-1 text-sm font-medium text-ink sm:flex-none">Kategori
            <select name="category" defaultValue={category} className="mt-1 h-11 w-full max-w-full rounded-lg border border-border bg-canvas px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="all">Semua</option>
              {FEEDBACK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Terapkan filter</button>
          {(search || status !== "all" || category !== "all" || validFocusId) ? <Link href="/admin/feedback" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-ink transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Reset</Link> : null}
        </form>

        {validFocusId ? <ScrollToFocus targetId={`feedback-${validFocusId}`} /> : null}

        {!result.ok ? <div className="mt-4"><SectionError title="Feedback gagal dimuat" message={result.error} /></div> : (
          <>
            <p className="mt-4 text-xs text-muted-foreground">{result.data.total} feedback ·</p>
            <div className="mt-3 space-y-3">
              {result.data.items.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">Tidak ada feedback yang cocok.</p>
              ) : result.data.items.map((f) => (
                <article
                  key={f.id}
                  id={`feedback-${f.id}`}
                  className={cn(
                    "min-w-0 scroll-mt-24 rounded-xl border border-border bg-surface p-4",
                    validFocusId === f.id && "ring-2 ring-primary",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink">{f.category}</span>
                      <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-medium", statusColor(f.status))}>{FEEDBACK_STATUS_LABEL[(f.status as FeedbackStatus) ?? "new"] ?? f.status}</span>
                      {f.rating ? <span className="text-[11px] text-muted-foreground">Rating {f.rating}/5</span> : null}
                    </div>
                    <time className="text-[11px] text-muted-foreground" dateTime={f.created_at}>{new Date(f.created_at).toLocaleString("id-ID")}</time>
                  </div>
                  {/* safe text render; no raw HTML */}
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{f.message}</p>
                  <details className="group mt-4 border-t border-border pt-2" open={validFocusId === f.id || undefined}>
                    <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-md px-2 text-sm font-medium text-primary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                      Kelola feedback <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <FeedbackStatusForm id={f.id} status={(f.status as FeedbackStatus) ?? "new"} adminNote={f.admin_note ?? ""} />
                  </details>
                </article>
              ))}
            </div>
            <AdminPagination page={result.data.page} pageCount={result.data.pageCount} href={href} />
          </>
        )}
      </div>
    </AdminShell>
  );
}

function statusColor(s: string): string {
  switch (s) {
    case "new": return "bg-muted text-ink";
    case "reviewed": return "bg-secondary text-secondary-foreground";
    case "in_progress": return "bg-accent text-primary-foreground";
    case "resolved": return "bg-primary-hover text-primary-foreground";
    default: return "bg-muted text-muted-foreground";
  }
}
