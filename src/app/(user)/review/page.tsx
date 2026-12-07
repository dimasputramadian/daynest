import type { Metadata } from "next";

import { requireAuth } from "@/lib/auth/session";
import { trackServerEvent } from "@/lib/analytics-server";
import { PageEnter } from "@/components/motion/page-enter";
import { getUserTimezone } from "@/features/tasks/data";
import { todayInTimeZone } from "@/features/tasks/time";
import { loadReviewRaw } from "@/features/review/data";
import { computeReviewStats, type ReviewStats, type TaskRow } from "@/features/review/compute";
import { parseOffset, parsePeriod, rangeForToday, PERIOD_LABEL, type ReviewPeriod } from "@/features/review/review-period";
import { PeriodNav } from "@/features/review/components/PeriodNav";
import { BarChart, type BarDatum } from "@/features/review/components/BarChart";
import { ReviewReflection } from "@/features/review/components/ReviewReflection";

export const metadata: Metadata = { title: "Weekly Review" };
export const dynamic = "force-dynamic";

const DOW_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function fmtSeconds(s: number): string {
  const total = Math.max(0, Math.round(s));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) return `${h}j ${m}m`;
  return `${m}m`;
}
function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}
function dayShort(date: string): string {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  return `${DOW_SHORT[dow]} ${Number(date.slice(8, 10))}`;
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { user } = await requireAuth();
  const sp = await searchParams;
  const period = parsePeriod(Array.isArray(sp.period) ? sp.period[0] : sp.period);
  const offset = parseOffset(Array.isArray(sp.offset) ? sp.offset[0] : sp.offset);

  const tz = await getUserTimezone(user.id);
  const range = rangeForToday(period, offset, tz);
  const todayLocal = todayInTimeZone(tz);

  // ---- load + compute; per-section error handling; no fabricated zeros on failure ----
  let stats: ReviewStats | null = null;
  let sectionErrors: Record<string, string> = {};
  let raw: Awaited<ReturnType<typeof loadReviewRaw>> | null = null;
  try {
    raw = await loadReviewRaw(user.id, range);
    sectionErrors = {
      tasks: raw.tasks.ok ? "" : raw.tasks.error ?? "gagal",
      focus: raw.focus.ok ? "" : raw.focus.error ?? "gagal",
      journal: raw.journal.ok ? "" : raw.journal.error ?? "gagal",
      categories: raw.categories.ok ? "" : raw.categories.error ?? "gagal",
      topThree: raw.topThree.ok ? "" : raw.topThree.error ?? "gagal",
    };
    const mergedById: Record<string, TaskRow> = {};
    for (const t of raw.tasks.data) mergedById[t.id] = t;
    Object.assign(mergedById, raw.topThree.data.tasksById);

    stats = computeReviewStats({
      range,
      tz,
      tasks: raw.tasks.data,
      tasksById: mergedById,
      categories: raw.categories.data,
      focus: raw.focus.data,
      journal: raw.journal.data,
      plans: raw.topThree.data.plans,
      planItems: raw.topThree.data.items,
    });
  } catch (e) {
    // whole-page failure: NOT fake zeros
    stats = null;
    sectionErrors = { all: e instanceof Error ? e.message : "Gagal memuat data review." };
  }

  const tasksOk = raw?.tasks.ok ?? false;
  const focusOk = raw?.focus.ok ?? false;
  const journalOk = raw?.journal.ok ?? false;
  const topThreeOk = raw?.topThree.ok ?? false;

  // chart data
  const taskChart: BarDatum[] = (stats?.tasksPerDay ?? []).map((d) => ({ label: d.date, short: dayShort(d.date), value: d.completed, value2: d.created, title: `${dayShort(d.date)} — selesai ${d.completed}, dibuat ${d.created}` }));
  const focusChart: BarDatum[] = (stats?.focusPerDay ?? []).map((d) => ({ label: d.date, short: dayShort(d.date), value: d.minutes, title: `${dayShort(d.date)} — ${d.minutes} menit, ${d.sessions} sesi` }));
  const journalChart: BarDatum[] = (stats?.journalPerDay ?? []).map((d) => ({ label: d.date, short: dayShort(d.date), value: d.count, title: `${dayShort(d.date)} — ${d.count} jurnal` }));

  trackServerEvent({ eventName: "feature_opened", eventId: crypto.randomUUID(), route: "/review", feature: "review" });
  const periodName = PERIOD_LABEL[period as ReviewPeriod];
  const rangeLabel = `${periodName} · ${range.start} s.d. ${range.end}`;

  return (
    <div className="mx-auto max-w-5xl">
      <PageEnter immediate>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Productivity Review</p>
        <h1 className="mt-1 font-serif text-3xl tracking-tight text-ink sm:text-4xl">Refleksi produktivitas</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Ringkasan data aktualmu. Bukan skor produktivitas, tanpa perbandingan dengan orang lain, tanpa penilaian. Beristirahat juga bagian dari proses.
        </p>
        <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
          Lihat apa yang berjalan, pilih satu perbaikan kecil, dan beri ruang untuk hari berikutnya. Kamu tidak harus menyelesaikan semua.
        </p>
      </PageEnter>

      <div className="mt-5">
        <PeriodNav period={period} offset={offset} rangeLabel={rangeLabel} />
      </div>

      {sectionErrors.all ? (
        <SectionError title="Review gagal dimuat" message={sectionErrors.all} />
      ) : (
        <>
          {/* empty (no data) vs zero vs failed notice */}
          {stats && !stats.hasAnyData ? (
            <div className="mt-4 rounded-xl border border-dashed border-border bg-surface px-4 py-4 text-sm text-muted-foreground">
              <p className="font-medium text-ink">Belum ada aktivitas pada periode ini.</p>
              <p className="mt-1">Angka 0 di bawah berarti <span className="font-medium">tidak ada catatan</span>, bukan data gagal dimuat. Coba periode lain atau mulai dari satu langkah kecil.</p>
            </div>
          ) : null}

          {/* ---- summary ---- */}
          <PageEnter className="mt-5">
            <h2 className="sr-only">Ringkasan</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {/* tasks group */}
              {!tasksOk ? <CardSpan2><SectionError inline title="Task gagal dimuat" message={sectionErrors.tasks} /></CardSpan2> : (
                <>
                  <Stat label="Task selesai" value={String(stats?.tasksCompleted ?? 0)} hint="completed_at pada periode" />
                  <Stat label="Task dibuat" value={String(stats?.tasksCreated ?? 0)} hint="created_at pada periode" />
                  <Stat label="Belum selesai" value={String(stats?.unfinished ?? 0)} hint="dibuat periode, belum completed" />
                  <Stat label="Penyelesaian" value={pct(stats?.completionRate ?? 0)} hint={`${stats?.tasksCompleted ?? 0} / ${stats?.considered ?? 0} dibuat atau selesai`} />
                </>
              )}

              {/* focus group */}
              {!focusOk ? <CardSpan2><SectionError inline title="Focus gagal dimuat" message={sectionErrors.focus} /></CardSpan2> : (
                <>
                  <Stat label="Total fokus" value={fmtSeconds(stats?.totalFocusSeconds ?? 0)} hint="hanya session focus, bukan break" />
                  <Stat label="Sesi fokus" value={String(stats?.focusSessionCount ?? 0)} hint="completed/stopped, durasi > 0" />
                  <Stat label="Rata-rata sesi" value={fmtSeconds(stats?.averageFocusSeconds ?? 0)} hint="total / jumlah sesi" />
                </>
              )}

              {/* journal group */}
              {!journalOk ? <CardSpan2><SectionError inline title="Journal gagal dimuat" message={sectionErrors.journal} /></CardSpan2> : (
                <Stat label="Jurnal ditulis" value={String(stats?.journalCount ?? 0)} hint="termasuk Brain Dump, entry_date periode" />
              )}
            </div>
          </PageEnter>

          {/* ---- Daily Top Three ---- */}
          <section className="mt-4 rounded-xl border border-border bg-surface p-4 sm:p-5" aria-labelledby="tt-title">
            <h3 id="tt-title" className="text-sm font-semibold text-ink">Daily Top Three</h3>
            {!topThreeOk ? <SectionError inline title="Daily Top Three gagal dimuat" message={sectionErrors.topThree} /> : (
              <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat small label="Hari dengan pilihan" value={String(stats?.topThree.daysWithTopThree ?? 0)} />
                <Stat small label="Slot terisi" value={String(stats?.topThree.slotsFilled ?? 0)} hint="maks 3/hari" />
                <Stat small label="Top Three selesai" value={String(stats?.topThree.completed ?? 0)} hint="task completed_at periode" />
                <Stat small label="Maksimal slot" value={String(stats?.topThree.maxSlots ?? 0)} hint="hari × 3, tanpa penalti" />
              </dl>
            )}
            <p className="mt-3 text-xs text-muted-foreground">Tidak ada penalti bila tidak memilih atau tidak menyelesaikan semua tiga. Pilihan manual, tidak mengubah prioritas task.</p>
          </section>

          {/* ---- charts ---- */}
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <BarChart title="Durasi fokus per hari" unit="menit" data={focusChart} seriesLabel="Menit fokus" valueLabel="Menit" emptyMessage={focusOk ? "Belum ada sesi fokus pada periode ini." : "Focus gagal dimuat."} />
            <BarChart title="Penyelesaian & pembuatan task per hari" unit="task" data={taskChart} seriesLabel="Selesai" series2Label="Dibuat" valueLabel="Selesai" emptyMessage={tasksOk ? "Belum ada task pada periode ini." : "Task gagal dimuat."} />
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <ProgressSection stats={stats} ok={tasksOk} />
            <BarChart title="Aktivitas journaling per hari" unit="jurnal" data={journalChart} seriesLabel="Jurnal" valueLabel="Jurnal" emptyMessage={journalOk ? "Belum ada jurnal pada periode ini." : "Journal gagal dimuat."} />
          </div>

          {/* ---- priority distribution + completed by category ---- */}
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <PrioritySection stats={stats} ok={tasksOk} />
            <CategorySection stats={stats} ok={tasksOk} categoriesOk={raw?.categories.ok ?? false} />
          </div>

          {/* ---- reflection ---- */}
          <div className="mt-4">
            <ReviewReflection todayLocal={todayLocal} periodLabel={periodName} />
          </div>
        </>
      )}
    </div>
  );
}

function CardSpan2({ children }: { children: React.ReactNode }) {
  return <div className="col-span-2 rounded-xl border border-border bg-surface p-4 sm:col-span-1">{children}</div>;
}

function Stat({ label, value, hint, small }: { label: string; value: string; hint?: string; small?: boolean }) {
  return (
    <div className={`rounded-xl border border-border bg-surface ${small ? "p-3" : "p-4"}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className={`mt-1 font-serif tabular-nums text-ink ${small ? "text-lg" : "text-2xl"}`}>{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function SectionError({ title, message, inline }: { title: string; message?: string; inline?: boolean }) {
  return (
    <div className={`rounded-xl border border-[#A8433A]/30 bg-[#FBEAE7] text-[#A8433A] dark:border-[#E5A096]/30 dark:bg-[#3A2624] dark:text-[#E5A096] ${inline ? "p-3" : "mt-4 p-4"}`} role="alert">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs opacity-90">Gagal dimuat — ini <span className="font-medium">bukan</span> data kosong. {message ?? ""}</p>
      {!inline ? <a href="" className="mt-2 inline-flex min-h-[40px] items-center rounded-lg border border-current px-3 py-2 text-xs font-medium hover:underline">Coba lagi</a> : null}
    </div>
  );
}

function ProgressSection({ stats, ok }: { stats: ReturnType<typeof computeReviewStats> | null; ok: boolean }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5" aria-labelledby="prog-title">
      <h3 id="prog-title" className="text-sm font-semibold text-ink">Progress penyelesaian task</h3>
      {!ok ? <p className="mt-3 text-sm text-muted-foreground">Task gagal dimuat.</p> : (
        <>
          <p className="mt-3 text-2xl font-serif tabular-nums text-ink">{pct(stats?.completionRate ?? 0)}</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round((stats?.completionRate ?? 0) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Persentase penyelesaian task">
            <div className="h-full rounded-full bg-[#354839] dark:bg-[#b3c4a1]" style={{ width: `${Math.round((stats?.completionRate ?? 0) * 100)}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{stats?.tasksCompleted ?? 0} selesai dari {stats?.considered ?? 0} task yang dibuat atau diselesaikan pada periode. Tanpa skor, tanpa target.</p>
        </>
      )}
    </section>
  );
}

const PRIORITY_LABELS: Record<string, string> = { P1: "P1 Do First", P2: "P2 Schedule", P3: "P3 Delegate", P4: "P4 Eliminate", "Tanpa prioritas": "Tanpa prioritas" };

function PrioritySection({ stats, ok }: { stats: ReturnType<typeof computeReviewStats> | null; ok: boolean }) {
  const data = stats?.priorityDistribution ?? [];
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5" aria-labelledby="prio-title">
      <h3 id="prio-title" className="text-sm font-semibold text-ink">Distribusi prioritas</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">Task pada periode. Bukan hanya warna.</p>
      {!ok ? <p className="mt-3 text-sm text-muted-foreground">Task gagal dimuat.</p> : data.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Belum ada task pada periode ini.</p> : (
        <ul className="mt-3 space-y-2">
          {data.map((d) => (
            <li key={d.priority}>
              <div className="flex items-center justify-between text-sm"><span className="text-ink">{PRIORITY_LABELS[d.priority] ?? d.priority}</span><span className="tabular-nums text-muted-foreground">{d.count}</span></div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-[#354839] dark:bg-[#b3c4a1]" style={{ width: `${Math.round((d.count / max) * 100)}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CategorySection({ stats, ok, categoriesOk }: { stats: ReturnType<typeof computeReviewStats> | null; ok: boolean; categoriesOk: boolean }) {
  const data = stats?.completedByCategory ?? [];
  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5" aria-labelledby="cat-title">
      <h3 id="cat-title" className="text-sm font-semibold text-ink">Task selesai per kategori</h3>
      {!ok ? <p className="mt-3 text-sm text-muted-foreground">Task gagal dimuat.</p> : data.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Belum ada task selesai pada periode ini.</p> : (
        <ul className="mt-3 space-y-1.5">
          {data.map((d) => (
            <li key={d.category} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2 text-sm"><span className="text-ink">{d.category}</span><span className="tabular-nums text-muted-foreground">{d.count}</span></li>
          ))}
        </ul>
      )}
      {!categoriesOk ? <p className="mt-2 text-xs text-[#A8433A] dark:text-[#E5A096]">Nama kategori gagal dimuat; memakai “Tanpa kategori”.</p> : null}
    </section>
  );
}
