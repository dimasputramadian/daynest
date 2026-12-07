"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import {
  Play, Pause, RotateCcw, Square, SkipForward, Volume2, VolumeX, Maximize, Minimize, X, Check, CheckCircle2,
  Coffee, PlayCircle, ListTodo, Settings2, Sparkles, LogIn, Focus as FocusIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconTooltip } from "@/components/ui/icon-tooltip";

import { cn } from "@/lib/utils";
import { useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { MotionPreferences } from "@/components/layout/motion-preferences";
import { setTaskStatus } from "@/features/tasks/actions";
import { setTimerSoundPreferences } from "@/features/focus/actions";
import { useFocusTimer } from "@/features/focus/useFocusTimer";
import { MODE_LABEL, SESSION_TYPE_LABEL, type FocusMode, type PomodoroSettings } from "@/features/focus/types";
import { DEFAULT_POMODORO, CUSTOM_MIN_SECONDS, CUSTOM_MAX_SECONDS, CUSTOM_PRESETS_MINUTES } from "@/features/focus/types";
import { formatClock } from "@/features/focus/timer-engine";
import type { TimerSoundKind } from "@/lib/audio/timer-sounds";
import type { Task } from "@/features/tasks/types";
import type { ReducedMotionPreference } from "@/types/database";

type SoundPrefs = { enabled: boolean; volume: number };

export function FocusShell(props: {
  userId: string | null;
  isAuthenticated: boolean;
  sound: SoundPrefs;
  pomodoro: PomodoroSettings;
  tasks: Task[];
  initialTaskId?: string | null;
  reducedMotion?: ReducedMotionPreference;
}) {
  return (
    <MotionPreferences preference={props.reducedMotion ?? "system"}>
      <FocusShellInner {...props} />
    </MotionPreferences>
  );
}

function FocusShellInner({
  userId, isAuthenticated, sound, pomodoro: pomodoroDefaults, tasks, initialTaskId,
}: {
  userId: string | null; isAuthenticated: boolean; sound: SoundPrefs; pomodoro: PomodoroSettings; tasks: Task[]; initialTaskId?: string | null;
}) {
  const reduce = useEffectiveReducedMotion();
  const router = useRouter();

  const initialTitle = tasks.find((t) => t.id === initialTaskId)?.title ?? null;

  const timer = useFocusTimer({ userId, isAuthenticated, sound, pomodoro: pomodoroDefaults, initialTaskId: initialTaskId ?? null, initialTaskTitle: initialTitle });
  const { session, snapshot, restored } = timer;
  const pomodoro = timer.pomodoro;

  const [hideChrome, setHideChrome] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(Math.round((session?.plannedDurationSeconds ?? 1500) / 60));
  const rootRef = useRef<HTMLDivElement>(null);
  const [announce, setAnnounce] = useState("");

  const sessionType = session?.sessionType ?? "focus";
  const isRunning = snapshot.status === "running";
  const isPaused = snapshot.status === "paused";
  const isActive = isRunning || isPaused;
  const isStopwatch = timer.mode === "stopwatch";
  const focusCount = session?.focusSessionsCompleted ?? 0;

  // ---- milestone announcements (not every second) ----
  useEffect(() => {
    if (snapshot.status !== "running" || snapshot.plannedMs === null) return;
    const rem = snapshot.remainingMs;
    const msgs: string[] = [];
    if (rem <= 30 * 1000 && rem > 29 * 1000) msgs.push("30 detik tersisa");
    if (rem <= 60 * 1000 && rem > 59 * 1000) msgs.push("1 menit tersisa");
    if (rem <= 5 * 60 * 1000 && rem > 5 * 60 * 1000 - 1000) msgs.push("5 menit tersisa");
    if (msgs.length) queueMicrotask(() => setAnnounce(msgs.join(", ")));
  }, [snapshot.remainingMs, snapshot.status, snapshot.plannedMs]);

  useEffect(() => { if (snapshot.status === "completed") queueMicrotask(() => setAnnounce("Waktu selesai")); }, [snapshot.status]);

  // sync custom minutes when idle session planned changes
  useEffect(() => {
    if (timer.mode === "custom" && !isActive && session?.plannedDurationSeconds != null) { const secs = session.plannedDurationSeconds; queueMicrotask(() => setCustomMinutes(Math.round(secs / 60))); }
  }, [timer.mode, isActive, session?.plannedDurationSeconds]);

  // ---- fullscreen ----
  const toggleFullscreen = useCallback(async () => {
    const el = rootRef.current; if (!el) return;
    try {
      if (!document.fullscreenElement) { await el.requestFullscreen(); setFullscreen(true); }
      else { await document.exitFullscreen(); setFullscreen(false); }
    } catch { /* fullscreen not available */ }
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // ---- keyboard ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null;
      const typing = target ? (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable) : false;
      if (e.key === "Escape") {
        if (hideChrome) { setHideChrome(false); return; }
        if (document.fullscreenElement) { void document.exitFullscreen(); }
      }
      if (typing) return;
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        if (isRunning) timer.pause(); else if (isPaused) timer.resume(); else timer.start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isRunning, isPaused, timer, hideChrome]);

  // ---- sound ----
  const updateSound = (next: SoundPrefs) => {
    timer.setSound(next);
    if (isAuthenticated) void setTimerSoundPreferences(next).then((r) => { if (r.status === "error") toast.error(r.message); });
  };

  const preview = async (kind: TimerSoundKind = "timerComplete") => {
    const played = await timer.previewSound(kind);
    if (!played) toast.info("Suara belum tersedia.");
  };

  // ---- task completion (optional; NOT automatic) ----
  const markTaskDone = async () => {
    if (!session?.taskId) return;
    const res = await setTaskStatus({ id: session.taskId, status: "completed" });
    if (res.status === "error") toast.error(res.message); else { toast.success(res.message); router.refresh(); }
  };

  const progress = snapshot.progress;
  const display = formatClock(snapshot.displaySeconds);
  const sessionLabel = SESSION_TYPE_LABEL[sessionType];
  const title = snapshot.status === "completed" ? `(Selesai) Fokus — ${sessionLabel}` : `Fokus — ${sessionLabel}`;

  useEffect(() => { document.title = title; return () => { document.title = "Daynest"; }; }, [title]);


  // SW update guard: jangan reload/update saat sesi fokus aktif/paused.
  useEffect(() => {
    const active = snapshot.status === "running" || snapshot.status === "paused";
    if (active) document.documentElement.dataset.daynestFocusActive = "1";
    else delete document.documentElement.dataset.daynestFocusActive;
    return () => { delete document.documentElement.dataset.daynestFocusActive; };
  }, [snapshot.status]);

  return (
    <div ref={rootRef} className={cn("focus-shell min-h-screen bg-canvas text-ink", hideChrome && "focus-chrome-hidden", fullscreen && "fixed inset-0 z-50 overflow-auto bg-canvas")}>
      {/* top bar */}
      <AnimatePresence initial={false}>
        {!hideChrome ? (
          <motion.header
            key="top"
            initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
            className="sticky top-0 z-20 border-b border-border bg-canvas/95 px-4 py-3 backdrop-blur-sm sm:px-6"
          >
            <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
              <Link href={isAuthenticated ? "/today" : "/"} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink" aria-label="Keluar dari Focus">
                <X className="h-4 w-4" /> <span className="hidden sm:inline">Keluar</span>
              </Link>

              <ModeTabs mode={timer.mode} disabled={isActive} onChange={timer.setMode} />

              <div className="flex items-center gap-1.5">
                <SoundControl enabled={timer.sound.enabled} volume={timer.sound.volume} onChange={updateSound} onPreview={preview} />
                <IconTooltip label={settingsOpen ? "Tutup pengaturan durasi" : "Buka pengaturan durasi"}>
                  <button type="button" onClick={() => setSettingsOpen((v) => !v)} aria-label={settingsOpen ? "Tutup pengaturan durasi" : "Buka pengaturan durasi"} aria-expanded={settingsOpen} className={iconBtn}><Settings2 className="h-4 w-4" /></button>
                </IconTooltip>
                <IconTooltip label={fullscreen ? "Keluar layar penuh" : "Masuk layar penuh"}>
                  <button type="button" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? "Keluar layar penuh" : "Masuk layar penuh"} className={iconBtn}>{fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}</button>
                </IconTooltip>
                <IconTooltip label="Sembunyikan kontrol (mode fokus)">
                  <button type="button" onClick={() => setHideChrome(true)} aria-label="Sembunyikan kontrol (mode fokus)" className={iconBtn}><FocusIcon className="h-4 w-4" /></button>
                </IconTooltip>
              </div>
            </div>
          </motion.header>
        ) : null}
      </AnimatePresence>

      {hideChrome ? (
        <IconTooltip label="Tampilkan kontrol" className="fixed right-3 top-3 z-30">
          <button type="button" onClick={() => setHideChrome(false)} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface/90 px-2.5 text-xs text-muted-foreground hover:text-ink" aria-label="Tampilkan kontrol">
            <Minimize className="h-4 w-4" /> <span>Keluar fokus</span>
          </button>
        </IconTooltip>
      ) : null}

      <main className="mx-auto flex max-w-3xl flex-col items-center px-4 pb-28 pt-8 sm:px-6">
        {/* session label */}
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{sessionLabel}</p>
        <p className="mx-auto mt-1 max-w-lg text-center text-xs text-muted-foreground">
          {timer.mode === "pomodoro"
            ? "Satu pekerjaan, interval fokus ringan. Istirahat juga bagian proses."
            : timer.mode === "custom"
              ? "Atur durasi yang nyaman untuk kamu. Berhenti kapan saja tanpa penalti."
              : "Ukur waktu berjalan tanpa batas. Stop menyimpan durasi, bukan penilaian."}
        </p>

        {!restored ? <p className="mt-2 text-xs text-muted-foreground" role="status">Memulihkan sesi...</p> : null}

        {/* stuck-session recovery */}
        {timer.stuckSession ? (
          <div className="mt-4 w-full max-w-md rounded-2xl border border-border bg-surface p-4" role="status" aria-live="polite">
            <p className="text-sm font-medium text-ink">Ada sesi fokus lama yang masih aktif</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sesi sebelumnya ({SESSION_TYPE_LABEL[timer.stuckSession.sessionType]} • {MODE_LABEL[timer.stuckSession.mode]}) belum selesai di server. Riwayat tetap aman.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={timer.continueStuckSession} className="min-h-[40px]"><Play className="h-4 w-4" /> Lanjutkan sesi lama</Button>
              <Button size="sm" variant="outline" onClick={() => void timer.cancelStuckSession()} className="min-h-[40px]"><X className="h-4 w-4" /> Batalkan sesi lama</Button>
              <Button size="sm" variant="ghost" onClick={timer.dismissStuckSession} className="min-h-[40px]">Nanti</Button>
            </div>
          </div>
        ) : null}

        {/* timer ring + digits */}
        <div className="mt-4">
          <TimerRing progress={progress} reduce={reduce} running={isRunning} completed={snapshot.status === "completed"}>
            <span className="tabular-nums" style={{ fontSize: "clamp(56px, 18vw, 160px)", lineHeight: 1, fontWeight: 600, letterSpacing: "-0.02em" }} aria-live="off">{display}</span>
          </TimerRing>
        </div>

        {/* announcements (not every second) */}
        <p className="sr-only" aria-live="polite" aria-atomic="true">{announce}</p>
        <p className="sr-only" role="timer" aria-label={`${sessionLabel} ${display}`}>{display}</p>

        {/* task */}
        <div className="mt-5 w-full max-w-md">
          {isAuthenticated ? (
            <TaskPicker tasks={tasks} value={session?.taskId ?? null} disabled={isActive} onChange={(id, title) => timer.setTask(id, title)} />
          ) : (
            <p className="text-center text-xs text-muted-foreground">Fokus tanpa task.</p>
          )}
          {session?.taskTitle ? <p className="mt-2 truncate text-center text-sm font-medium text-ink">{session.taskTitle}</p> : null}
        </div>

        {/* session dots (Pomodoro) */}
        {timer.mode === "pomodoro" ? <SessionDots count={4} completed={focusCount} active={sessionType === "focus" ? focusCount : focusCount} /> : null}

        {/* settings */}
        <AnimatePresence initial={false}>
          {settingsOpen ? (
            <motion.div key="settings" initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduce ? undefined : { opacity: 0, height: 0 }} className="w-full max-w-md overflow-hidden">
              <div className="mt-4 rounded-2xl border border-border bg-surface p-4">
                {timer.mode === "pomodoro" ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <NumField label="Fokus (mnt)" value={Math.round((session?.plannedDurationSeconds ?? pomodoro.focusSeconds) / 60)} min={1} max={180} disabled={isActive} onChange={(v) => timer.setPomodoro({ focusSeconds: v * 60 })} />
                    <NumField label="Short break" value={Math.round(pomodoro.shortBreakSeconds / 60)} min={1} max={180} disabled={isActive} onChange={(v) => timer.setPomodoro({ shortBreakSeconds: v * 60 })} />
                    <NumField label="Long break" value={Math.round(pomodoro.longBreakSeconds / 60)} min={1} max={180} disabled={isActive} onChange={(v) => timer.setPomodoro({ longBreakSeconds: v * 60 })} />
                    <NumField label="Sesi sebelum long" value={pomodoro.sessionsBeforeLongBreak} min={1} max={12} disabled={isActive} onChange={(v) => timer.setPomodoro({ sessionsBeforeLongBreak: v })} />
                  </div>
                ) : null}

                {timer.mode === "custom" ? (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-ink">Durasi (menit, {CUSTOM_MIN_SECONDS / 60}-{CUSTOM_MAX_SECONDS / 60})</p>
                    <div className="flex flex-wrap gap-1.5">
                      {CUSTOM_PRESETS_MINUTES.map((m) => (
                        <button key={m} type="button" disabled={isActive} onClick={() => { setCustomMinutes(m); timer.setCustomSeconds(m * 60); }} className={cn("rounded-full border border-border px-3 py-1 text-xs hover:bg-muted", customMinutes === m && "bg-primary text-primary-foreground")}>{m}</button>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Input type="number" min={CUSTOM_MIN_SECONDS / 60} max={CUSTOM_MAX_SECONDS / 60} value={customMinutes} disabled={isActive} aria-label="Durasi custom menit"
                        onChange={(e) => { const v = Number(e.target.value); setCustomMinutes(v); timer.setCustomSeconds((Number.isFinite(v) ? v : 1) * 60); }} className="h-9 w-24" />
                      <span className="text-xs text-muted-foreground">menit</span>
                    </div>
                  </div>
                ) : null}

                {timer.mode === "stopwatch" ? <p className="text-xs text-muted-foreground">Stopwatch tanpa batas. Stop menyimpan durasi aktual.</p> : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* controls */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-canvas/95 px-4 py-3 backdrop-blur-sm sm:px-6" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-2" role="group" aria-label="Kontrol timer">
            {!isActive && snapshot.status !== "completed" ? (
              <Button onClick={timer.start} disabled={timer.starting} className="min-h-[48px] min-w-[120px]"><Play className="h-4 w-4" /> {timer.starting ? "Memulai..." : "Start"}</Button>
            ) : null}
            {isRunning ? <Button variant="secondary" onClick={timer.pause} className="min-h-[48px]"><Pause className="h-4 w-4" /> Pause</Button> : null}
            {isPaused ? <Button onClick={timer.resume} className="min-h-[48px]"><Play className="h-4 w-4" /> Resume</Button> : null}
            {isActive ? <Button variant="outline" onClick={() => { if (timer.stop()) toast.success("Sesi dihentikan. Kamu bisa mulai lagi kapan saja."); }} className="min-h-[48px]"><Square className="h-4 w-4" /> Stop</Button> : null}
            {!isStopwatch && isActive ? <Button variant="outline" onClick={() => { timer.skip(); toast.success("Sesi dilewati."); }} className="min-h-[48px]"><SkipForward className="h-4 w-4" /> Skip</Button> : null}
            <Button variant="outline" onClick={() => { timer.reset(); toast.success("Timer diatur ulang."); }} className="min-h-[48px]"><RotateCcw className="h-4 w-4" /> Reset</Button>
          </div>
        </div>
      </main>

      {/* guest banner */}
      {!isAuthenticated ? (
        <div className="mx-auto mb-24 max-w-3xl px-4">
          <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted-foreground">
            <Sparkles className="mr-1.5 inline h-4 w-4" aria-hidden /> Timer bisa dipakai tanpa login.{" "}
            <Link href="/login" className="font-medium text-ink underline underline-offset-4"><LogIn className="mr-1 inline h-3.5 w-3.5" />Masuk untuk menyimpan riwayat fokus dan menghubungkan task.</Link>
          </div>
        </div>
      ) : null}

      {/* completion overlay */}
      <AnimatePresence>
        {timer.completedOverlay ? (
          <motion.div key="completion" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.24 }} className="fixed inset-0 z-40 flex items-center justify-center bg-[#292f29]/50 px-4" role="dialog" aria-modal="true" aria-label="Sesi selesai">
            <motion.div initial={reduce ? false : { opacity: 0, scale: 0.97, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.24 }} className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-6 w-6 text-success" aria-hidden />
                <h2 className="font-serif text-xl tracking-tight text-ink">{isStopwatch ? "Sesi dihentikan." : sessionType === "focus" ? "Waktu fokus selesai." : "Istirahat selesai."}</h2>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {sessionType === "focus" ? "Ingin melanjutkan atau beristirahat?" : "Siap kembali fokus?"} Tidak ada penalti.
                {session?.taskId ? " Task tidak otomatis ditandai selesai." : ""}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={timer.continueFocus} className="min-h-[44px]"><PlayCircle className="h-4 w-4" /> Lanjutkan fokus</Button>
                {timer.mode !== "stopwatch" ? (
                  <>
                    <Button variant="secondary" onClick={() => timer.takeBreak("short_break")} className="min-h-[44px]"><Coffee className="h-4 w-4" /> Short break</Button>
                    <Button variant="secondary" onClick={() => timer.takeBreak("long_break")} className="min-h-[44px]"><Coffee className="h-4 w-4" /> Long break</Button>
                  </>
                ) : null}
                {session?.taskId ? <Button variant="outline" onClick={() => void markTaskDone()} className="min-h-[44px]"><Check className="h-4 w-4" /> Tandai task selesai</Button> : null}
                {session?.taskId ? <Button variant="outline" onClick={() => router.push(`/tasks/${session.taskId}`)} className="min-h-[44px]"><ListTodo className="h-4 w-4" /> Buka task</Button> : null}
                <Button variant="outline" onClick={timer.finish} className="min-h-[44px]"><X className="h-4 w-4" /> Akhiri</Button>
              </div>

              <p className="mt-3 text-[11px] text-muted-foreground">{sessionLabel} • {formatClock(snapshot.actualDurationSeconds)}</p>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

// ----------------------------- pieces -----------------------------

function ModeTabs({ mode, disabled, onChange }: { mode: FocusMode; disabled: boolean; onChange: (m: FocusMode) => void }) {
  const modes: FocusMode[] = ["pomodoro", "custom", "stopwatch"];
  return (
    <div role="tablist" aria-label="Mode timer" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
      {modes.map((m) => (
        <button key={m} type="button" role="tab" aria-selected={mode === m} disabled={disabled} onClick={() => onChange(m)}
          className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors", mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-ink")}>
          {MODE_LABEL[m]}
        </button>
      ))}
    </div>
  );
}

function TimerRing({ progress, reduce, running, completed, children }: { progress: number; reduce: boolean; running: boolean; completed: boolean; children: React.ReactNode }) {
  const size = 320; const stroke = 6; const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(1, progress)));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: "min(420px, 80vw)", height: "min(420px, 80vw)" }} role="img" aria-label="Progress timer">
      <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} className="text-ink" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset} className={cn("text-primary", completed && "text-success")}
          style={{ transition: reduce ? "none" : `stroke-dashoffset ${running ? 0.25 : 0.2}s linear` }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

function SessionDots({ count, completed, active }: { count: number; completed: number; active: number }) {
  return (
    <div className="mt-4 flex items-center gap-2" aria-label={`Sesi ${Math.min(completed, count)} dari ${count}`}>
      {Array.from({ length: count }).map((_, i) => {
        const done = i < completed;
        const isActive = i === active && !done;
        return <span key={i} className={cn("inline-flex h-2.5 w-2.5 items-center justify-center rounded-full border", done ? "border-primary bg-primary" : isActive ? "border-primary bg-primary/40" : "border-border bg-transparent")} aria-hidden>
          {done ? <Check className="h-2 w-2 text-primary-foreground" /> : null}
        </span>;
      })}
      <span className="sr-only">Sesi {Math.min(completed, count)} dari {count}</span>
    </div>
  );
}

function SoundControl({ enabled, volume, onChange, onPreview }: { enabled: boolean; volume: number; onChange: (s: SoundPrefs) => void; onPreview: () => void }) {
  const soundLabel = enabled ? "Matikan suara" : "Nyalakan suara";
  return (
    <div className="flex items-center gap-1.5">
      <IconTooltip label={soundLabel}>
        <button type="button" onClick={() => onChange({ enabled: !enabled, volume })} aria-label={soundLabel} aria-pressed={enabled} className={iconBtn}>{enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
      </IconTooltip>
      <label className="hidden items-center gap-1 sm:inline-flex">
        <span className="sr-only">Volume suara</span>
        <input type="range" min={0} max={100} value={Math.round(volume * 100)} aria-label="Volume suara" title={`Volume ${Math.round(volume * 100)}%`} onChange={(e) => onChange({ enabled, volume: Number(e.target.value) / 100 })} className="w-20 accent-[var(--primary)]" />
      </label>
      <IconTooltip label="Coba suara timer" className="hidden sm:inline-flex">
        <button type="button" onClick={() => onPreview()} aria-label="Coba suara timer" className={iconBtn}><Play className="h-3.5 w-3.5" /></button>
      </IconTooltip>
    </div>
  );
}

function TaskPicker({ tasks, value, disabled, onChange }: { tasks: Task[]; value: string | null; disabled: boolean; onChange: (id: string | null, title: string | null) => void }) {
  return (
    <div>
      <label htmlFor="focus-task" className="mb-1 block text-center text-xs font-semibold text-ink">Pilih task (opsional)</label>
      <select id="focus-task" className={selectClass} value={value ?? ""} disabled={disabled}
        onChange={(e) => { const id = e.target.value || null; onChange(id, tasks.find((t) => t.id === id)?.title ?? null); }}>
        <option value="">Fokus tanpa task</option>
        {tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select>
      {tasks.length === 0 ? <p className="mt-1.5 text-center text-xs text-muted-foreground">Belum ada task untuk dipilih. Kamu tetap bisa fokus tanpa task.</p> : null}
    </div>
  );
}

function NumField({ label, value, min, max, disabled, onChange }: { label: string; value: number; min: number; max: number; disabled: boolean; onChange: (v: number) => void }) {
  return (
    <label className="grid gap-1 text-[11px] text-muted-foreground">
      {label}
      <Input type="number" min={min} max={max} value={Number.isFinite(value) ? value : min} disabled={disabled} onChange={(e) => { const v = Number(e.target.value); onChange(Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min); }} className="h-9" />
    </label>
  );
}

const iconBtn = "inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const selectClass = "h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring";

export const DEFAULT_FOCUS_POMODORO = DEFAULT_POMODORO;
