"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "motion/react";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { CheckCircle2, Circle, GripVertical, ArrowUp, ArrowDown, X, Plus, ExternalLink, Search, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { PriorityBadge } from "@/features/tasks/components/PriorityBadge";
import { setTaskStatus } from "@/features/tasks/actions";
import { addDailyPlanTask, removeDailyPlanTask, reorderDailyPlan } from "@/features/planning/actions";
import { moveTaskToPosition, DAILY_PLAN_MAX_ITEMS, type DailyPlan } from "@/features/planning/types";
import { cn } from "@/lib/utils";
import { CATEGORY_COLOR_VAR, formatDateOnly } from "@/features/tasks/format";
import type { Task } from "@/features/tasks/types";

/**
 * Daily Top Three (FR-10). Max 3 per local day; optional; no duplicates; no productivity score.
 * Does NOT change task priority. Removing a slot does NOT delete the task.
 * Reordering uses atomic server RPC + optimistic update with rollback. No Start Focus (Phase 4).
 */
export function DailyTopThree({
  plan, allTasks, timezone, today,
}: {
  plan: DailyPlan; allTasks: Task[]; timezone: string; today: string;
}) {
  const router = useRouter();
  const reduce = useEffectiveReducedMotion();
  const [pending, startTransition] = useTransition();

  // local ordered task ids (optimistic), synced from server plan
  const serverOrderedIds = useMemo(
    () => plan.items.map((i) => i.task_id),
    [plan.items],
  );
  const [orderedIds, setOrderedIds] = useState<string[]>(serverOrderedIds);
  const [syncedFrom, setSyncedFrom] = useState<string[]>(serverOrderedIds);
  if (serverOrderedIds.join("|") !== syncedFrom.join("|")) {
    setSyncedFrom(serverOrderedIds);
    setOrderedIds(serverOrderedIds);
  }

  const taskById = useMemo(() => new Map(allTasks.map((t) => [t.id, t])), [allTasks]);
  const selectedTasks = orderedIds.map((id) => taskById.get(id)).filter((t): t is Task => Boolean(t));

  const [activeId, setActiveId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // ---- candidates for picker: not already selected ----
  const candidates = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return allTasks
      .filter((t) => t.status !== "completed" || orderedIds.includes(t.id))
      .filter((t) => !orderedIds.includes(t.id))
      .filter((t) => !q || t.title.toLowerCase().includes(q))
      .sort((a, b) => a.title.localeCompare(b.title, "id-ID"));
  }, [allTasks, orderedIds, pickerQuery]);

  const canAdd = orderedIds.length < DAILY_PLAN_MAX_ITEMS;

  // ---- mutations ----
  const persistOrder = useCallback(
    (nextOrderedIds: string[], previous: string[]) => {
      setOrderedIds(nextOrderedIds);
      startTransition(async () => {
        const res = await reorderDailyPlan({ orderedTaskIds: nextOrderedIds });
        if (res.status === "error") {
          setOrderedIds(previous); // rollback
          toast.error(res.message || "Urutan belum berubah.");
        } else {
          router.refresh();
        }
      });
    },
    [router],
  );

  const addTask = useCallback(
    (taskId: string) => {
      if (orderedIds.includes(taskId)) { toast.error("Task sudah ada di Daily Top Three."); return; }
      if (orderedIds.length >= DAILY_PLAN_MAX_ITEMS) { toast.error("Daily Top Three maksimal tiga task per hari."); return; }
      startTransition(async () => {
        const res = await addDailyPlanTask({ taskId });
        if (res.status === "error") { toast.error(res.message); return; }
        toast.success(res.message);
        setPickerOpen(false);
        router.refresh();
      });
    },
    [orderedIds, router, setPickerOpen],
  );

  const removeTask = useCallback(
    (taskId: string) => {
      const previous = orderedIds;
      setOrderedIds(orderedIds.filter((id) => id !== taskId));
      startTransition(async () => {
        const res = await removeDailyPlanTask({ taskId });
        if (res.status === "error") { setOrderedIds(previous); toast.error(res.message); return; }
        toast.success(res.message);
        router.refresh();
      });
    },
    [orderedIds, router],
  );

  const move = useCallback(
    (taskId: string, toPosition: number) => {
      const next = moveTaskToPosition(orderedIds, taskId, toPosition);
      if (!next) return;
      persistOrder(next, orderedIds);
    },
    [orderedIds, persistOrder],
  );

  const toggleComplete = useCallback(
    (task: Task) => {
      const nextStatus = task.status === "completed" ? "pending" : "completed";
      startTransition(async () => {
        const res = await setTaskStatus({ id: task.id, status: nextStatus });
        if (res.status === "error") toast.error(res.message); else { toast.success(res.message); router.refresh(); }
      });
    },
    [router],
  );

  // ---- dnd ----
  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));
  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const oldIndex = orderedIds.indexOf(String(active.id));
    const newIndex = orderedIds.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;
    const next = arrayMove(orderedIds, oldIndex, newIndex);
    persistOrder(next, orderedIds);
  };
  const activeTask = activeId ? taskById.get(activeId) ?? null : null;
  const emptySlots = Math.max(0, DAILY_PLAN_MAX_ITEMS - selectedTasks.length);

  return (
    <section aria-labelledby="daily-top-three-heading" className="rounded-[20px] border border-border bg-surface px-5 py-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Fokus hari ini</p>
          <h2 id="daily-top-three-heading" className="mt-1 font-serif text-xl tracking-tight text-ink">Daily Top Three</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Pilih maksimal tiga task utama untuk hari ini. Tidak wajib tiga. Tidak mengubah prioritas task. Tanpa skor produktivitas. Bantu fokus pada hal yang paling berarti, sisanya bisa nanti.
          </p>
        </div>
        <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-semibold tabular-nums text-muted-foreground" aria-label={`${selectedTasks.length} dari ${DAILY_PLAN_MAX_ITEMS} dipilih`}>
          {selectedTasks.length}/{DAILY_PLAN_MAX_ITEMS}
        </span>
      </div>

      <div className="mt-4">
        {selectedTasks.length === 0 ? (
          // empty state: three dashed slots
          <ol className="grid gap-2" aria-label="Belum ada task dipilih">
            {[1, 2, 3].map((n) => (
              <li key={n} className="flex items-center gap-3 rounded-xl border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
                <span className="font-serif text-lg tabular-nums text-ink/50" aria-hidden>{String(n).padStart(2, "0")}</span>
                Pilih satu hal utama
              </li>
            ))}
          </ol>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd}>
            <SortableContext items={orderedIds} strategy={verticalListSortingStrategy}>
              <ol className="grid gap-2">
                {selectedTasks.map((task, index) => (
                  <SortableSlot
                    key={task.id}
                    task={task}
                    index={index}
                    total={selectedTasks.length}
                    pending={pending}
                    reduce={Boolean(reduce)}
                    onRemove={() => removeTask(task.id)}
                    onMoveUp={() => move(task.id, index)}
                    onMoveDown={() => move(task.id, index + 2)}
                    onToggle={() => toggleComplete(task)}
                  />
                ))}
              </ol>
            </SortableContext>
            <DragOverlay dropAnimation={reduce ? null : undefined}>
              {activeTask ? <SlotBody task={activeTask} index={orderedIds.indexOf(activeTask.id)} overlay /> : null}
            </DragOverlay>
          </DndContext>
        )}

        {/* empty slots while partially filled */}
        {selectedTasks.length > 0 && emptySlots > 0 ? (
          <ol className="mt-2 grid gap-2" aria-label="Slot kosong">
            {Array.from({ length: emptySlots }).map((_, i) => (
              <li key={`empty-${i}`} className="flex items-center gap-3 rounded-xl border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                <span className="font-serif tabular-nums text-ink/50" aria-hidden>{String(selectedTasks.length + i + 1).padStart(2, "0")}</span>
                Slot kosong
              </li>
            ))}
          </ol>
        ) : null}
      </div>

      {/* add */}
      <div className="mt-4">
        <Button variant="outline" size="sm" onClick={() => setPickerOpen((v) => !v)} disabled={pending || !canAdd || orderedIds.length >= DAILY_PLAN_MAX_ITEMS} aria-expanded={pickerOpen}>
          <Plus className="h-4 w-4" /> Pilih task
        </Button>
        {orderedIds.length >= DAILY_PLAN_MAX_ITEMS ? <span className="ml-2 text-xs text-muted-foreground">Maksimal tiga. Hapus satu untuk mengganti.</span> : null}

        {pickerOpen ? (
          <div className="mt-3 rounded-xl border border-border bg-muted/30 p-3">
            <label className="flex items-center gap-2 rounded-md border border-border bg-surface px-2 py-1.5 text-sm">
              <Search className="h-4 w-4 text-muted-foreground" aria-hidden />
              <Input value={pickerQuery} onChange={(e) => setPickerQuery(e.target.value)} placeholder="Cari task…" aria-label="Cari task" className="h-8 border-0 bg-transparent px-0 focus-visible:ring-0" />
            </label>
            {candidates.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">Tidak ada task yang bisa dipilih.</p>
            ) : (
              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
                {candidates.map((t) => (
                  <li key={t.id}>
                    <button type="button" className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted" onClick={() => addTask(t.id)} disabled={pending}>
                      <span className="min-w-0 truncate text-ink">{t.title}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <PriorityBadge priority={t.priority} size="sm" showLabel={false} animate={false} />
                        <Plus className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <p className="mt-3 text-[11px] text-muted-foreground">
        Tanggal lokal <span className="tabular-nums">{formatDateOnly(today)}</span> · zona {timezone}. <Link href="/tasks/matrix" className="font-medium text-ink hover:underline">Buka Eisenhower Matrix</Link>
      </p>
    </section>
  );
}

// ----------------------------- slot -----------------------------

function SortableSlot({
  task, index, total, pending, reduce, onRemove, onMoveUp, onMoveDown, onToggle,
}: {
  task: Task; index: number; total: number; pending: boolean; reduce: boolean;
  onRemove: () => void; onMoveUp: () => void; onMoveDown: () => void; onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const completed = task.status === "completed";

  return (
    <motion.li
      ref={setNodeRef}
      layout={!reduce}
      transition={reduce ? { duration: 0 } : { duration: 0.18 }}
      className={cn("rounded-xl border border-border bg-surface p-3", isDragging && "opacity-50", completed && "opacity-80")}
      style={{ transform: CSS.Transform.toString(transform), transition, touchAction: "manipulation" }}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-0.5 inline-flex h-7 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          aria-label={`Seret untuk mengurutkan "${task.title}"`}
          style={{ touchAction: "none" }}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>

        <SlotBody task={task} index={index} />

        <div className="flex shrink-0 flex-col items-end gap-1">
          <Checkbox checked={completed} disabled={pending} onChange={onToggle} aria-label={completed ? `Buka kembali "${task.title}"` : `Tandai "${task.title}" selesai`} />
        </div>
      </div>

      {/* reorder menu (keyboard / non-drag) + remove + open */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-9">
        <button type="button" className={iconBtn} aria-label="Naikkan" title="Naikkan" disabled={pending || index === 0} onClick={onMoveUp}><ArrowUp className="h-3.5 w-3.5" aria-hidden /></button>
        <button type="button" className={iconBtn} aria-label="Turunkan" title="Turunkan" disabled={pending || index === total - 1} onClick={onMoveDown}><ArrowDown className="h-3.5 w-3.5" aria-hidden /></button>
        <Link href={`/tasks/${task.id}`} className={cn(iconBtn, "inline-flex items-center gap-1 px-2 text-[11px]")} aria-label={`Buka task "${task.title}"`}><ExternalLink className="h-3.5 w-3.5" aria-hidden /> Detail</Link>
        <Link href={`/focus?task=${task.id}`} className={cn(iconBtn, "inline-flex items-center gap-1 px-2 text-[11px]")} aria-label={`Start Focus "${task.title}"`}><PlayCircle className="h-3.5 w-3.5" aria-hidden /> Focus</Link>
        <button type="button" className={iconBtn} aria-label={`Hapus "${task.title}" dari Daily Top Three`} title="Hapus dari pilihan" disabled={pending} onClick={onRemove}><X className="h-3.5 w-3.5" aria-hidden /></button>
      </div>
    </motion.li>
  );
}

function SlotBody({ task, index, overlay }: { task: Task; index: number; overlay?: boolean }) {
  const completed = task.status === "completed";
  return (
    <div className={cn("min-w-0 flex-1", overlay && "rounded-xl border border-border bg-surface p-3 shadow-lg")}>
      <div className="flex items-center gap-2">
        <span className="font-serif text-sm tabular-nums text-muted-foreground" aria-hidden>{String(index + 1).padStart(2, "0")}</span>
        <span className={cn("block truncate text-sm font-medium text-ink", completed && "text-muted-foreground line-through")}>{task.title}</span>
        {completed ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" aria-label="Selesai" /> : <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
        {task.category ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-border px-1.5 py-0.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR_VAR[task.category.color] }} aria-hidden /> {task.category.name}
          </span>
        ) : null}
        <PriorityBadge priority={task.priority} size="sm" showLabel={false} animate={false} />
        {task.planned_date ? <span>Rencana {formatDateOnly(task.planned_date)}</span> : null}
        {task.due_date ? <span>Deadline {formatDateOnly(task.due_date)}</span> : null}
      </div>
    </div>
  );
}


const iconBtn =
  "inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 disabled:pointer-events-none";
