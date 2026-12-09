import { z } from "zod";
import { CONTENT_MAX, JOURNAL_ENTRY_TYPES, TITLE_MAX } from "@/features/journal/types";
import { requiredDeadlineDateSchema } from "@/features/tasks/schema";

const dateOnly = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD").refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal tidak valid");

export const journalEntryTypeSchema = z.enum(JOURNAL_ENTRY_TYPES);

export const journalSaveSchema = z.object({
  id: z.string().uuid(),
  title: z.union([z.string().trim().max(TITLE_MAX, `Judul maksimal ${TITLE_MAX} karakter`), z.literal(""), z.null()]).optional(),
  content: z.string().trim().min(1, "Isi tidak boleh kosong").max(CONTENT_MAX, `Isi maksimal ${CONTENT_MAX} karakter`),
  entry_date: dateOnly,
  entry_type: journalEntryTypeSchema.default("free_journal"),
  // optimistic concurrency: last known updated_at; omit for new
  expected_updated_at: z.string().nullable().optional(),
});
export type JournalSaveInput = z.input<typeof journalSaveSchema>;

export const journalIdSchema = z.object({ id: z.string().uuid() });

export const journalListSchema = z.object({
  query: z.string().trim().max(200).optional(),
  entryType: z.union([journalEntryTypeSchema, z.literal("all")]).optional(),
  fromDate: dateOnly.optional(),
  toDate: dateOnly.optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

// ---- Brain Dump -> Task (manual confirm; only selected text + fields sent) ----
export const createTaskFromSelectionSchema = z.object({
  id: z.string().uuid(), // client-generated task id for idempotency (no duplicate on repeated clicks)
  selected_text: z.string().trim().min(1, "Pilih teks terlebih dahulu").max(500, "Judul task maksimal 500 karakter"),
  title: z.string().trim().min(1, "Judul task wajib diisi").max(500, "Judul task maksimal 500 karakter"),
  priority: z.union([z.enum(["P1", "P2", "P3", "P4"]), z.literal(""), z.null()]).optional(),
  category_id: z.union([z.string().uuid(), z.literal(""), z.null()]).optional(),
  due_date: requiredDeadlineDateSchema,
});
export type CreateTaskFromSelectionInput = z.input<typeof createTaskFromSelectionSchema>;
