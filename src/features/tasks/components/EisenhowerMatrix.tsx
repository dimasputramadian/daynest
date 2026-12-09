"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { motion, AnimatePresence } from "motion/react";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import {
  CheckCircle2, Circle, Clock, CalendarClock, Pencil, Plus, GripVertical, Inbox, RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { CompletionCheckbox } from "@/features/tasks/components/CompletionCheckbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { createTask, setTaskPriority, setTaskStatus } from "@/features/tasks/actions";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { PriorityBadge } from "@/features/tasks/components/PriorityBadge";
import { formatDateOnly, formatTime, CATEGORY_COLOR_VAR, STATUS_LABEL } from "@/features/tasks/format";
import { isOverdue } from "@/features/tasks/time";
import {
  PRIORITY_LABEL, PRIORITY_MEANING, PRIORITY_LEVELS, QUADRANT, UNPRIORITIZED_LABEL, isPriorityLevel,
  type PriorityValue,
} from "@/features/tasks/priority";
import {
  DATE_FILTERS, MATRIX_BUCKETS, compareMatrixTasks, groupByBucket, isDateFilter, matchesCategoryFilter, matchesDateFilter,
  type DateFilter, type MatrixBucket,
} from "@/features/tasks/matrix";
import type { Category, Task } from "@/features/tasks/types";

const QUADRANT_CLASS: Record<MatrixBucket, string> = {
  P1: "border-[#E3C0AF] bg-[#F3E2DA]/40 dark:border-[#5E3B30] dark:bg-[#3A2A24]/40",
  P2: "border-[#C7D4BC] bg-[#E4EADF]/40 dark:border-[#455A46] dark:bg-[#2A362B]/40",
  P3: "border-[#E2D0A8] bg-[#F4EAD3]/40 dark:border-[#5E5230] dark:bg-[#3A3322]/40",
  P4: "border-[#CBD2C8] bg-[#E9ECE7]/40 dark:border-[#4A554B] dark:bg-[#303631]/40",
  unprioritized: "border-border bg-surface",
};

const DATE_FILTER_LABEL: Record<string, string> = {
  all: "Semua tanggal",
  today: "Hari ini",
  overdue: "Terlambat",
  scheduled: "Terjadwal",
  unscheduled: "Tanpa tanggal",
};

function bucketToPriority(bucket: string): PriorityValue | undefined {
  if (bucket === "unprioritized") return null;
  return isPriorityLevel(bucket) ? bucket : undefined;
}

function isMatrixBucket(v: string): v is MatrixBucket {
  return (MATRIX_BUCKETS as readonly string[]).includes(v);
}

export function EisenhowerMatrix({
  initialTasks, categories, timezone, today,
}: {
  initialTasks: Task[]; categories: Category[]; timezone: string; today: string;
}) {
  const router = useRouter();
  const reduce = useEffectiveReducedMotion();
  const [pending, startTransition] = useTransition();

  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  // Re-sync when server revalidation provides fresh data (React derived-state pattern; no effect).
  const [syncedFrom, setSyncedFrom] = useState<Task[]>(initialTasks);
  if (initialTasks !== syncedFrom) {
    setSyncedFrom(initialTasks);
    setTasks(initialTasks);
  }

  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [customDate, setCustomDate] = useState<string>("");
  const [showCompleted, setShowCompleted] = useState(false);

  const [activeId, setActiveId] = useState<string | null>(null);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddPriority, setQuickAddPriority] = useState<PriorityValue>(null);
  const [quickAddTitle, setQuickAddTitle] = useState("");
  const [quickAddDate, setQuickAddDate] = useState("");
  const [quickAddBusy, setQuickAddBusy] = useState(false);

  const effectiveDateFilter: DateFilter = useMemo<DateFilter>(() => {
    if (customDate) return `date:${customDate}`;
    return dateFilter;
  }, [customDate, dateFilter]);

  // ---- filtered + grouped ----
  const filtered = useMemo(() => {
    return tasks
      .filter((t) => (showCompleted ? true : t.status !== "completed"))
      .filter((t) => matchesCategoryFilter(t, filterCategory))
      .filter((t) => matchesDateFilter(t, effectiveDateFilter, today, timezone))
      .sort(compareMatrixTasks);
  }, [tasks, showCompleted, filterCategory, effectiveDateFilter, today, timezone]);

  const groups = useMemo(() => groupByBucket(filtered), [filtered]);
  const totalShown = filtered.length;

  // ---- drag & drop ----
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const moveTask = useCallback(
    (taskId: string, nextPriority: PriorityValue) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task || task.priority === nextPriority) return;

      const previous = tasks; // snapshot for rollback
      setTasks(tasks.map((t) => (t.id === taskId ? { ...t, priority: nextPriority } : t))); // optimistic

      startTransition(async () => {
        const res = await setTaskPriority({ id: taskId, priority: nextPriority });
        if (res.status === "error") {
          setTasks(previous); // rollback optimistic update
          toast.error(res.message || "Prioritas belum berubah.");
        } else {
          toast.success(nextPriority ? `Dipindahkan ke ${nextPriority} · ${PRIORITY_LABEL[nextPriority]}.` : `Dipindahkan ke ${UNPRIORITIZED_LABEL}.`);
          router.refresh();
        }
      });
    },
    [router, tasks],
  );

  const toggleComplete = useCallback(
    (task: Task) => {
      const nextStatus = task.status === "completed" ? "pending" : "completed";
      const previous = tasks;
      setTasks(
        tasks.map((t) =>
          t.id === task.id ? { ...t, status: nextStatus, completed_at: nextStatus === "completed" ? new Date().toISOString() : null } : t,
        ),
      );
      startTransition(async () => {
        const res = await setTaskStatus({ id: task.id, status: nextStatus });
        if (res.status === "error") {
          setTasks(previous);
          toast.error(res.message);
        } else {
          toast.success(res.message);
          router.refresh();
        }
      });
    },
    [router, tasks],
  );

  const onDragStart = (event: DragStartEvent) => setActiveId(String(event.active.id));

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;
    const overId = String(over.id);
    const taskId = String(active.id);
    if (!isMatrixBucket(overId)) return;
    const next = bucketToPriority(overId);
    if (next === undefined) return;
    moveTask(taskId, next);
  };

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) ?? null : null;

  // ---- quick add ----
  const openQuickAdd = (priority: PriorityValue) => {
    setQuickAddPriority(priority);
    setQuickAddTitle("");
    setQuickAddDate("");
    setQuickAddOpen(true);
  };

  const submitQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickAddTitle.trim();
    if (!title || !quickAddDate) return;
    setQuickAddBusy(true);
    const res = await createTask({ title, priority: quickAddPriority ?? null, due_date: quickAddDate });
    setQuickAddBusy(false);
    if (res.status === "error") { toast.error(res.message); return; }
    toast.success(res.message);
    setQuickAddOpen(false);
    router.refresh();
  };

  // Full create dialog (optional richer form)
  const [fullAddOpen, setFullAddOpen] = useState(false);

  return (
    <div className="mx-auto max-w-6xl">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Eisenhower Matrix</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">Matrix Prioritas</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Susun task berdasarkan dua pertanyaan: penting? mendesak? Seret task antar-kuadran, atau gunakan menu
            <span className="font-medium"> Pindahkan ke…</span>. Deadline tidak otomatis menentukan prioritas; overdue tidak otomatis menjadi P1. Bantu memilih hal yang penting dulu tanpa membebani.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => openQuickAdd(null)}><Plus className="h-4 w-4" /> Tambah cepat</Button>
          <Button onClick={() => { setFullAddOpen(true); }}><Plus className="h-4 w-4" /> Task baru</Button>
        </div>
      </div>

      {/* filters */}
      <section aria-label="Filter matrix" className="mt-5 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Kategori
            <select aria-label="Filter kategori" className={selectClass} value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
              <option value="all">Semua kategori</option>
              <option value="none">Belum dikelompokkan</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Tanggal
            <select aria-label="Filter tanggal" className={selectClass} value={dateFilter} onChange={(e) => { const v = e.target.value; setDateFilter(isDateFilter(v) ? v : "all"); }}>
              {DATE_FILTERS.map((f) => <option key={f} value={f}>{DATE_FILTER_LABEL[f]}</option>)}
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Tanggal spesifik
            <Input type="date" aria-label="Filter tanggal spesifik" className="h-9 w-auto" value={customDate} onChange={(e) => setCustomDate(e.target.value)} />
          </label>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Checkbox checked={showCompleted} onChange={(e) => setShowCompleted(e.target.checked)} />
            Tampilkan selesai
          </label>

          <span className="ml-auto text-xs tabular-nums text-muted-foreground">{totalShown} task</span>
          {(filterCategory !== "all" || dateFilter !== "all" || customDate || showCompleted) ? (
            <Button variant="ghost" size="sm" onClick={() => { setFilterCategory("all"); setDateFilter("all"); setCustomDate(""); setShowCompleted(false); }}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          ) : null}
        </div>
      </section>

      {/* keyboard hint */}
      <p className="mt-3 text-xs text-muted-foreground">
        Keyboard: fokus pegangan <span className="font-medium">⠿</span>, tekan Spasi untuk mengangkat, panah untuk memindahkan, Spasi untuk meletakkan, Esc untuk batal.
        Alternatif non-drag: menu <span className="font-medium">Pindahkan ke…</span> pada setiap task.
      </p>

      {totalShown === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
          <p className="font-serif text-xl tracking-tight text-ink">Matrix masih kosong</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Tambahkan task lalu tentukan prioritasnya, atau ubah filter.</p>
        </div>
      ) : null}

      {/* DnD + 2x2 + unprioritized tray */}
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {PRIORITY_LEVELS.map((level) => (
            <Quadrant
              key={level}
              bucket={level}
              title={QUADRANT[level].title}
              hint={QUADRANT[level].hint}
              meaning={PRIORITY_MEANING[level]}
              tasks={groups[level]}
              timezone={timezone}
              reduce={Boolean(reduce)}
              pending={pending}
              onMove={moveTask}
              onToggle={toggleComplete}
              onQuickAdd={() => openQuickAdd(level)}
            />
          ))}
        </div>

        {/* Unprioritized section */}
        <Quadrant
          bucket="unprioritized"
          title={UNPRIORITIZED_LABEL}
          hint="Belum ditentukan prioritas"
          meaning="Task tanpa prioritas. Tetap bagian dari task list; tidak wajib diprioritaskan."
          tasks={groups.unprioritized}
          timezone={timezone}
          reduce={Boolean(reduce)}
          pending={pending}
          onMove={moveTask}
          onToggle={toggleComplete}
          onQuickAdd={() => openQuickAdd(null)}
          unprioritizedTray
          className="mt-4"
        />

        <DragOverlay dropAnimation={reduce ? null : undefined}>
          {activeTask ? <TaskCardBody task={activeTask} timezone={timezone} dragging /> : null}
        </DragOverlay>
      </DndContext>

      {/* Quick Add dialog (with dialog transitions) */}
      <Dialog open={quickAddOpen} onOpenChange={setQuickAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah cepat</DialogTitle>
            <DialogDescription>
              Task baru akan ditempatkan di {quickAddPriority ? `${quickAddPriority} · ${PRIORITY_LABEL[quickAddPriority]}` : UNPRIORITIZED_LABEL}. Prioritas bisa diubah kapan saja.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitQuickAdd} className="grid gap-3">
            <label className="grid gap-1.5 text-sm">
              Judul
              <Input autoFocus required value={quickAddTitle} onChange={(e) => setQuickAddTitle(e.target.value)} placeholder="Apa yang ingin kamu kerjakan?" aria-label="Judul task" />
            </label>
            <label className="grid gap-1.5 text-sm">
              Tanggal deadline
              <Input type="date" required value={quickAddDate} onChange={(e) => setQuickAddDate(e.target.value)} />
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setQuickAddOpen(false)}>Batal</Button>
              <Button type="submit" disabled={quickAddBusy || quickAddTitle.trim() === ""}>{quickAddBusy ? "Menyimpan…" : "Tambahkan"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Full task dialog */}
      <Dialog open={fullAddOpen} onOpenChange={setFullAddOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Task baru</DialogTitle>
            <DialogDescription>Isi detail task. Kuadran diisi lewat Prioritas.</DialogDescription>
          </DialogHeader>
          <TaskForm
            categories={categories}
            submitLabel="Buat task"
            busy={pending}
            onCancel={() => setFullAddOpen(false)}
            onSubmit={async (values) => {
              const res = await createTask(values);
              if (res.status === "error") { toast.error(res.message); return; }
              toast.success(res.message);
              setFullAddOpen(false);
              router.refresh();
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ----------------------------- Quadrant -----------------------------

function Quadrant({
  bucket, title, hint, meaning, tasks, timezone, reduce, pending, onMove, onToggle, onQuickAdd, unprioritizedTray, className,
}: {
  bucket: MatrixBucket;
  title: string;
  hint: string;
  meaning: string;
  tasks: Task[];
  timezone: string;
  reduce: boolean;
  pending: boolean;
  onMove: (taskId: string, priority: PriorityValue) => void;
  onToggle: (task: Task) => void;
  onQuickAdd: () => void;
  unprioritizedTray?: boolean;
  className?: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: bucket });
  const doneCount = tasks.filter((t) => t.status === "completed").length;

  return (
    <section
      ref={setNodeRef}
      role="region"
      aria-label={`${title}. ${hint}`}
      aria-roledescription="kuadran"
      className={cn(
        "flex min-h-[180px] flex-col rounded-2xl border p-3 transition-colors",
        QUADRANT_CLASS[bucket],
        isOver && "ring-2 ring-primary ring-offset-2 ring-offset-canvas",
        className,
      )}
    >
      <header className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-sans text-sm font-semibold text-ink">{title}</h2>
          <p className="text-[11px] text-muted-foreground">{hint}</p>
          <p className="sr-only">{meaning}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground" aria-label={`${tasks.length} task`}>
            {doneCount > 0 ? `${doneCount}/${tasks.length}` : tasks.length}
          </span>
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label={`Tambah task di ${title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface text-muted-foreground transition-colors hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </header>

      <motion.ul layout={!reduce} className="grid flex-1 content-start gap-2">
        <AnimatePresence initial={false}>
          {tasks.length === 0 ? (
            <li className="rounded-lg border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
              Belum ada task di sini.
            </li>
          ) : (
            tasks.map((task) => (
              <TaskCard key={task.id} task={task} timezone={timezone} reduce={reduce} pending={pending} onMove={onMove} onToggle={onToggle} bucket={bucket} />
            ))
          )}
        </AnimatePresence>
      </motion.ul>

      {unprioritizedTray ? (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Inbox className="h-3.5 w-3.5" aria-hidden /> Task tanpa prioritas tetap di sini; seret ke kuadran atau pakai menu.</p>
      ) : null}
    </section>
  );
}

// ----------------------------- Task card -----------------------------

function TaskCard({
  task, timezone, reduce, pending, onMove, onToggle, bucket,
}: {
  task: Task; timezone: string; reduce: boolean; pending: boolean;
  onMove: (taskId: string, priority: PriorityValue) => void; onToggle: (task: Task) => void; bucket: MatrixBucket;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, data: { bucket } });
  const completed = task.status === "completed";

  return (
    <motion.li
      ref={setNodeRef}
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, scale: 0.98 }}
      animate={{ opacity: isDragging ? 0.4 : 1, scale: 1 }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
      transition={reduce ? { duration: 0 } : { duration: 0.18, ease: "easeOut" }}
      className={cn("rounded-xl border border-border bg-surface p-2.5 shadow-sm transition-shadow", isDragging && "opacity-40", completed && "opacity-70")}
      style={{ touchAction: "manipulation" }}
    >
      {/* drag handle (keyboard accessible) + body */}
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-0.5 inline-flex h-7 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          aria-label={`Seret task "${task.title}"`}
          style={{ touchAction: "none" }}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>

        <div className="min-w-0 flex-1">
          <TaskCardBody task={task} timezone={timezone} />
        </div>
      </div>

      {/* contextual actions + non-drag alternative */}
      <div className="mt-2 flex flex-wrap items-center gap-2 pl-9">
        <CompletionCheckbox
          checked={completed}
          disabled={pending}
          onChange={() => onToggle(task)}
          ariaLabel={completed ? `Buka kembali "${task.title}"` : `Tandai "${task.title}" selesai`}
        />
        <label className="sr-only" htmlFor={`move-${task.id}`}>Pindahkan ke kuadran</label>
        <select
          id={`move-${task.id}`}
          aria-label={`Pindahkan "${task.title}" ke kuadran`}
          className={cn(selectClass, "h-8 max-w-[180px] flex-1")}
          value={task.priority ?? ""}
          disabled={pending}
          onChange={(e) => {
            const v = e.target.value;
            onMove(task.id, v === "" ? null : isPriorityLevel(v) ? v : null);
          }}
        >
          <option value="">{UNPRIORITIZED_LABEL}</option>
          {PRIORITY_LEVELS.map((p) => <option key={p} value={p}>{p} · {PRIORITY_LABEL[p]}</option>)}
        </select>

        <Link href={`/tasks/${task.id}`} className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2 text-[11px] font-medium text-ink transition-colors hover:bg-muted">
          <Pencil className="h-3.5 w-3.5" aria-hidden /> <span className="sr-only sm:not-sr-only">Detail</span>
        </Link>
      </div>
    </motion.li>
  );
}

// Exported pieces for reuse/testing.
export function TaskCardBody({
  task, timezone, dragging,
}: { task: Task; timezone: string; dragging?: boolean }) {
  const completed = task.status === "completed";
  const overdue = isOverdue(task, timezone);
  const dateLabel = task.planned_date ? `Rencana ${formatDateOnly(task.planned_date)}` : task.due_date ? `Deadline ${formatDateOnly(task.due_date)}${task.due_time ? ` ${formatTime(task.due_time)}` : ""}` : null;

  return (
    <div className={cn("min-w-0", dragging && "opacity-90")}>
      <div className="flex items-start gap-1.5">
        <span className={cn("block truncate text-sm font-medium text-ink", completed && "text-muted-foreground line-through")}>{task.title}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
        {task.category ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-border px-1.5 py-0.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR_VAR[task.category.color] }} aria-hidden />
            {task.category.name}
          </span>
        ) : null}
        <PriorityBadge priority={task.priority} size="sm" showLabel={false} animate={false} />
        <span className={cn("inline-flex items-center gap-1", completed ? "text-success" : "")}>
          {completed ? <CheckCircle2 className="h-3 w-3" aria-hidden /> : <Circle className="h-3 w-3" aria-hidden />}
          {STATUS_LABEL[task.status]}
        </span>
        {dateLabel ? (
          <span className={cn("inline-flex items-center gap-1", overdue ? "text-danger" : "")}>
            {task.planned_date ? <CalendarClock className="h-3 w-3" aria-hidden /> : <Clock className="h-3 w-3" aria-hidden />}
            {dateLabel}{overdue ? " · terlambat" : ""}
          </span>
        ) : null}
        {!completed ? <span className="sr-only">Belum selesai</span> : null}
      </div>
    </div>
  );
}

// Complete toggle used inside card (rendered in accessible row). Kept separate for clarity.
export function CompleteButton({ task, pending, onToggle }: { task: Task; pending: boolean; onToggle: (t: Task) => void }) {
  const completed = task.status === "completed";
  return (
    <Checkbox
      checked={completed}
      disabled={pending}
      onChange={() => onToggle(task)}
      aria-label={completed ? `Buka kembali "${task.title}"` : `Tandai "${task.title}" selesai`}
    />
  );
}

const selectClass =
  "h-9 rounded-[10px] border border-border bg-surface px-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring";

