"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { ChevronLeft, ChevronRight, Plus, RotateCcw, CalendarClock, Clock, Pencil, CheckCircle2, Circle, MoveRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { PriorityBadge } from "@/features/tasks/components/PriorityBadge";
import { createTask, rescheduleTask } from "@/features/tasks/actions";
import { CATEGORY_COLOR_VAR, formatTime, STATUS_LABEL } from "@/features/tasks/format";
import { isOverdue } from "@/features/tasks/time";
import {
  WEEKDAY_LABELS_ID, MONTH_LABELS_ID, buildMonthGrid, parseMonthKey, monthKeyOf, prevMonthKey, nextMonthKey,
  indicatorsForDate, tasksOnDate, parseDateOnly,
} from "@/features/calendar/calendar";
import type { Category, Task } from "@/features/tasks/types";

export function CalendarClient({
  tasks, categories, timezone, today,
}: {
  tasks: Task[]; categories: Category[]; timezone: string; today: string;
}) {
  const router = useRouter();
  const reduce = useEffectiveReducedMotion();
  const [pending, startTransition] = useTransition();

  const todayKey = monthKeyOf(today);
  const [{ year, month }, setView] = useState<{ year: number; month: number }>(() => parseMonthKey(todayKey) ?? { year: 2026, month: 1 });
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [addOpen, setAddOpen] = useState(false);

  const cells = useMemo(() => buildMonthGrid(year, month, today), [year, month, today]);

  const dayTasks = useMemo(() => tasksOnDate(tasks, selectedDate).sort((a, b) => taskSortKey(a).localeCompare(taskSortKey(b))), [tasks, selectedDate]);

  const goToToday = () => {
    const p = parseMonthKey(monthKeyOf(today)) ?? { year, month };
    setView({ year: p.year, month: p.month });
    setSelectedDate(today);
  };
  const prev = () => setView((v) => prevMonthKey(v.year, v.month));
  const next = () => setView((v) => nextMonthKey(v.year, v.month));

  // scroll grid into view not needed; mobile agenda-first below grid.

  return (
    <div className="mx-auto max-w-6xl">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Calendar</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">Kalender</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tanggal rencana <span className="font-medium">dot</span>; deadline <span className="font-medium">cincin</span>. Warna kategori + nama. Zona {timezone}.
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Lihat rencana dan batas waktu dalam satu tempat. Jadwalkan ulang dengan mudah agar hari terasa lebih realistis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Tambah task</Button>
        </div>
      </div>

      {/* month nav */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={prev} aria-label="Bulan sebelumnya"><ChevronLeft className="h-4 w-4" /></Button>
          <span className="min-w-[10ch] text-center font-serif text-lg tracking-tight text-ink" aria-live="polite">
            {MONTH_LABELS_ID[month - 1]} {year}
          </span>
          <Button variant="outline" size="sm" onClick={next} aria-label="Bulan berikutnya"><ChevronRight className="h-4 w-4" /></Button>
        </div>
        <Button variant="ghost" size="sm" onClick={goToToday}><RotateCcw className="h-4 w-4" /> Kembali ke hari ini</Button>
      </div>

      {/* legend */}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden /> Tanggal rencana</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-primary" aria-hidden /> Deadline</span>
        <span>Hari ini ditandai kotak.</span>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* month grid */}
        <section aria-label={`Kalender ${MONTH_LABELS_ID[month - 1]} ${year}`} className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="grid grid-cols-7 border-b border-border bg-muted/50 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {WEEKDAY_LABELS_ID.map((d) => <div key={d} className="px-1 py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((cell) => {
              const ind = indicatorsForDate(tasks, cell.date);
              const selected = cell.date === selectedDate;
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setSelectedDate(cell.date)}
                  aria-pressed={selected}
                  aria-label={`${cell.date}${cell.isToday ? " (hari ini)" : ""}${ind.hasPlanned ? ", ada tanggal rencana" : ""}${ind.hasDeadline ? ", ada deadline" : ""}`}
                  className={[
                    "relative flex min-h-[64px] flex-col items-start gap-1 border-b border-r border-border p-1.5 text-left transition-colors sm:min-h-[88px]",
                    cell.inMonth ? "bg-surface" : "bg-muted/30 text-muted-foreground",
                    selected ? "ring-2 ring-inset ring-primary" : "hover:bg-muted",
                    cell.isToday ? "font-semibold" : "",
                  ].join(" ")}
                >
                  <span className={["inline-flex h-6 w-6 items-center justify-center rounded-md text-xs", cell.isToday ? "bg-primary text-primary-foreground" : "text-ink"].join(" ")}>
                    {cell.day}
                  </span>
                  {/* indicators */}
                  <span className="flex items-center gap-1">
                    {ind.hasPlanned ? <span className="h-1.5 w-1.5 rounded-full bg-primary" title="Tanggal rencana" aria-hidden /> : null}
                    {ind.hasDeadline ? <span className="h-2.5 w-2.5 rounded-full border-2 border-primary" title="Deadline" aria-hidden /> : null}
                  </span>
                  {/* category dots (max 3) */}
                  <span className="flex flex-wrap items-center gap-0.5">
                    {categoryDotsOn(tasks, cell.date).slice(0, 3).map((color, i) => (
                      <span key={`${cell.date}-${i}`} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* selected day panel */}
        <aside aria-label="Agenda hari terpilih" className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg tracking-tight text-ink">{formatSelected(selectedDate)}</h2>
            <Button variant="outline" size="sm" onClick={() => setAddOpen(true)} aria-label="Tambah task pada tanggal ini"><Plus className="h-4 w-4" /></Button>
          </div>

          <AnimatePresence mode="popLayout" initial={false}>
            {dayTasks.length === 0 ? (
              <p key="empty" className="mt-3 text-sm text-muted-foreground">Tidak ada task pada hari ini. Tambahkan task.</p>
            ) : (
              <ul key="list" className="mt-3 grid gap-2">
                {dayTasks.map((task) => (
                  <motion.li
                    key={task.id}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    <DayTask task={task} timezone={timezone} pending={pending} onReschedule={(d) => reschedule(task.id, d)} />
                  </motion.li>
                ))}
              </ul>
            )}
          </AnimatePresence>

          <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Tambah task tanggal ini</Button>
        </aside>
      </div>

      {/* mobile agenda (agenda-first fallback) */}
      <section className="mt-4 rounded-2xl border border-border bg-surface p-4 lg:hidden" aria-label="Agenda bulan (mobile)">
        <h2 className="font-serif text-lg tracking-tight text-ink">Agenda {MONTH_LABELS_ID[month - 1]}</h2>
        <p className="mt-1 text-xs text-muted-foreground">Ketuk tanggal di grid untuk melihat detail. Tidak ada scroll horizontal.</p>
      </section>

      {/* add task dialog: planned_date prefilled with selected date; due date separate */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tambah task · {formatSelected(selectedDate)}</DialogTitle>
            <DialogDescription>Tanggal rencana terisi dengan tanggal terpilih. Deadline (due date) terpisah.</DialogDescription>
          </DialogHeader>
          <TaskForm
            categories={categories}
            defaultValues={{ planned_date: selectedDate }}
            submitLabel="Buat task"
            busy={pending}
            onCancel={() => setAddOpen(false)}
            onSubmit={async (values) => {
              const res = await createTask(values);
              if (res.status === "error") { toast.error(res.message); return; }
              toast.success(res.message);
              setAddOpen(false);
              router.refresh();
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );

  function reschedule(taskId: string, plannedDate: string | null) {
    startTransition(async () => {
      const res = await rescheduleTask({ id: taskId, planned_date: plannedDate });
      if (res.status === "error") { toast.error(res.message); return; }
      toast.success(res.message);
      router.refresh();
    });
  }
}

function DayTask({ task, timezone, pending, onReschedule }: { task: Task; timezone: string; pending: boolean; onReschedule: (date: string | null) => void }) {
  const [date, setDate] = useState<string>(task.planned_date ?? "");
  const completed = task.status === "completed";
  const overdue = isOverdue(task, timezone);
  const onDate = task.planned_date === null && task.due_date !== null ? "deadline" : "planned";

  return (
    <div className={["rounded-xl border border-border bg-surface p-2.5", completed ? "opacity-70" : ""].join(" ")}>
      <div className="flex items-start gap-2">
        {completed ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label="Selesai" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
        <div className="min-w-0 flex-1">
          <Link href={`/tasks/${task.id}`} className={["block truncate text-sm font-medium text-ink hover:underline", completed ? "text-muted-foreground line-through" : ""].join(" ")}>
            {task.title}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
            {task.category ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border px-1.5 py-0.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR_VAR[task.category.color] }} aria-hidden /> {task.category.name}
              </span>
            ) : null}
            <PriorityBadge priority={task.priority} size="sm" showLabel={false} animate={false} />
            <span>{STATUS_LABEL[task.status]}</span>
            {/* planned vs due distinction */}
            {task.planned_date ? <span className="inline-flex items-center gap-1"><CalendarClock className="h-3 w-3" aria-hidden /> Rencana {task.planned_date}</span> : null}
            {task.due_date ? <span className={["inline-flex items-center gap-1", overdue ? "text-danger" : ""].join(" ")}><Clock className="h-3 w-3" aria-hidden /> Deadline {task.due_date}{task.due_time ? ` ${formatTime(task.due_time)}` : ""}{overdue ? " · terlambat" : ""}</span> : null}
          </div>
        </div>
        <Link href={`/tasks/${task.id}`} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-ink" aria-label={`Buka task "${task.title}"`}><Pencil className="h-3.5 w-3.5" aria-hidden /></Link>
      </div>

      {/* reschedule (planned date; due date untouched). Always available, not only drag. */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <label className="sr-only" htmlFor={`resched-${task.id}`}>Pindahkan tanggal rencana</label>
        <Input id={`resched-${task.id}`} type="date" className="h-8 w-auto" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Tanggal rencana baru" />
        <Button type="button" variant="outline" size="sm" disabled={pending || date === (task.planned_date ?? "")} onClick={() => onReschedule(date || null)}>
          <MoveRight className="h-3.5 w-3.5" /> Pindahkan
        </Button>
        <span className="text-[10px] text-muted-foreground">{onDate === "deadline" ? "(tampil karena deadline)" : ""}</span>
      </div>
    </div>
  );
}

function categoryDotsOn(tasks: Task[], date: string): string[] {
  const seen = new Set<string>();
  for (const t of tasksOnDate(tasks, date)) {
    if (t.category) seen.add(CATEGORY_COLOR_VAR[t.category.color]);
  }
  return [...seen];
}

function taskSortKey(t: Task): string {
  // planned first, then due, keep stable
  const p = t.planned_date ?? t.due_date ?? "9999-99-99";
  return `${p}|${t.title}`;
}

function formatSelected(dateOnly: string): string {
  const { year, month, day } = parseDateOnly(dateOnly);
  const d = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}
