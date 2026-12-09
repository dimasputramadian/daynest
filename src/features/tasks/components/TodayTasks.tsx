"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, CheckCircle2, AlertTriangle, ArrowRight, Inbox, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CompletionCheckbox } from "@/features/tasks/components/CompletionCheckbox";
import { createTask, setTaskStatus } from "@/features/tasks/actions";
import { formatTime, subtaskProgress, CATEGORY_COLOR_VAR } from "@/features/tasks/format";
import { PriorityBadge } from "@/features/tasks/components/PriorityBadge";
import type { Task } from "@/features/tasks/types";

export function TodayTasks({
  today, todayTasks, overdue, completedToday, inboxCount,
}: {
  today: string; todayTasks: Task[]; overdue: Task[]; completedToday: Task[]; inboxCount: number;
}) {
  const [pending, startTransition] = useTransition();
  const [quickTitle, setQuickTitle] = useState("");
  const [dueDate, setDueDate] = useState(today);

  // Phase 3: count each unique task once; completed tasks not double-counted across groups.
  const uniqueTodayIds = new Set(todayTasks.map((t) => t.id));
  const uniqueCompletedIds = new Set(completedToday.map((t) => t.id).filter((id) => !uniqueTodayIds.has(id)));
  const progressTotal = uniqueTodayIds.size + uniqueCompletedIds.size;
  const progressDone = uniqueCompletedIds.size;
  const pct = progressTotal === 0 ? 0 : Math.round((progressDone / progressTotal) * 100);

  const submitQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title || !dueDate) return;
    startTransition(async () => {
      const res = await createTask({ title, due_date: dueDate });
      if (res.status === "error") toast.error(res.message); else { toast.success(res.message); setQuickTitle(""); }
    });
  };

  const toggle = (task: Task) => {
    startTransition(async () => {
      const res = await setTaskStatus({ id: task.id, status: task.status === "completed" ? "pending" : "completed" });
      if (res.status === "error") toast.error(res.message); else toast.success(res.message);
    });
  };

  return (
    <div className="mt-8 space-y-6">
      {/* quick add */}
      <form onSubmit={submitQuickAdd} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="grid min-w-0 flex-1 gap-1.5 text-sm font-medium">
          Judul tugas
          <Input value={quickTitle} onChange={(e) => setQuickTitle(e.target.value)} placeholder="Apa yang ingin kamu selesaikan?" required />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          Tanggal deadline
          <Input type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </label>
        <Button type="submit" disabled={pending || quickTitle.trim() === ""}><Plus className="h-4 w-4" /> Tambah cepat</Button>
      </form>

      {/* progress */}
      <section className="rounded-[20px] border border-border bg-surface px-6 py-5">
        <div className="flex items-center justify-between gap-3">
          <p className="font-sans text-sm font-semibold text-ink">Progres hari ini</p>
          <span className="text-xs text-muted-foreground tabular-nums">{progressDone}/{progressTotal} selesai</span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {progressTotal === 0 ? "Belum ada task hari ini. Tambahkan satu langkah kecil." : pct === 100 ? "Semua task hari ini selesai. Istirahat sebentar." : "Satu hal pada satu waktu."}
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* today's tasks */}
        <section className="rounded-[20px] border border-border bg-surface px-5 py-5">
          <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-ink"><CalendarClock className="h-4 w-4" /> Task hari ini</h2>
          {todayTasks.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Tidak ada task terjadwal hari ini.</p>
          ) : (
            <ul className="mt-3 grid gap-2">{todayTasks.map((t) => <TaskItem key={t.id} task={t} pending={pending} onToggle={() => toggle(t)} />)}</ul>
          )}
        </section>

        {/* overdue */}
        <section className="rounded-[20px] border border-border bg-surface px-5 py-5">
          <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-ink"><AlertTriangle className="h-4 w-4 text-danger" /> Terlambat</h2>
          {overdue.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Tidak ada task terlambat. Bagus.</p>
          ) : (
            <ul className="mt-3 grid gap-2">{overdue.map((t) => <TaskItem key={t.id} task={t} pending={pending} onToggle={() => toggle(t)} overdue />)}</ul>
          )}
        </section>
      </div>

      {/* completed today */}
      <section className="rounded-[20px] border border-border bg-surface px-5 py-5">
        <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-ink"><CheckCircle2 className="h-4 w-4 text-success" /> Selesai hari ini</h2>
        {completedToday.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Belum ada task yang diselesaikan hari ini.</p>
        ) : (
          <ul className="mt-3 grid gap-2">{completedToday.map((t) => <TaskItem key={t.id} task={t} pending={pending} onToggle={() => toggle(t)} completed />)}</ul>
        )}
      </section>

      {/* links */}
      <div className="flex flex-wrap gap-3">
        <Link href="/tasks" className="inline-flex items-center gap-1 text-sm font-medium text-ink hover:underline">Semua task <ArrowRight className="h-4 w-4" /></Link>
        <Link href="/tasks/matrix" className="inline-flex items-center gap-1 text-sm font-medium text-ink hover:underline">Eisenhower Matrix <ArrowRight className="h-4 w-4" /></Link>
        <Link href="/tasks/inbox" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-ink"><Inbox className="h-4 w-4" /> Inbox{inboxCount > 0 ? ` (${inboxCount})` : ""}</Link>
        <Link href="/tasks/upcoming" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-ink"><CalendarClock className="h-4 w-4" /> Mendatang</Link>
      </div>
    </div>
  );
}

function TaskItem({ task, pending, onToggle, overdue, completed }: { task: Task; pending: boolean; onToggle: () => void; overdue?: boolean; completed?: boolean }) {
  const progress = subtaskProgress(task.subtasks);
  const isCompleted = task.status === "completed";
  return (
    <li className="flex items-start gap-2 rounded-lg border border-border/60 px-2 py-2">
      <CompletionCheckbox checked={isCompleted} disabled={pending} onChange={onToggle} ariaLabel={isCompleted ? `Buka kembali "${task.title}"` : `Tandai "${task.title}" selesai`} className="mt-0.5 inline-flex" />
      <div className="min-w-0 flex-1">
        <Link href={`/tasks/${task.id}`} className={`block truncate text-sm ${isCompleted ? "text-muted-foreground line-through" : "text-ink hover:underline"}`}>{task.title}</Link>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <PriorityBadge priority={task.priority} size="sm" showLabel={false} animate={false} />{task.category ? <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR_VAR[task.category.color] }} aria-hidden />{task.category.name}</span> : null}
          {task.due_time ? <span>{formatTime(task.due_time)}</span> : null}
          {overdue ? <span className="text-danger">terlambat</span> : null}
          {progress.total > 0 ? <span>{progress.done}/{progress.total} subtask</span> : null}
          {completed ? null : null}
        </div>
      </div>
    </li>
  );
}
