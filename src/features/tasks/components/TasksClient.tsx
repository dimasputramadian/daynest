"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  Search, Plus, ChevronLeft, ChevronRight, Filter, ArrowUpDown, ListChecks, Inbox as InboxIcon,
  CalendarClock, CheckCircle2, LayoutList, Clock, AlertTriangle, FolderOpen, RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { CategoryManager } from "@/features/tasks/components/CategoryManager";
import { PrioritySelect } from "@/features/tasks/components/PrioritySelect";
import { PriorityBadge } from "@/features/tasks/components/PriorityBadge";
import { quickAddTask, createTask, setTaskStatus } from "@/features/tasks/actions";
import { isOverdue, isInboxTask, isUpcomingTask, isTodayTask } from "@/features/tasks/time";
import { formatDateOnly, formatTime, formatDuration, subtaskProgress, STATUS_LABEL, CATEGORY_COLOR_VAR } from "@/features/tasks/format";
import type { Category, Task, TaskView } from "@/features/tasks/types";
import { FILTER_STATUSES, SORT_FIELDS, type SortField, type SortDirection, type FilterStatus } from "@/features/tasks/schema";

const VIEWS: { key: TaskView; label: string; href: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "all", label: "Semua", href: "/tasks", icon: LayoutList },
  { key: "inbox", label: "Inbox", href: "/tasks/inbox", icon: InboxIcon },
  { key: "upcoming", label: "Mendatang", href: "/tasks/upcoming", icon: CalendarClock },
  { key: "completed", label: "Selesai", href: "/tasks/completed", icon: CheckCircle2 },
];

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: "created_at", label: "Dibuat" },
  { value: "updated_at", label: "Diperbarui" },
  { value: "title", label: "Judul" },
  { value: "planned_date", label: "Tanggal rencana" },
  { value: "due_date", label: "Deadline" },
  { value: "priority", label: "Prioritas" },
  { value: "estimated_duration_minutes", label: "Durasi" },
];

const PRIORITY_ORDER: Record<string, number> = { P1: 0, P2: 1, P3: 2, P4: 3 };

export function TasksClient({
  view,
  tasks,
  categories,
  timezone,
  today,
}: {
  view: TaskView;
  tasks: Task[];
  categories: Category[];
  timezone: string;
  today: string;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [pending, startTransition] = useTransition();

  const [query, setQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterOverdue, setFilterOverdue] = useState(false);
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showForm, setShowForm] = useState(false);
  const [quickTitle, setQuickTitle] = useState("");
  const [showCategories, setShowCategories] = useState(false);

  // ---- view filtering ----
  const viewFiltered = useMemo(() => {
    return tasks.filter((t) => {
      if (view === "inbox") return isInboxTask(t);
      if (view === "upcoming") return isUpcomingTask(t, today);
      if (view === "completed") return t.status === "completed";
      return true;
    });
  }, [tasks, view, today]);

  // ---- user filters + search ----
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return viewFiltered.filter((t) => {
      if (q) {
        const hay = [t.title, t.description ?? "", ...t.subtasks.map((s) => s.title)].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterStatus !== "all" && t.status !== filterStatus) return false;
      if (filterCategory !== "all" && (t.category_id ?? "") !== filterCategory) return false;
      if (filterPriority !== "all" && (t.priority ?? "") !== filterPriority) return false;
      if (filterOverdue && !isOverdue(t, timezone)) return false;
      return true;
    });
  }, [viewFiltered, query, filterStatus, filterCategory, filterPriority, filterOverdue, timezone]);

  // ---- sorting ----
  const sorted = useMemo(() => {
    const arr = [...filtered];
    const dir = sortDir === "asc" ? 1 : -1;
    arr.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "title": cmp = a.title.localeCompare(b.title, "id-ID"); break;
        case "planned_date": cmp = cmpNullable(a.planned_date, b.planned_date); break;
        case "due_date": cmp = cmpNullable(a.due_date, b.due_date); break;
        case "priority": cmp = cmpNullable(PRIORITY_ORDER[a.priority ?? ""] ?? null, PRIORITY_ORDER[b.priority ?? ""] ?? null); break;
        case "estimated_duration_minutes": cmp = cmpNullable(a.estimated_duration_minutes, b.estimated_duration_minutes); break;
        case "updated_at": cmp = a.updated_at.localeCompare(b.updated_at); break;
        case "created_at":
        default: cmp = a.created_at.localeCompare(b.created_at); break;
      }
      return cmp * dir;
    });
    return arr;
  }, [filtered, sortField, sortDir]);

  // ---- pagination ----
  const total = sorted.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // reset to first page when filters change
  const resetPage = () => setPage(1);

  const hasActiveFilters = query !== "" || filterStatus !== "all" || filterCategory !== "all" || filterPriority !== "all" || filterOverdue;

  const todayTasks = useMemo(() => tasks.filter((t) => isTodayTask(t, today)), [tasks, today]);

  // ---- mutations ----
  const submitQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    startTransition(async () => {
      const res = await quickAddTask({ title });
      if (res.status === "error") { toast.error(res.message); return; }
      toast.success(res.message);
      setQuickTitle("");
    });
  };

  const toggleComplete = (task: Task) => {
    const next = task.status === "completed" ? "pending" : "completed";
    startTransition(async () => {
      const res = await setTaskStatus({ id: task.id, status: next });
      if (res.status === "error") toast.error(res.message);
      else toast.success(res.message);
    });
  };

  const clearFilters = () => {
    setQuery(""); setFilterStatus("all"); setFilterCategory("all"); setFilterPriority("all"); setFilterOverdue(false); resetPage();
  };

  return (
    <div className="mx-auto max-w-5xl">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Tasks</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">Manajemen Tugas</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {today ? <>Hari ini <span className="tabular-nums">{formatDateOnly(today)}</span> · </> : null}
            Zona waktu <span className="font-medium text-ink">{timezone}</span>
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Kumpulkan semua tugas, pilih prioritas, dan tandai satu hal yang sudah selesai. Satu langkah kecil juga berarti.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowCategories((v) => !v)} aria-expanded={showCategories}>
            <FolderOpen className="h-4 w-4" /> Kategori
          </Button>
          <Button onClick={() => setShowForm((v) => !v)} aria-expanded={showForm}>
            <Plus className="h-4 w-4" /> Task baru
          </Button>
        </div>
      </div>

      {/* view tabs */}
      <nav aria-label="Tampilan task" className="mt-6">
        <ul className="flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
          {VIEWS.map((v) => {
            const active = v.key === view;
            const Icon = v.icon;
            return (
              <li key={v.key}>
                <Link
                  href={v.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-ink",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {v.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* quick add */}
      <form onSubmit={submitQuickAdd} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Input
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Tambah cepat: apa yang ingin kamu selesaikan?"
          aria-label="Judul task cepat"
          className="flex-1"
        />
        <Button type="submit" variant="secondary" disabled={pending || quickTitle.trim() === ""}>
          <Plus className="h-4 w-4" /> Tambah cepat
        </Button>
      </form>

      {/* full create form */}
      <AnimatePresence initial={false}>
        {showForm ? (
          <motion.section
            key="new-task"
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="mt-4 rounded-xl border border-border bg-surface p-5">
              <h2 className="mb-4 font-serif text-xl tracking-tight text-ink">Task baru</h2>
              <TaskForm
                categories={categories}
                submitLabel="Buat task"
                busy={pending}
                onCancel={() => setShowForm(false)}
                onSubmit={async (values) => {
                  const res = await createTask(values);
                  if (res.status === "error") { toast.error(res.message); return; }
                  toast.success(res.message);
                  setShowForm(false);
                  router.refresh();
                }}
              />
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* categories */}
      <AnimatePresence initial={false}>
        {showCategories ? (
          <motion.div key="cats" initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduce ? undefined : { opacity: 0, height: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
            <div className="mt-4"><CategoryManager categories={categories} /></div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* filters */}
      <section aria-label="Filter dan pengurutan" className="mt-6 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => { setQuery(e.target.value); resetPage(); }}
              placeholder="Cari judul atau deskripsi…"
              aria-label="Cari task"
              className="pl-9"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Filter className="h-4 w-4" />
            <select aria-label="Filter status" className={selectClass} value={filterStatus} onChange={(e) => { setFilterStatus(toFilterStatus(e.target.value)); resetPage(); }}>
              <option value="all">Semua status</option>
              <option value="pending">Belum dikerjakan</option>
              <option value="in_progress">Sedang dikerjakan</option>
              <option value="completed">Selesai</option>
            </select>
          </label>

          <select aria-label="Filter kategori" className={selectClass} value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); resetPage(); }}>
            <option value="all">Semua kategori</option>
            <option value="">Tanpa kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select aria-label="Filter prioritas" className={selectClass} value={filterPriority} onChange={(e) => { setFilterPriority(e.target.value); resetPage(); }}>
            <option value="all">Semua prioritas</option>
            <option value="">Tanpa prioritas</option>
            <option value="P1">P1</option><option value="P2">P2</option><option value="P3">P3</option><option value="P4">P4</option>
          </select>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={filterOverdue} onChange={(e) => { setFilterOverdue(e.target.checked); resetPage(); }} className="h-4 w-4 rounded accent-[#354839]" />
            Terlambat
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowUpDown className="h-4 w-4" />
            <select aria-label="Urutkan" className={selectClass} value={sortField} onChange={(e) => setSortField(toSortField(e.target.value))}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <Button variant="outline" size="sm" onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))} aria-label={sortDir === "asc" ? "Urutan menaik" : "Urutan menurun"}>
            {sortDir === "asc" ? "Menaik" : "Menurun"}
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums">{total} task</span>
          {hasActiveFilters ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}><RotateCcw className="h-4 w-4" /> Reset filter</Button>
          ) : null}
        </div>
      </section>

      {/* task list */}
      <section aria-label="Daftar task" className="mt-4" aria-busy={pending}>
        {pageItems.length === 0 ? (
          <EmptyState view={view} hasActiveFilters={hasActiveFilters} onClear={clearFilters} />
        ) : (
          <motion.ul layout={!reduce} className="grid gap-2">
            <AnimatePresence initial={false}>
              {pageItems.map((task) => (
                <TaskRow key={task.id} task={task} timezone={timezone} pending={pending} reduce={Boolean(reduce)} onToggle={() => toggleComplete(task)} />
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </section>

      {/* pagination */}
      {total > 0 ? (
        <nav aria-label="Paginasi" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <label htmlFor="page-size">Per halaman</label>
            <select id="page-size" className={selectClass} value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); resetPage(); }}>
              {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Halaman sebelumnya"><ChevronLeft className="h-4 w-4" /></Button>
            <span className="text-sm tabular-nums text-muted-foreground">Halaman {currentPage} / {pageCount}</span>
            <Button variant="outline" size="sm" disabled={currentPage >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} aria-label="Halaman berikutnya"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </nav>
      ) : null}

      {/* summary for today (informational; not Daily Top Three) */}
      {view === "all" && todayTasks.length > 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">{todayTasks.length} task terjadwal hari ini.</p>
      ) : null}
    </div>
  );
}

function TaskRow({ task, timezone, pending, reduce, onToggle }: { task: Task; timezone: string; pending: boolean; reduce: boolean; onToggle: () => void }) {
  const overdue = isOverdue(task, timezone);
  const progress = subtaskProgress(task.subtasks);
  const completed = task.status === "completed";

  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -4 }}
      transition={{ duration: 0.15 }}
      className={cn("rounded-xl border border-border bg-surface p-3 transition-colors hover:border-[#c9c4b3] dark:hover:border-[#4a574b]", completed && "opacity-70")}
    >
      <div className="flex items-start gap-3">
        <Checkbox checked={completed} disabled={pending} onChange={onToggle} aria-label={completed ? `Buka kembali "${task.title}"` : `Tandai "${task.title}" selesai`} className="mt-1" />
        <div className="min-w-0 flex-1">
          <Link href={`/tasks/${task.id}`} className="group flex items-center gap-2">
            <span className={cn("truncate font-medium text-ink group-hover:underline", completed && "text-muted-foreground line-through")}>{task.title}</span>
            {overdue ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-semibold text-danger"><AlertTriangle className="h-3 w-3" /> Terlambat</span>
            ) : null}
          </Link>
          {task.description ? <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{task.description}</p> : null}

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
            {task.category ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-muted-foreground">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLOR_VAR[task.category.color] }} aria-hidden />
                {task.category.name}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
                <PriorityBadge priority={task.priority} size="sm" showLabel={false} animate={false} />
                <Link href={`/focus?task=${task.id}`} className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2 text-[11px] font-medium text-ink transition-colors hover:bg-muted" aria-label={`Start Focus "${task.title}"`}><Clock className="h-3.5 w-3.5" aria-hidden /> <span className="sr-only sm:not-sr-only">Focus</span></Link>
            <PrioritySelect
                  taskId={task.id}
                  priority={task.priority}
                  size="sm"
                  ariaLabel={`Prioritas task ${task.title}`}
                />
              </span>
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5", statusTone(task.status))}>{STATUS_LABEL[task.status]}</span>
            {task.planned_date ? <span className="inline-flex items-center gap-1 text-muted-foreground"><CalendarClock className="h-3 w-3" /> {formatDateOnly(task.planned_date)}</span> : null}
            {task.due_date ? (
              <span className={cn("inline-flex items-center gap-1", overdue ? "text-danger" : "text-muted-foreground")}>
                Deadline {formatDateOnly(task.due_date)}{task.due_time ? ` ${formatTime(task.due_time)}` : ""}
              </span>
            ) : null}
            {task.estimated_duration_minutes != null ? <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="h-3 w-3" /> {formatDuration(task.estimated_duration_minutes)}</span> : null}
            {progress.total > 0 ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground"><ListChecks className="h-3 w-3" /> {progress.done}/{progress.total}</span>
            ) : null}
          </div>

          {progress.total > 0 ? (
            <div className="mt-2 h-1 w-full max-w-[200px] overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(progress.ratio * 100)}%` }} />
            </div>
          ) : null}
        </div>
      </div>
    </motion.li>
  );
}

function EmptyState({ view, hasActiveFilters, onClear }: { view: TaskView; hasActiveFilters: boolean; onClear: () => void }) {
  const copy: Record<TaskView, { title: string; body: string }> = {
    all: { title: "Belum ada task", body: "Mulai dengan satu langkah kecil. Tambahkan task pertamamu." },
    inbox: { title: "Inbox kosong", body: "Task tanpa tanggal rencana akan muncul di sini." },
    upcoming: { title: "Tidak ada task mendatang", body: "Jadwalkan task dengan tanggal rencana atau deadline." },
    completed: { title: "Belum ada task selesai", body: "Task yang kamu selesaikan akan muncul di sini." },
  };
  const c = copy[view];
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface/60 px-6 py-12 text-center">
      <p className="font-serif text-xl tracking-tight text-ink">{hasActiveFilters ? "Tidak ada hasil" : c.title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{hasActiveFilters ? "Tidak ada task yang cocok dengan filter. Coba ubah kata kunci atau reset filter." : c.body}</p>
      {hasActiveFilters ? <Button variant="outline" className="mt-4" onClick={onClear}>Reset filter</Button> : null}
    </div>
  );
}

function statusTone(status: string): string {
  if (status === "completed") return "bg-success-bg text-[#3e6b4a] dark:text-[#a9d3b3]";
  if (status === "in_progress") return "bg-warning-bg text-[#8a5a1f] dark:text-[#e6c98c]";
  return "bg-muted text-muted-foreground";
}

function cmpNullable(a: string | number | null, b: string | number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1; // nulls last
  if (b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b));
}

const selectClass = "h-9 rounded-[10px] border border-border bg-surface px-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring";

function toFilterStatus(v: string): FilterStatus {
  return isOneOf(FILTER_STATUSES, v) ? v : "all";
}
function toSortField(v: string): SortField {
  return isOneOf(SORT_FIELDS, v) ? v : "created_at";
}
function isOneOf<const T extends readonly string[]>(list: T, v: string): v is T[number] {
  return (list as readonly string[]).includes(v);
}

