"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { PrioritySelect } from "@/features/tasks/components/PrioritySelect";
import { PriorityRecommendation } from "@/features/tasks/components/PriorityRecommendation";
import { PriorityBadge } from "@/features/tasks/components/PriorityBadge";
import { SubtaskList } from "@/features/tasks/components/SubtaskList";
import { updateTask, deleteTask, setTaskStatus, setTaskPriority } from "@/features/tasks/actions";
import { formatDateOnly, formatTime, formatDuration, STATUS_LABEL, CATEGORY_COLOR_VAR } from "@/features/tasks/format";
import type { Category, Task } from "@/features/tasks/types";
import type { TaskStatus } from "@/types/database";

export function TaskDetailClient({ task, categories }: { task: Task; categories: Category[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const changePriority = (priority: "P1" | "P2" | "P3" | "P4" | null) => {
    startTransition(async () => {
      const res = await setTaskPriority({ id: task.id, priority });
      if (res.status === "error") toast.error(res.message); else toast.success(res.message);
    });
  };

  const changeStatus = (status: TaskStatus) => {
    startTransition(async () => {
      const res = await setTaskStatus({ id: task.id, status });
      if (res.status === "error") toast.error(res.message); else toast.success(res.message);
    });
  };

  const onDelete = () => {
    startTransition(async () => {
      const res = await deleteTask({ id: task.id });
      if (res.status === "error") { toast.error(res.message); return; }
      toast.success(res.message);
      router.push("/tasks");
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4">
        <Link href="/tasks" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="h-4 w-4" /> Kembali ke Tasks</Link>
      </div>

      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Task Detail</p>
            <h1 className="mt-2 font-serif text-3xl tracking-tight text-ink">{task.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
              {task.category ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLOR_VAR[task.category.color] }} aria-hidden /> {task.category.name}
                </span>
              ) : null}
              <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{STATUS_LABEL[task.status]}</span>
              <PriorityBadge priority={task.priority} size="sm" />
            </div>
          </div>

          {/* status actions */}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Ubah status">
            <Button variant="outline" size="sm" disabled={pending || task.status === "completed"} onClick={() => router.push(`/focus?task=${task.id}`)}>Start Focus</Button>
            {task.status !== "in_progress" && task.status !== "completed" ? (
              <Button variant="outline" size="sm" disabled={pending} onClick={() => changeStatus("in_progress")}>Mulai kerjakan</Button>
            ) : null}
            {task.status !== "completed" ? (
              <Button variant="secondary" size="sm" disabled={pending} onClick={() => changeStatus("completed")}>Tandai selesai</Button>
            ) : (
              <Button variant="outline" size="sm" disabled={pending} onClick={() => changeStatus("pending")}>Buka kembali</Button>
            )}
          </div>
        </div>

        {/* Phase 3 — priority editor + rule-based recommendation */}
        <div className="mt-4 grid gap-3">
          <div className="grid gap-1.5 sm:max-w-xs">
            <label htmlFor="detail-priority" className="text-xs font-semibold text-ink">Prioritas</label>
            <PrioritySelect id="detail-priority" taskId={task.id} priority={task.priority} ariaLabel="Ubah prioritas task" />
            <p className="text-[11px] text-muted-foreground">P1 Do First · P2 Schedule · P3 Delegate · P4 Eliminate. Kosongkan untuk Unprioritized.</p>
          </div>
          <PriorityRecommendation
            compact
            onAccept={(p) => {
              // recommendation only; explicit save via select/form below. Here: persist directly.
              changePriority(p);
            }}
          />
        </div>

        {/* meta */}
        <dl className="mt-4 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
          {task.planned_date ? <div><dt className="font-semibold text-ink">Tanggal rencana</dt><dd>{formatDateOnly(task.planned_date)}</dd></div> : null}
          {task.due_date ? <div><dt className="font-semibold text-ink">Deadline</dt><dd>{formatDateOnly(task.due_date)}{task.due_time ? ` · ${formatTime(task.due_time)}` : ""}</dd></div> : null}
          {task.estimated_duration_minutes != null ? <div><dt className="font-semibold text-ink">Estimasi</dt><dd>{formatDuration(task.estimated_duration_minutes)}</dd></div> : null}
          {task.completed_at ? <div><dt className="font-semibold text-ink">Selesai pada</dt><dd>{new Date(task.completed_at).toLocaleString("id-ID")}</dd></div> : null}
        </dl>

        {task.description ? <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{task.description}</p> : null}
      </div>

      {/* edit */}
      <section className="mt-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-4 font-serif text-xl tracking-tight text-ink">Ubah task</h2>
        <TaskForm
          key={task.updated_at}
          task={task}
          categories={categories}
          submitLabel="Simpan perubahan"
          busy={pending}
          onSubmit={async (values) => {
            const res = await updateTask({ id: task.id, ...values });
            if (res.status === "error") { toast.error(res.message); return; }
            toast.success(res.message);
          }}
        />
      </section>

      {/* subtasks */}
      <div className="mt-6"><SubtaskList taskId={task.id} subtasks={task.subtasks} /></div>

      {/* delete */}
      <section className="mt-6 rounded-xl border border-danger/30 bg-danger/5 p-5">
        <h2 className="font-serif text-lg tracking-tight text-ink">Hapus task</h2>
        <p className="mt-1 text-sm text-muted-foreground">Menghapus task juga menghapus semua subtasknya. Tindakan ini tidak dapat dibatalkan.</p>
        {confirmDelete ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-danger">Yakin ingin menghapus task ini?</span>
            <Button variant="danger" size="sm" disabled={pending} onClick={onDelete}><Trash2 className="h-4 w-4" /> Ya, hapus</Button>
            <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)}>Batal</Button>
          </div>
        ) : (
          <Button variant="outline" size="sm" className="mt-3" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /> Hapus task</Button>
        )}
      </section>
    </div>
  );
}
