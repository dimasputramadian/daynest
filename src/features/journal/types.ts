import type { JournalEntryType } from "@/types/database";

export type JournalEntry = {
  id: string;
  user_id: string;
  title: string | null;
  content: string;
  entry_date: string; // YYYY-MM-DD
  entry_type: JournalEntryType;
  created_at: string;
  updated_at: string;
};

export const JOURNAL_ENTRY_TYPES = ["free_journal", "morning_reflection", "evening_reflection", "brain_dump"] as const;
export type JournalEntryTypeValue = (typeof JOURNAL_ENTRY_TYPES)[number];

export const JOURNAL_TYPE_LABEL: Record<JournalEntryType, string> = {
  free_journal: "Free Journal",
  morning_reflection: "Morning Reflection",
  evening_reflection: "Evening Reflection",
  brain_dump: "Brain Dump",
};

export const TITLE_MAX = 200;
export const CONTENT_MAX = 50000;

export type JournalSaveStatus = "idle" | "dirty" | "saving" | "saved" | "error" | "offline";

export type JournalSort = "newest" | "oldest";

export type JournalListFilters = {
  query?: string | null;
  entryType?: JournalEntryType | "all" | null;
  fromDate?: string | null;
  toDate?: string | null;
  sort?: JournalSort;
  page?: number;
  pageSize?: number;
};

export type JournalListResult = { entries: JournalEntry[]; total: number; page: number; pageSize: number; pageCount: number };

export type JournalActionResult =
  | { status: "success"; message: string; id?: string; updatedAt?: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[]>; conflict?: boolean };

// ---- Static guided-journaling prompts (no AI, no diagnosis). User can ignore. ----
export const GUIDED_PROMPTS = [
  "Apa yang paling kamu syukuri hari ini?",
  "Apa yang memenuhi pikiranmu sekarang?",
  "Hal kecil apa yang berhasil kamu lakukan hari ini?",
  "Apa yang ingin kamu lepaskan hari ini?",
  "Apa yang ingin kamu lakukan lebih baik besok?",
  "Bagaimana perasaanmu setelah menjalani hari ini?",
] as const;

export const BRAIN_DUMP_PROMPT = "Tuliskan apa pun yang sedang memenuhi pikiranmu. Tidak harus rapi.";
