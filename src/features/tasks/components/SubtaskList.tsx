"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { IconTooltip } from "@/components/ui/icon-tooltip";
import { ArrowUp, ArrowDown, Pencil, Trash2, Check, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { subtaskTitleSchema } from "@/features/tasks/schema";
import { createSubtask, deleteSubtask, reorderSubtasks, toggleSubtask, updateSubtask } from "@/features/tasks/actions";
import type { Subtask } from "@/features/tasks/types";
import { subtaskProgress } from "@/features/tasks/format";

const editSchema = z.object({ title: subtaskTitleSchema });

export function SubtaskList({ taskId, subtasks }: { taskId: string; subtasks: Subtask[] }) {
  const sorted = [...subtasks].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
  const progress = subtaskProgress(sorted);
  const [pending, startTransition] = useTransition();

  async function move(index: number, dir: -1 | 1) {
    const next = [...sorted];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const orderedIds = next.map((s) => s.id);
    startTransition(async () => {
      const res = await reorderSubtasks({ task_id: taskId, ordered_ids: orderedIds });
      if (res.status === "error") toast.error(res.message);
    });
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-sans text-sm font-semibold text-ink">Subtask</h3>
        {progress.total > 0 ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            {progress.done}/{progress.total} selesai
          </span>
        ) : null}
      </div>

      {progress.total > 0 ? (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${Math.round(progress.ratio * 100)}%` }}
          />
        </div>
      ) : null}

      <ul className="mt-3 grid gap-2">
        {sorted.map((s, index) => (
          <SubtaskRow
            key={s.id}
            subtask={s}
            pending={pending}
            canMoveUp={index > 0}
            canMoveDown={index < sorted.length - 1}
            onMoveUp={() => move(index, -1)}
            onMoveDown={() => move(index, 1)}
          />
        ))}
      </ul>

      <AddSubtask taskId={taskId} disabled={pending} />
    </div>
  );
}

function SubtaskRow({
  subtask,
  pending,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: {
  subtask: Subtask;
  pending: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<{ title: string }>({ resolver: zodResolver(editSchema), defaultValues: { title: subtask.title } });

  const onToggle = (checked: boolean) => {
    startTransition(async () => {
      const res = await toggleSubtask({ id: subtask.id, is_completed: checked });
      if (res.status === "error") toast.error(res.message);
    });
  };

  const onSave = handleSubmit((values) => {
    startTransition(async () => {
      const res = await updateSubtask({ id: subtask.id, title: values.title });
      if (res.status === "error") toast.error(res.message);
      else { setEditing(false); reset({ title: values.title }); toast.success("Subtask disimpan."); }
    });
  });

  const onDelete = () => {
    startTransition(async () => {
      const res = await deleteSubtask({ id: subtask.id });
      if (res.status === "error") toast.error(res.message); else toast.success("Subtask dihapus.");
    });
  };

  if (editing) {
    return (
      <li className="flex items-center gap-2">
        <form onSubmit={onSave} className="flex flex-1 items-center gap-2" noValidate>
          <Input aria-label="Judul subtask" aria-invalid={Boolean(errors.title)} {...register("title")} />
          <IconTooltip label="Simpan perubahan subtask"><Button type="submit" size="icon" variant="ghost" aria-label="Simpan perubahan subtask" disabled={isPending}><Check className="h-4 w-4" /></Button></IconTooltip>
          <IconTooltip label="Batal edit subtask"><Button type="button" size="icon" variant="ghost" aria-label="Batal edit subtask" onClick={() => setEditing(false)}><X className="h-4 w-4" /></Button></IconTooltip>
        </form>
        {errors.title ? <span className="sr-only">{errors.title.message}</span> : null}
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-2 rounded-lg border border-border/60 bg-canvas/40 px-2 py-1.5">
      <Checkbox checked={subtask.is_completed} onChange={(e) => onToggle(e.target.checked)} aria-label={`Tandai "${subtask.title}"`} />
      <span className={`flex-1 text-sm ${subtask.is_completed ? "text-muted-foreground line-through" : "text-ink"}`}>{subtask.title}</span>
      <div className="flex items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        {/* Non-drag reorder alternative */}
        <IconTooltip label="Pindahkan subtask ke atas"><Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Pindahkan subtask ke atas" disabled={!canMoveUp || pending || isPending} onClick={onMoveUp}>
            <ArrowUp className="h-4 w-4" />
          </Button></IconTooltip>
        <IconTooltip label="Pindahkan subtask ke bawah"><Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Pindahkan subtask ke bawah" disabled={!canMoveDown || pending || isPending} onClick={onMoveDown}>
            <ArrowDown className="h-4 w-4" />
          </Button></IconTooltip>
        <IconTooltip label="Ubah subtask"><Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Ubah subtask" disabled={isPending} onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" />
          </Button></IconTooltip>
        <IconTooltip label="Hapus subtask"><Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-danger" aria-label="Hapus subtask" disabled={isPending} onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button></IconTooltip>
      </div>
    </li>
  );
}

function AddSubtask({ taskId, disabled }: { taskId: string; disabled: boolean }) {
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ title: string }>({ resolver: zodResolver(editSchema), defaultValues: { title: "" } });

  const onAdd = handleSubmit((values) => {
    startTransition(async () => {
      const res = await createSubtask({ task_id: taskId, title: values.title });
      if (res.status === "error") toast.error(res.message);
      else { reset({ title: "" }); toast.success("Subtask ditambahkan."); }
    });
  });

  return (
    <form onSubmit={onAdd} className="mt-3 flex items-center gap-2" noValidate>
      <Input placeholder="Tambah subtask…" aria-label="Judul subtask baru" aria-invalid={Boolean(errors.title)} disabled={disabled || isPending} {...register("title")} />
      <Button type="submit" variant="secondary" disabled={disabled || isPending}><Plus className="h-4 w-4" /> Tambah</Button>
    </form>
  );
}
