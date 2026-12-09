import { describe, it, expect } from "vitest";
import { journalSaveSchema, journalEntryTypeSchema, createTaskFromSelectionSchema, journalListSchema } from "@/features/journal/schema";
import { applyJournalFilters, isJournalType } from "@/features/journal/util";
import { GUIDED_PROMPTS, JOURNAL_ENTRY_TYPES, JOURNAL_TYPE_LABEL, CONTENT_MAX, TITLE_MAX, BRAIN_DUMP_PROMPT } from "@/features/journal/types";
import type { JournalEntry } from "@/features/journal/types";

const id = "11111111-1111-4111-8111-111111111111";
const base = { id, title: "Halo", content: "Isi jurnal", entry_date: "2026-12-06", entry_type: "free_journal" as const };

describe("Phase 5 — journal validation", () => {
  it("rejects empty content", () => {
    expect(journalSaveSchema.safeParse({ ...base, content: "" }).success).toBe(false);
    expect(journalSaveSchema.safeParse({ ...base, content: "   " }).success).toBe(false);
  });
  it("content too long", () => {
    expect(journalSaveSchema.safeParse({ ...base, content: "a".repeat(CONTENT_MAX + 1) }).success).toBe(false);
    expect(journalSaveSchema.safeParse({ ...base, content: "a".repeat(CONTENT_MAX) }).success).toBe(true);
  });
  it("title optional + length", () => {
    expect(journalSaveSchema.safeParse({ ...base, title: null }).success).toBe(true);
    expect(journalSaveSchema.safeParse({ ...base, title: "" }).success).toBe(true);
    expect(journalSaveSchema.safeParse({ ...base, title: undefined }).success).toBe(true);
    expect(journalSaveSchema.safeParse({ ...base, title: "x".repeat(TITLE_MAX + 1) }).success).toBe(false);
  });
  it("date format", () => {
    expect(journalSaveSchema.safeParse({ ...base, entry_date: "2026-12-06" }).success).toBe(true);
    expect(journalSaveSchema.safeParse({ ...base, entry_date: "06/12/2026" }).success).toBe(false);
    expect(journalSaveSchema.safeParse({ ...base, entry_date: "not-a-date" }).success).toBe(false);
  });
  it("entry_type valid + default", () => {
    for (const t of JOURNAL_ENTRY_TYPES) expect(journalEntryTypeSchema.safeParse(t).success).toBe(true);
    expect(journalEntryTypeSchema.safeParse("nope").success).toBe(false);
    expect(journalSaveSchema.safeParse({ ...base, entry_type: undefined }).data?.entry_type).toBe("free_journal");
    expect(isJournalType("brain_dump")).toBe(true); expect(isJournalType("nope")).toBe(false);
  });
  it("id uuid", () => { expect(journalSaveSchema.safeParse({ ...base, id: "nope" }).success).toBe(false); });
  it("list schema defaults", () => { const r = journalListSchema.parse({}); expect(r.sort).toBe("newest"); expect(r.page).toBe(1); expect(r.pageSize).toBe(10); });
});

describe("Phase 5 — guided journaling", () => {
  it("static, non-empty, no AI; includes the suggested prompts", () => {
    expect(GUIDED_PROMPTS.length).toBeGreaterThanOrEqual(6);
    expect(GUIDED_PROMPTS).toContain("Apa yang paling kamu syukuri hari ini?");
    expect(GUIDED_PROMPTS).toContain("Apa yang memenuhi pikiranmu sekarang?");
    expect(GUIDED_PROMPTS).toContain("Hal kecil apa yang berhasil kamu lakukan hari ini?");
    expect(GUIDED_PROMPTS).toContain("Apa yang ingin kamu lepaskan hari ini?");
    expect(GUIDED_PROMPTS).toContain("Apa yang ingin kamu lakukan lebih baik besok?");
    expect(GUIDED_PROMPTS).toContain("Bagaimana perasaanmu setelah menjalani hari ini?");
  });
  it("types", () => { expect(JOURNAL_TYPE_LABEL.brain_dump).toBe("Brain Dump"); expect(JOURNAL_TYPE_LABEL.morning_reflection).toBe("Morning Reflection"); });
});

describe("Phase 5 — Brain Dump", () => {
  it("prompt copy", () => { expect(BRAIN_DUMP_PROMPT).toMatch(/Tidak harus rapi/i); });
});

describe("Phase 5 — Brain Dump to Task schema", () => {
  const tid = "22222222-2222-4222-8222-222222222222";
  it("requires selected text + title; confirm priority; not whole journal", () => {
    expect(createTaskFromSelectionSchema.safeParse({ id: tid, selected_text: "x", title: "x" }).success).toBe(false);
    expect(createTaskFromSelectionSchema.safeParse({ id: tid, due_date: "2026-12-05", selected_text: "x", title: "x" }).success).toBe(true);
    expect(createTaskFromSelectionSchema.safeParse({ id: tid, due_date: "2026-12-05", selected_text: "", title: "x" }).success).toBe(false); // no selection
    expect(createTaskFromSelectionSchema.safeParse({ id: tid, due_date: "2026-12-05", selected_text: "x", title: "" }).success).toBe(false); // title required
    expect(createTaskFromSelectionSchema.safeParse({ id: tid, due_date: "2026-12-05", selected_text: "x", title: "x", priority: "P1" }).success).toBe(true);
    expect(createTaskFromSelectionSchema.safeParse({ id: tid, due_date: "2026-12-05", selected_text: "x", title: "x", priority: "P9" }).success).toBe(false);
    expect(createTaskFromSelectionSchema.safeParse({ id: tid, due_date: "2026-12-05", selected_text: "x", title: "x", priority: null }).success).toBe(true);
    expect(createTaskFromSelectionSchema.safeParse({ id: tid, due_date: "2026-12-05", selected_text: "x", title: "x".repeat(501) }).success).toBe(false);
  });
});

describe("Phase 5 — search/filter/sort (pure mirror)", () => {
  const e = (p: Partial<JournalEntry>): JournalEntry => ({ id: p.id ?? "1", user_id: "u", title: p.title ?? null, content: p.content ?? "", entry_date: p.entry_date ?? "2026-12-06", entry_type: p.entry_type ?? "free_journal", created_at: p.created_at ?? "2026-12-06T00:00:00Z", updated_at: "x", ...p });
  const list: JournalEntry[] = [
    e({ id: "a", title: "Pagi", content: "syukur", created_at: "2026-12-05T00:00:00Z", entry_date: "2026-12-05" }),
    e({ id: "b", title: "Malam", content: "tenang", created_at: "2026-12-06T00:00:00Z", entry_type: "brain_dump", entry_date: "2026-12-06" }),
  ];
  it("search title/content", () => { expect(applyJournalFilters(list, { query: "syukur" }).map((x) => x.id)).toEqual(["a"]); expect(applyJournalFilters(list, { query: "malam" }).map((x) => x.id)).toEqual(["b"]); });
  it("type filter", () => { expect(applyJournalFilters(list, { entryType: "brain_dump" }).map((x) => x.id)).toEqual(["b"]); });
  it("date filter", () => { expect(applyJournalFilters(list, { fromDate: "2026-12-06" }).map((x) => x.id)).toEqual(["b"]); });
  it("sort newest/oldest", () => { expect(applyJournalFilters(list, { sort: "newest" })[0].id).toBe("b"); expect(applyJournalFilters(list, { sort: "oldest" })[0].id).toBe("a"); });
});
