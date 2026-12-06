// Display helpers (pure).

export function formatDateOnly(dateOnly: string | null | undefined, locale = "id-ID"): string {
  if (!dateOnly) return "";
  const d = new Date(`${dateOnly}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateOnly;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function formatTime(time: string | null | undefined): string {
  if (!time) return "";
  const [h = "00", m = "00"] = time.split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null) return "";
  if (minutes < 60) return `${minutes} mnt`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} j` : `${h} j ${m} mnt`;
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Belum dikerjakan",
  in_progress: "Sedang dikerjakan",
  completed: "Selesai",
};

// Consistent Phase 3 priority labels (P1-P4 + never color-only). Source of truth: ./priority.
export const PRIORITY_LABEL: Record<string, string> = {
  P1: "P1 · Do First",
  P2: "P2 · Schedule",
  P3: "P3 · Delegate",
  P4: "P4 · Eliminate",
};

export const CATEGORY_COLOR_VAR: Record<string, string> = {
  "forest-green": "#354839",
  "olive-leaf": "#8b9d77",
  "warm-paper": "#d8d3c3",
  "soft-moss": "#dce3d3",
  terracotta: "#c58f76",
  "morning-sun": "#e6d5a9",
};

export const CATEGORY_LABEL: Record<string, string> = {
  "forest-green": "Hutan",
  "olive-leaf": "Daun oli",
  "warm-paper": "Kertas hangat",
  "soft-moss": "Lumut lembut",
  terracotta: "Terakota",
  "morning-sun": "Matahari pagi",
};

export function subtaskProgress(subtasks: { is_completed: boolean }[]): { done: number; total: number; ratio: number } {
  const total = subtasks.length;
  const done = subtasks.filter((s) => s.is_completed).length;
  return { done, total, ratio: total === 0 ? 0 : done / total };
}
