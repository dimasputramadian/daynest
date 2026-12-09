"use client";

import { useRef, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { taskFormSchema, TASK_PRIORITIES, TASK_STATUSES, type TaskFormOutput, type TaskFormValues } from "@/features/tasks/schema";
import type { Category, Task } from "@/features/tasks/types";
import { STATUS_LABEL, PRIORITY_LABEL } from "@/features/tasks/format";
import { ChevronDown } from "lucide-react";
import { DATE_ONLY_DUE_TIME } from "@/lib/notifications/schedule";
import { PriorityRecommendation } from "@/features/tasks/components/PriorityRecommendation";

const DESCRIPTION_MAX = 10000;

export type TaskFormSubmit = (values: TaskFormOutput) => Promise<void> | void;

export function TaskForm({
  categories,
  task,
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
  busy,
}: {
  categories: Category[];
  task?: Task | null;
  defaultValues?: Partial<TaskFormValues>;
  submitLabel: string;
  onSubmit: TaskFormSubmit;
  onCancel?: () => void;
  busy?: boolean;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const initial: TaskFormValues = {
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "pending",
    priority: task?.priority ?? "",
    planned_date: task?.planned_date ?? "",
    due_date: task?.due_date ?? "",
    due_time: task?.due_time ? task.due_time.slice(0, 5) : "",
    estimated_duration_minutes: task?.estimated_duration_minutes ?? null,
    category_id: task?.category_id ?? "",
    ...defaultValues,
  };

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues, unknown, TaskFormOutput>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: initial,
    mode: "onSubmit",
  });

  const disabled = busy || isSubmitting;

  const submit = (event: FormEvent<HTMLFormElement>) => handleSubmit(async (values) => {
    setServerError(null);
    try {
      await onSubmit(values);
    } catch {
      setServerError("Terjadi kendala. Coba lagi.");
    }
  }, (invalid) => {
    if (detailsRef.current && (invalid.description || invalid.planned_date || invalid.estimated_duration_minutes || invalid.priority || invalid.status)) {
      detailsRef.current.open = true;
    }
  })(event);

  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      {serverError ? (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{serverError}</p>
      ) : null}

      <div className="grid gap-1.5">
        <Label htmlFor="task-title">Judul</Label>
        <Input id="task-title" required autoComplete="off" aria-invalid={Boolean(errors.title)} {...register("title")} />
        {errors.title ? <p className="text-xs text-danger">{errors.title.message}</p> : null}
      </div>

      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="task-due-date">Tanggal deadline</Label>
          <Input id="task-due-date" type="date" required className="min-w-0" aria-invalid={Boolean(errors.due_date)} aria-describedby={errors.due_date ? "task-due-date-error" : undefined} {...register("due_date")} />
          {errors.due_date ? <p id="task-due-date-error" className="text-xs text-danger">{errors.due_date.message}</p> : null}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="task-due-time">Jam deadline (opsional)</Label>
          <Input id="task-due-time" type="time" className="min-w-0" aria-describedby="task-due-hint" aria-invalid={Boolean(errors.due_time)} {...register("due_time")} />
          {errors.due_time ? <p className="text-xs text-danger">{errors.due_time.message}</p> : null}
        </div>
        <p id="task-due-hint" className="text-xs text-muted-foreground sm:col-span-2">
          Jika jam dikosongkan, pengingat mengikuti batas pukul {DATE_ONLY_DUE_TIME.replace(":", ".")} di zona waktu akun.
        </p>
      </div>

      {categories.length > 0 && (
        <div className="grid gap-1.5">
          <Label htmlFor="task-category">Kategori (opsional)</Label>
          <select id="task-category" className={selectClass} aria-describedby="task-category-hint" {...register("category_id")}>
            <option value="">Belum dikelompokkan</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <p id="task-category-hint" className="text-xs text-muted-foreground">Kelompokkan tugas berdasarkan keperluan, misalnya Kerja, Kuliah, atau Pribadi.</p>
        </div>
      )}

      <details ref={detailsRef} className="group rounded-xl border border-border">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 text-sm font-medium text-ink hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          Detail tambahan
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="grid gap-4 border-t border-border p-3">
          <div className="grid gap-1.5">
            <Label htmlFor="task-description">Deskripsi (opsional)</Label>
            <textarea
              id="task-description"
              rows={3}
              maxLength={DESCRIPTION_MAX}
              className="min-h-[80px] w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              {...register("description")}
            />
            {errors.description ? <p className="text-xs text-danger">{errors.description.message}</p> : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="task-status">Status</Label>
              <select id="task-status" className={selectClass} {...register("status")}>
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s] ?? s}</option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="task-priority">Prioritas (opsional)</Label>
              <select id="task-priority" className={selectClass} {...register("priority")}>
                <option value="">Belum ditentukan</option>
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{PRIORITY_LABEL[p] ?? p}</option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="task-planned">Tanggal rencana (opsional)</Label>
              <Input id="task-planned" type="date" aria-invalid={Boolean(errors.planned_date)} {...register("planned_date")} />
              {errors.planned_date ? <p className="text-xs text-danger">{errors.planned_date.message}</p> : null}
            </div>

            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="task-duration">Estimasi durasi (menit, opsional)</Label>
              <Input
                id="task-duration"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                aria-invalid={Boolean(errors.estimated_duration_minutes)}
                {...register("estimated_duration_minutes", {
                  setValueAs: (v: unknown) => (v === "" || v === null || v === undefined ? null : Number(v)),
                })}
              />
              {errors.estimated_duration_minutes ? (
                <p className="text-xs text-danger">{String(errors.estimated_duration_minutes.message ?? "Durasi tidak valid")}</p>
              ) : null}
            </div>
          </div>

          <PriorityRecommendation
            compact
            onAccept={(p) => setValue("priority", p, { shouldValidate: true, shouldDirty: true })}
          />
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit" disabled={disabled}>{disabled ? "Menyimpan…" : submitLabel}</Button>
        {onCancel ? (
          <Button type="button" variant="outline" disabled={disabled} onClick={onCancel}>Batal</Button>
        ) : null}
      </div>
    </form>
  );
}

const selectClass =
  "h-11 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas";

