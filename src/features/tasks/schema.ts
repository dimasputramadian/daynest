import { z } from "zod";

// Shared Zod schemas for Phase 2 task management. Used by client forms (RHF + zodResolver)
// AND re-validated inside server actions. No `any`, no type assertions on untrusted data.

export const TASK_STATUSES = ["pending", "in_progress", "completed"] as const;
export const TASK_PRIORITIES = ["P1", "P2", "P3", "P4"] as const;
export const CATEGORY_COLORS = [
  "forest-green",
  "olive-leaf",
  "warm-paper",
  "soft-moss",
  "terracotta",
  "morning-sun",
] as const;

export const taskStatusSchema = z.enum(TASK_STATUSES);
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
export const categoryColorSchema = z.enum(CATEGORY_COLORS);

const emptyToNull = <T>(value: T | "" | null | undefined): T | null => {
  if (value === "" || value === null || value === undefined) return null;
  return value;
};

/** ISO date `YYYY-MM-DD`. */
export const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine((v) => {
    const timestamp = Date.parse(v);
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === v;
  }, "Tanggal tidak valid");

/** Optional ISO date; empty string / null becomes null. */
export const optionalDateSchema = z
  .union([dateOnlySchema, z.literal(""), z.null()])
  .optional()
  .transform((v) => emptyToNull(v ?? null));

export const requiredDeadlineDateSchema = optionalDateSchema.pipe(z.string({ error: "Tanggal deadline wajib diisi" }));

/** `HH:mm` or `HH:mm:ss`. */
export const timeOnlySchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Waktu deadline tidak valid");

export const optionalTimeSchema = z
  .union([timeOnlySchema, z.literal(""), z.null()])
  .optional()
  .transform((v) => emptyToNull(v ?? null));

const trimmedTitle = z
  .string()
  .trim()
  .min(1, "Judul wajib diisi")
  .max(500, "Judul maksimal 500 karakter");

// ---------- Tasks ----------

const taskFormBaseSchema = z.object({
  title: trimmedTitle,
  description: z.string().trim().max(10000, "Deskripsi terlalu panjang").optional().default(""),
  status: taskStatusSchema.default("pending"),
  priority: z
    .union([taskPrioritySchema, z.literal(""), z.null()])
    .optional()
    .transform((v) => emptyToNull(v ?? null)),
  planned_date: optionalDateSchema,
  due_date: requiredDeadlineDateSchema,
  due_time: optionalTimeSchema,
  estimated_duration_minutes: z
    .union([z.coerce.number().int().positive("Durasi harus lebih dari 0"), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === null || v === undefined ? null : v)),
  category_id: z
    .union([z.string().uuid(), z.literal(""), z.null()])
    .optional()
    .transform((v) => emptyToNull(v ?? null)),
});

export const taskFormSchema = taskFormBaseSchema;

export type TaskFormValues = z.input<typeof taskFormSchema>;
export type TaskFormOutput = z.output<typeof taskFormSchema>;

export const taskUpdateSchema = taskFormBaseSchema.partial().extend({
  id: z.string().uuid(),
});
export type TaskUpdateInput = z.input<typeof taskUpdateSchema>;

export const taskIdSchema = z.object({ id: z.string().uuid() });

export const taskStatusChangeSchema = z.object({
  id: z.string().uuid(),
  status: taskStatusSchema,
});

// ---------- Categories ----------

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(80, "Nama kategori maksimal 80 karakter"),
  color: categoryColorSchema.default("olive-leaf"),
  icon: z
    .union([z.string().trim().max(64), z.literal(""), z.null()])
    .optional()
    .transform((v) => emptyToNull(v ?? null)),
});
export type CategoryFormValues = z.input<typeof categoryFormSchema>;
export type CategoryFormOutput = z.output<typeof categoryFormSchema>;

export const categoryUpdateSchema = categoryFormSchema.partial().extend({
  id: z.string().uuid(),
});

export const categoryIdSchema = z.object({ id: z.string().uuid() });

// ---------- Subtasks ----------

export const subtaskTitleSchema = z.string().trim().min(1, "Judul subtask wajib diisi").max(500, "Judul maksimal 500 karakter");

export const subtaskCreateSchema = z.object({
  task_id: z.string().uuid(),
  title: subtaskTitleSchema,
});

export const subtaskUpdateSchema = z.object({
  id: z.string().uuid(),
  title: subtaskTitleSchema.optional(),
  is_completed: z.boolean().optional(),
});

export const subtaskIdSchema = z.object({ id: z.string().uuid() });

export const subtaskReorderSchema = z.object({
  task_id: z.string().uuid(),
  ordered_ids: z.array(z.string().uuid()).min(1),
});

// ---------- View / query ----------

export const TASK_VIEWS = ["all", "inbox", "upcoming", "completed"] as const;
export type TaskView = (typeof TASK_VIEWS)[number];

export const SORT_FIELDS = ["created_at", "updated_at", "title", "planned_date", "due_date", "priority", "estimated_duration_minutes"] as const;
export type SortField = (typeof SORT_FIELDS)[number];
export type SortDirection = "asc" | "desc";

export const FILTER_STATUSES = ["all", "pending", "in_progress", "completed"] as const;
export type FilterStatus = (typeof FILTER_STATUSES)[number];
