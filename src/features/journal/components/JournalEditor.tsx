"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Save, Trash2, Maximize2, Minimize2, ListPlus, Sparkles, RefreshCw, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { IconTooltip } from "@/components/ui/icon-tooltip";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { deleteJournal, saveJournal, createTaskFromSelection } from "@/features/journal/actions";
import { GUIDED_PROMPTS, BRAIN_DUMP_PROMPT, CONTENT_MAX, TITLE_MAX, type JournalEntry, type JournalSaveStatus } from "@/features/journal/types";
import { PRIORITY_LEVELS, PRIORITY_LABEL, UNPRIORITIZED_LABEL } from "@/features/tasks/priority";
import type { Category } from "@/features/tasks/types";
import type { JournalEntryType, TaskPriority } from "@/types/database";

type Mode = "journal" | "brain_dump";

export function JournalEditor({
  mode = "journal", initial = null, entryType = "free_journal", categories = [], today, backHref = "/journal", autoSave = true,
}: {
  mode?: Mode; initial?: JournalEntry | null; entryType?: JournalEntryType; categories?: Category[]; today: string; backHref?: string; autoSave?: boolean;
}) {
  const reduce = useEffectiveReducedMotion();
  const router = useRouter();

  const [id, setId] = useState<string>(initial?.id ?? "");
  const [title, setTitle] = useState<string>(initial?.title ?? "");
  const [content, setContent] = useState<string>(initial?.content ?? "");
  const [entryDate, setEntryDate] = useState<string>(initial?.entry_date ?? today);
  const [status, setStatus] = useState<JournalSaveStatus>(initial ? "saved" : "idle");
  const [savedAt, setSavedAt] = useState<string | null>(initial?.updated_at ?? null);
  const [dirty, setDirty] = useState<boolean>(false);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [conflict, setConflict] = useState<boolean>(false);
  const [showPrompts, setShowPrompts] = useState<boolean>(false);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [unsavedOpen, setUnsavedOpen] = useState<boolean>(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  // brain dump -> task
  const [taskOpen, setTaskOpen] = useState<boolean>(false);
  const [taskBusy, setTaskBusy] = useState<boolean>(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState<string>("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority | "">("");
  const [taskCategory, setTaskCategory] = useState<string>("");
  const [taskDue, setTaskDue] = useState<string>("");
  const [selectedText, setSelectedText] = useState<string>("");
  const [createdTaskId, setCreatedTaskId] = useState<string | null>(null);

  const savingRef = useRef<boolean>(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef<string>(initial?.id ?? "");
  const updatedAtRef = useRef<string | null>(initial?.updated_at ?? null);
  const lastSavedRef = useRef<string>(snapshotKey(initial?.title ?? "", initial?.content ?? "", initial?.entry_date ?? today));
  const titleRef = useRef<string>(initial?.title ?? "");
  const contentRef = useRef<string>(initial?.content ?? "");
  const dateRef = useRef<string>(initial?.entry_date ?? today);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // generate draft id ONCE (no hydration mismatch; not rendered before ready)
  useEffect(() => {
    if (!id) { const generated = randomUuid(); idRef.current = generated; queueMicrotask(() => setId(generated)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  // ---- unsaved-changes protection ----
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // SW update guard: expose unsaved state so PWAProvider never reloads mid-edit.
  useEffect(() => {
    document.documentElement.dataset.daynestUnsaved = dirty ? "1" : "0";
    return () => { delete document.documentElement.dataset.daynestUnsaved; };
  }, [dirty]);

  useEffect(() => () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); }, []);

  // offline status
  useEffect(() => {
    const onOffline = () => setStatus("offline");
    const onOnline = () => { /* don't claim saved; let user retry */ if (dirty) setStatus("error"); };
    window.addEventListener("offline", onOffline); window.addEventListener("online", onOnline);
    return () => { window.removeEventListener("offline", onOffline); window.removeEventListener("online", onOnline); };
  }, [dirty]);

  function markDirty() { setDirty(true); setStatus((s) => (s === "offline" ? "offline" : "dirty")); }

  function scheduleSave() {
    if (!autoSave) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => { void saveNow(); }, 1000); // debounce 1000ms; no per-char DB
  }

  async function saveNow(): Promise<boolean> {
    if (savingRef.current) { /* a save is in flight; reschedule to avoid lost latest */ scheduleSave(); return false; }
    const t = titleRef.current; const c = contentRef.current; const d = dateRef.current;
    if (c.trim() === "") { setStatus("dirty"); return false; } // empty entries not saved
    if (c.length > CONTENT_MAX || t.length > TITLE_MAX) { setStatus("error"); return false; }

    const currentKey = snapshotKey(t, c, d);
    if (currentKey === lastSavedRef.current && !conflict) { setDirty(false); return true; } // nothing changed

    if (typeof navigator !== "undefined" && !navigator.onLine) { setStatus("offline"); return false; }

    savingRef.current = true; setStatus("saving"); setConflict(false);
    const snapshotTakenKey = currentKey;
    try {
      const res = await saveJournal({
        id: idRef.current, title: t.trim() === "" ? null : t, content: c, entry_date: d, entry_type: entryType,
        expected_updated_at: updatedAtRef.current,
      });
      if (res.status === "error") {
        setStatus("error");
        if (res.conflict) setConflict(true);
        return false;
      }
      // only mark saved for the snapshot we sent; don't clobber newer typing
      updatedAtRef.current = res.updatedAt ?? updatedAtRef.current;
      if (res.updatedAt) setSavedAt(res.updatedAt);
      lastSavedRef.current = snapshotTakenKey;
      // if user typed while saving, keep dirty + reschedule
      const nowKey = snapshotKey(titleRef.current, contentRef.current, dateRef.current);
      if (nowKey !== snapshotTakenKey) { setDirty(true); setStatus("dirty"); scheduleSave(); }
      else { setDirty(false); setStatus("saved"); }
      router.refresh();
      return true;
    } catch {
      setStatus("error"); return false;
    } finally { savingRef.current = false; }
  }

  // Manual save = explicit toast closure; autosave stays inline-only. Only on server-confirmed result.
  async function manualSave(): Promise<void> {
    if (savingRef.current || content.trim() === "") return; // no duplicate; empty not saved
    const ok = await saveNow();
    if (ok) toast.success(isBrainDump ? "Brain Dump berhasil disimpan." : "Jurnal berhasil disimpan.");
    else toast.error("Belum berhasil disimpan. Coba lagi.");
  }

  // save on blur + close
  async function onBlurSave() { if (autoSave) await saveNow(); }

  function updateContent(v: string) { contentRef.current = v; setContent(v); markDirty(); scheduleSave(); }
  function updateTitle(v: string) { titleRef.current = v; setTitle(v); markDirty(); scheduleSave(); }
  function updateDate(v: string) { dateRef.current = v; setEntryDate(v); markDirty(); scheduleSave(); }

  async function onDelete() {
    if (!idRef.current) return;
    const res = await deleteJournal({ id: idRef.current });
    if (res.status === "error") { toast.error(res.message); return; }
    toast.success(res.message);
    setDirty(false); setConfirmDelete(false);
    router.push(backHref); router.refresh();
  }

  // ---- unsaved leave ----
  function attemptLeave(href: string) {
    if (dirty) { setPendingHref(href); setUnsavedOpen(true); } else router.push(href);
  }
  async function leaveSave() {
    const ok = await saveNow();
    if (ok || !dirty) { setUnsavedOpen(false); if (pendingHref) router.push(pendingHref); }
  }
  function leaveDiscard() { setDirty(false); setUnsavedOpen(false); if (pendingHref) router.push(pendingHref); }

  // ---- brain dump selection -> task ----
  function captureSelection() {
    const sel = typeof window !== "undefined" ? window.getSelection()?.toString().trim() ?? "" : "";
    return sel;
  }
  function openTaskDialog() {
    const sel = captureSelection();
    const base = (sel || "").trim();
    setSelectedText(base);
    setTaskTitle(base.slice(0, 500));
    setTaskDue("");
    setTaskError(null); setCreatedTaskId(null); setTaskOpen(true);
  }
  async function submitTask(e: React.FormEvent) {
    e.preventDefault();
    if (taskBusy) return; // no duplicate on repeated clicks
    if (!selectedText.trim()) { setTaskError("Pilih teks terlebih dahulu."); return; }
    if (!taskTitle.trim()) { setTaskError("Judul task wajib diisi."); return; }
    setTaskBusy(true); setTaskError(null);
    try {
      const res = await createTaskFromSelection({
        id: randomUuid(),
        selected_text: selectedText,
        title: taskTitle.trim(),
        priority: taskPriority || null,
        category_id: taskCategory || null,
        due_date: taskDue,
      });
      if (res.status === "error") { setTaskError(res.message); return; } // keep sheet open; text stays
      setCreatedTaskId(res.id ?? null);
      toast.success(res.message);
    } finally { setTaskBusy(false); }
  }

  const canSave = content.trim() !== "" && content.length <= CONTENT_MAX && title.length <= TITLE_MAX;
  const isBrainDump = mode === "brain_dump";

  return (
    <div className={cn("mx-auto", focusMode ? "max-w-3xl" : "max-w-4xl")}>
      {/* top bar */}
      <AnimatePresence initial={false}>
        {!focusMode ? (
          <motion.header key="bar" initial={reduce ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}
            className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => attemptLeave(backHref)} className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-ink" aria-label="Kembali"><ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Kembali</span></button>
              <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-ink">{isBrainDump ? "Brain Dump" : "Journal"}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <SaveStatus status={status} savedAt={savedAt} />
              {!isBrainDump ? <button type="button" onClick={() => setShowPrompts((v) => !v)} className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted hover:text-ink" aria-expanded={showPrompts}><Sparkles className="h-4 w-4" /> <span className="hidden sm:inline">Pertanyaan</span></button> : null}
              <IconTooltip label="Masuk mode fokus menulis"><button type="button" onClick={() => setFocusMode(true)} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Masuk mode fokus menulis"><Maximize2 className="h-4 w-4" /></button></IconTooltip>
              <Button size="sm" onClick={() => void manualSave()} disabled={!canSave || status === "saving"}><Save className="h-4 w-4" /> Simpan</Button>
              {id ? <IconTooltip label="Hapus entri"><button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Hapus entri"><Trash2 className="h-4 w-4" /></button></IconTooltip> : null}
            </div>
          </motion.header>
        ) : (
          <div key="focus" className="mb-4 flex items-center justify-between gap-2">
            <SaveStatus status={status} savedAt={savedAt} />
            <div className="flex items-center gap-1.5">
              <Button size="sm" onClick={() => void manualSave()} disabled={!canSave || status === "saving"}><Save className="h-4 w-4" /> Simpan</Button>
              <IconTooltip label="Keluar mode fokus menulis"><button type="button" onClick={() => setFocusMode(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Keluar mode fokus menulis"><Minimize2 className="h-4 w-4" /></button></IconTooltip>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* short contextual guidance per type; calm, no pressure */}
      <p className="mb-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        {mode === "brain_dump"
          ? "Tuliskan apa pun yang sedang memenuhi pikiran. Tidak harus rapi. Nanti kamu bisa memilih sebagian menjadi task kalau perlu."
          : entryType === "morning_reflection"
            ? "Suasana pagi yang tenang. Catat satu hal penting dan bagaimana kamu ingin menjalani hari, tanpa harus menyelesaikan semua."
            : entryType === "evening_reflection"
              ? "Akhiri hari dengan lembut. Apa yang berhasil, apa yang dilepaskan, dan apa yang menenangkan untuk besok."
              : "Ruang pribadi untuk mencatat pikiran. Tidak ada jawaban benar; tulis saja."}
      </p>

      {conflict ? (
        <div role="alert" className="mb-3 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">Jurnal ini diubah di tempat lain. <button className="font-medium underline" onClick={() => router.refresh()}>Muat ulang</button> untuk melanjutkan. Tulisanmu dipertahankan di editor.</div>
      ) : null}
      {status === "offline" ? <div role="alert" className="mb-3 rounded-xl border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-[#8a5a1f] dark:text-[#e6c98c]">Tidak dapat menyimpan. Koneksi terputus. Konten dipertahankan.</div> : null}
      {status === "error" ? <div role="alert" className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"><span>Tidak dapat menyimpan. Coba lagi.</span><Button size="sm" variant="outline" onClick={() => void saveNow()}><RefreshCw className="h-3.5 w-3.5" /> Retry</Button></div> : null}

      {/* guided prompts (optional, static, no AI) */}
      <AnimatePresence initial={false}>
        {showPrompts && !isBrainDump ? (
          <motion.div key="prompts" initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduce ? undefined : { opacity: 0, height: 0 }} className="mb-4 overflow-hidden rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-xs font-semibold text-ink">Pertanyaan refleksi (opsional — boleh diabaikan)</p>
            <ul className="mt-2 grid gap-1.5">
              {GUIDED_PROMPTS.map((p) => <li key={p}><button type="button" className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-ink" onClick={() => updateContent(content ? `${content}\n\n${p}\n` : `${p}\n`)}>{p}</button></li>)}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* title + date */}
      {!isBrainDump ? (
        <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_180px]">
          <input aria-label="Judul (opsional)" className="h-11 rounded-[10px] border border-border bg-surface px-3 font-serif text-lg text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring" placeholder="Judul (opsional)" value={title} maxLength={TITLE_MAX} onChange={(e) => updateTitle(e.target.value)} onBlur={() => void onBlurSave()} />
          <input aria-label="Tanggal jurnal" type="date" className="h-11 rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring" value={entryDate} onChange={(e) => updateDate(e.target.value)} onBlur={() => void onBlurSave()} />
        </div>
      ) : (
        <p className="mb-2 text-xs text-muted-foreground">{BRAIN_DUMP_PROMPT}</p>
      )}

      {/* canvas */}
      <textarea
        ref={textareaRef}
        aria-label={isBrainDump ? "Brain Dump" : "Isi jurnal"}
        className="min-h-[52vh] w-full resize-y rounded-2xl border border-border bg-surface px-5 py-4 text-[17px] leading-8 text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-[60vh]"
        style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
        placeholder={isBrainDump ? "Tuliskan apa pun..." : "Mulai dari apa yang ada di kepalamu."}
        value={content}
        maxLength={CONTENT_MAX}
        onChange={(e) => updateContent(e.target.value)}
        onBlur={() => void onBlurSave()}
      />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">{content.length}/{CONTENT_MAX}</span>
        <span>{canSave ? "" : "Isi tidak boleh kosong."}</span>
      </div>

      {/* Brain Dump -> Task (manual; selected text; confirm title + priority; no auto; no duplicate) */}
      {isBrainDump ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => { if (content.trim() && window.confirm("Bersihkan seluruh teks?")) { contentRef.current = ""; setContent(""); markDirty(); } }} disabled={content === ""}><X className="h-4 w-4" /> Bersihkan teks</Button>
          <Button variant="outline" size="sm" onClick={openTaskDialog} disabled={!canSave}><ListPlus className="h-4 w-4" /> Ubah Menjadi Task</Button>
          <span className="text-xs text-muted-foreground">Pilih teks dulu; konfirmasi judul &amp; prioritas. Teks asli tidak dihapus.</span>
        </div>
      ) : null}

      {/* copy reassurance */}
      <p className="mt-6 text-center text-xs text-muted-foreground">Ruang ini milikmu. Tidak harus sempurna. Tulis saja. Hanya kamu yang dapat membaca ini.</p>

      {/* Delete confirm */}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader><DialogTitle>Hapus jurnal{title ? ` "${title}"` : ""}?</DialogTitle><DialogDescription>Tindakan ini tidak dapat dibatalkan. Task yang dibuat dari jurnal tidak ikut terhapus.</DialogDescription></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setConfirmDelete(false)}>Batal</Button><Button variant="danger" onClick={() => void onDelete()}><Trash2 className="h-4 w-4" /> Hapus</Button></div>
        </DialogContent>
      </Dialog>

      {/* Unsaved changes */}
      <Dialog open={unsavedOpen} onOpenChange={setUnsavedOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Perubahan belum tersimpan</DialogTitle><DialogDescription>Kamu punya perubahan yang belum disimpan.</DialogDescription></DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setUnsavedOpen(false)}>Batal</Button>
            <Button variant="outline" onClick={leaveDiscard}>Tinggalkan</Button>
            <Button onClick={() => void leaveSave()}>Simpan dan tinggalkan</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Brain Dump -> Task sheet */}
      <Dialog open={taskOpen} onOpenChange={(o) => { if (!taskBusy) setTaskOpen(o); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Buat task</DialogTitle><DialogDescription>Task independen. Hanya teks terpilih + field ini dikirim. Teks asli tidak dihapus.</DialogDescription></DialogHeader>
          <form onSubmit={submitTask} className="grid gap-3">
            <label className="grid gap-1 text-sm">Judul task<Input value={taskTitle} maxLength={500} onChange={(e) => setTaskTitle(e.target.value)} /></label>
            <label className="grid gap-1 text-sm">Prioritas
              <select className={selectClass} value={taskPriority} onChange={(e) => setTaskPriority(isTaskPriority(e.target.value) ? e.target.value : "")}>
                <option value="">{UNPRIORITIZED_LABEL}</option>
                {PRIORITY_LEVELS.map((p) => <option key={p} value={p}>{p} · {PRIORITY_LABEL[p]}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">Kategori (opsional)
              <select className={selectClass} value={taskCategory} onChange={(e) => setTaskCategory(e.target.value)}><option value="">Belum dikelompokkan</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </label>
            <label className="grid gap-1 text-sm">Tanggal deadline<Input type="date" required value={taskDue} onChange={(e) => setTaskDue(e.target.value)} /></label>
            {taskError ? <p role="alert" className="text-sm text-danger">{taskError}</p> : null}
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={taskBusy} onClick={() => setTaskOpen(false)}>Batal</Button><Button type="submit" disabled={taskBusy || taskTitle.trim() === "" || selectedText.trim() === ""}>{taskBusy ? "Menyimpan…" : "Simpan task"}</Button></div>
            {createdTaskId ? <p className="text-xs text-muted-foreground"><Check className="mr-1 inline h-3.5 w-3.5" /> Task dibuat. <Link href={`/tasks/${createdTaskId}`} className="font-medium text-ink underline">Buka task</Link></p> : null}
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SaveStatus({ status, savedAt }: { status: JournalSaveStatus; savedAt: string | null }) {
  const map: Record<JournalSaveStatus, string> = { idle: "Belum disimpan", dirty: "Belum tersimpan", saving: "Menyimpan...", saved: "Tersimpan", error: "Gagal menyimpan", offline: "Gagal menyimpan" };
  return <span aria-live="polite" aria-atomic="true" className={cn("rounded-full border border-border px-2.5 py-1 text-[11px]", status === "error" || status === "offline" ? "text-danger" : "text-muted-foreground")}>{map[status]}{status === "saved" && savedAt ? ` · ${new Date(savedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : ""}</span>;
}

function snapshotKey(title: string, content: string, date: string): string { return `${title}${content}${date}`; }
function isTaskPriority(v: string): v is TaskPriority { return (PRIORITY_LEVELS as readonly string[]).includes(v); }
function randomUuid(): string { try { return crypto.randomUUID(); } catch { return `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 0x3) | 0x8).toString(16); }); } }
const selectClass = "h-10 rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring";
