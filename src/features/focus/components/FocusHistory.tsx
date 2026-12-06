"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Clock, CalendarDays, ListTodo, Sparkles, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { applyHistoryFilters, localDayOf, summarizeFocus } from "@/features/focus/history";
import { formatClock } from "@/features/focus/timer-engine";
import { MODE_LABEL, SESSION_TYPE_LABEL, SESSION_STATUS_LABEL, type FocusMode, type FocusSession } from "@/features/focus/types";
import { formatDateOnly } from "@/features/tasks/format";

export function FocusHistory({ sessions, timezone, today }: { sessions: FocusSession[]; timezone: string; today: string }) {
  const reduce = useEffectiveReducedMotion();
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [mode, setMode] = useState<FocusMode | "all">("all");

  const filtered = useMemo(
    () => applyHistoryFilters(sessions, { fromDate: fromDate || null, toDate: toDate || null, mode: mode === "all" ? null : mode, timezone }),
    [sessions, fromDate, toDate, mode, timezone],
  );
  const summary = useMemo(() => summarizeFocus(filtered), [filtered]);

  // group by local day
  const groups = useMemo(() => {
    const map = new Map<string, FocusSession[]>();
    for (const s of filtered) {
      const day = localDayOf(s.started_at, timezone);
      const arr = map.get(day) ?? []; arr.push(s); map.set(day, arr);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered, timezone]);

  const hasFilters = fromDate || toDate || mode !== "all";

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Focus</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">Focus History</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sesi fokus milikmu. Tanpa penalti. Zona {timezone}.</p>
        </div>
        <Link href="/focus"><Button><Sparkles className="h-4 w-4" /> Mulai fokus</Button></Link>
      </div>

      {/* summary — real data, no dummy */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Waktu fokus" value={formatClock(summary.totalFocusSeconds)} />
        <StatCard label="Sesi fokus selesai" value={String(summary.completedFocusSessions)} />
        <StatCard label="Total sesi" value={String(summary.totalSessions)} />
      </div>

      {/* filters */}
      <section aria-label="Filter riwayat" className="mt-5 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Filter className="h-4 w-4" /> Filter</span>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">Dari <Input type="date" className="h-9 w-auto" value={fromDate} onChange={(e) => setFromDate(e.target.value)} aria-label="Dari tanggal" /></label>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">Sampai <Input type="date" className="h-9 w-auto" value={toDate} onChange={(e) => setToDate(e.target.value)} aria-label="Sampai tanggal" /></label>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">Mode
            <select className={selectClass} value={mode} onChange={(e) => setMode(toMode(e.target.value))} aria-label="Filter mode">
              <option value="all">Semua mode</option>
              <option value="pomodoro">Pomodoro</option>
              <option value="custom">Custom Timer</option>
              <option value="stopwatch">Stopwatch</option>
            </select>
          </label>
          {hasFilters ? <Button variant="ghost" size="sm" onClick={() => { setFromDate(""); setToDate(""); setMode("all"); }}>Reset</Button> : null}
        </div>
      </section>

      {/* list */}
      <div className="mt-5">
        {groups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
            <p className="font-serif text-xl tracking-tight text-ink">{hasFilters ? "Tidak ada sesi pada filter ini" : "Belum ada sesi fokus"}</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Mulai sesi pertamamu. Tanpa rasa bersalah.</p>
            <Link href="/focus"><Button variant="outline" className="mt-4"><Sparkles className="h-4 w-4" /> Mulai fokus</Button></Link>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {groups.map(([day, items]) => (
              <motion.section key={day} layout={!reduce} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="mb-5">
                <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink"><CalendarDays className="h-4 w-4" /> {formatDateOnly(day)} {day === today ? <span className="text-xs text-muted-foreground">· hari ini</span> : null}</h2>
                <ul className="grid gap-2">
                  {items.map((s) => <SessionRow key={s.id} session={s} />)}
                </ul>
              </motion.section>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function SessionRow({ session }: { session: FocusSession }) {
  const duration = formatClock(session.actual_duration_seconds);
  const target = session.planned_duration_seconds != null ? formatClock(session.planned_duration_seconds) : "—";
  return (
    <li className="rounded-xl border border-border bg-surface p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-ink">{MODE_LABEL[session.mode]}</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">{SESSION_TYPE_LABEL[session.session_type]}</span>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", statusTone(session.status))}>{SESSION_STATUS_LABEL[session.status]}</span>
          </div>
          {/* task */}
          <div className="mt-1.5 flex items-center gap-1.5 text-sm">
            <ListTodo className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
            {session.task_id ? (
              <Link href={`/tasks/${session.task_id}`} className="truncate text-ink hover:underline">{session.task_title ?? "Task"}</Link>
            ) : (
              <span className="truncate text-muted-foreground">{session.task_title ? `${session.task_title} · Task telah dihapus` : "Tanpa task"}</span>
            )}
          </div>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <div className="flex items-center justify-end gap-1"><Clock className="h-3.5 w-3.5" /> <span className="tabular-nums">{duration}</span></div>
          {session.planned_duration_seconds != null ? <div className="mt-0.5">target {target}</div> : null}
          <div className="mt-0.5">{new Date(session.started_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</div>
        </div>
      </div>
    </li>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-border bg-surface p-3"><p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 font-serif text-2xl tabular-nums text-ink">{value}</p></div>;
}

function statusTone(s: string): string {
  if (s === "completed") return "bg-success-bg text-[#3e6b4a] dark:text-[#a9d3b3]";
  if (s === "stopped" || s === "cancelled") return "bg-muted text-muted-foreground";
  if (s === "skipped") return "bg-warning-bg text-[#8a5a1f] dark:text-[#e6c98c]";
  return "bg-muted text-muted-foreground";
}

function toMode(v: string): FocusMode | "all" { return v === "pomodoro" || v === "custom" || v === "stopwatch" ? v : "all"; }
const selectClass = "h-9 rounded-[10px] border border-border bg-surface px-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring";
