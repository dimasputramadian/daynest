"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { setTaskPriority } from "@/features/tasks/actions";
import { PRIORITY_LEVELS, PRIORITY_LABEL, UNPRIORITIZED_LABEL, isPriorityLevel, type PriorityValue } from "@/features/tasks/priority";

/**
 * Inline priority editor usable from task list, task detail, matrix, etc.
 * `onChanged` lets parents do optimistic sync; server persists + revalidates.
 */
export function PrioritySelect({
  taskId,
  priority,
  onChanged,
  ariaLabel,
  className,
  size = "md",
  pending: externalPending,
  id,
}: {
  taskId: string;
  priority: PriorityValue;
  onChanged?: (priority: PriorityValue) => void;
  ariaLabel?: string;
  className?: string;
  size?: "sm" | "md";
  pending?: boolean;
  id?: string;
}) {
  const [pending, startTransition] = useTransition();

  const change = (value: string) => {
    const next: PriorityValue = isPriorityLevel(value) ? value : null;
    onChanged?.(next);
    startTransition(async () => {
      const res = await setTaskPriority({ id: taskId, priority: next });
      if (res.status === "error") {
        toast.error(res.message);
        onChanged?.(priority); // rollback
      } else {
        toast.success(res.message);
      }
    });
  };

  return (
    <select
      id={id}
      aria-label={ariaLabel ?? "Prioritas"}
      className={className ?? selectClass(size)}
      value={priority ?? ""}
      disabled={pending || externalPending}
      onChange={(e) => change(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <option value="">{UNPRIORITIZED_LABEL}</option>
      {PRIORITY_LEVELS.map((p) => (
        <option key={p} value={p}>
          {p} · {PRIORITY_LABEL[p]}
        </option>
      ))}
    </select>
  );
}

function selectClass(size: "sm" | "md"): string {
  return [
    "rounded-[10px] border border-border bg-surface text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring",
    size === "sm" ? "h-8 px-1.5 text-[11px]" : "h-9 px-2 text-xs",
  ].join(" ");
}
