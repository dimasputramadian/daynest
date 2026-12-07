"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Leaf,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import { IconTooltip } from "@/components/ui/icon-tooltip";
import { MotionPreferences, useEffectiveReducedMotion } from "@/components/layout/motion-preferences";
import { PageEnter } from "@/components/motion/page-enter";
import { cn } from "@/lib/utils";
import {
  AVAILABLE_TECHNIQUES,
  DEFAULT_DURATION_MINUTES,
  DEFAULT_TECHNIQUE_ID,
  DURATIONS_MINUTES,
  PHASE_HINT,
  PHASE_LABEL,
  TECHNIQUES,
  formatSeconds,
  resolveAvailableTechnique,
  type BreathingTechniqueId,
  type DurationMinutes,
} from "@/features/breathing/breathing-engine";
import { useBreathingSession } from "@/features/breathing/use-breathing-session";
import { BreathingOrb } from "@/features/breathing/components/BreathingOrb";
import { trackEvent } from "@/features/analytics/track";
import { FeatureIntro } from "@/components/layout/feature-intro";
import type { ReducedMotionPreference } from "@/types/database";

const SAFETY_COPY =
  "Berhenti jika merasa pusing, sesak, atau tidak nyaman. Jangan lakukan latihan ini saat mengemudi atau melakukan aktivitas yang membutuhkan perhatian penuh. Daynest bukan pengganti bantuan profesional.";

const COMPLETION_MESSAGE = "Terima kasih sudah meluangkan waktu.";

const iconBtn =
  "inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const actionBtn =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

const chipBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function BreathingExercise({ reducedMotion = "system" }: { reducedMotion?: ReducedMotionPreference } = {}) {
  return (
    <MotionPreferences preference={reducedMotion}>
      <BreathingExerciseInner />
    </MotionPreferences>
  );
}

function BreathingExerciseInner() {
  // `MotionPreferences` already combines app preference (system/on/off) with
  // system `prefers-reduced-motion`. Do not OR raw system reduce on top, which
  // would prevent explicit app "off" (`.motion-full`) from restoring motion.
  const reduce = useEffectiveReducedMotion();

  const [techniqueId, setTechniqueId] = useState<BreathingTechniqueId>(DEFAULT_TECHNIQUE_ID);
  const [durationMinutes, setDurationMinutes] = useState<DurationMinutes>(DEFAULT_DURATION_MINUTES);
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const session = useBreathingSession(reduce);
  const { status, view } = session;

  const technique = resolveAvailableTechnique(techniqueId);
  const active = status === "running" || status === "paused";
  const running = status === "running";
  const paused = status === "paused";
  const completed = status === "completed";

  // ---- fullscreen (Fullscreen API + fixed fallback) ----
  const toggleFullscreen = useCallback(async () => {
    const el = rootRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen?.();
        setFullscreen(true);
      } else {
        await document.exitFullscreen?.();
        setFullscreen(false);
      }
    } catch {
      // Fullscreen unavailable (e.g. iOS); fixed-position fallback still applies.
      setFullscreen((v) => !v);
    }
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
      const typing =
        target !== null &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);

      if (e.key === "Escape") {
        if (document.fullscreenElement) {
          void document.exitFullscreen?.();
        } else if (fullscreen) {
          setFullscreen(false);
        }
        return;
      }

      if (typing || target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement) return;

      // Space toggles start/pause/resume only when not on a control.
      if (e.code === "Space" && (e.target === document.body || target === null)) {
        e.preventDefault();
        if (running) session.pause();
        else if (paused) session.resume();
        else if (!completed) { trackEvent("breathing_started", { route: "/breathe", feature: "breathe", metadata: { mode: technique.id } }); session.start(technique, durationMinutes); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [completed, durationMinutes, fullscreen, paused, running, session, technique]);

  // ---- page title ----
  useEffect(() => {
    const prev = document.title;
    document.title = completed ? "Selesai · Breathe" : running || paused ? `${PHASE_LABEL[view.phase ?? "inhale"]} · Breathe` : "Breathe";
    return () => {
      document.title = prev;
    };
  }, [completed, paused, running, view.phase]);

  const phaseLabel = view.phase ? PHASE_LABEL[view.phase] : completed ? "Selesai" : "Siap";
  const phaseHint = view.phase ? PHASE_HINT[view.phase] : "Pilih teknik dan durasi, lalu mulai.";
  const phaseRemaining = view.phase ? view.phaseRemainingSeconds : 0;

  return (
    <div
      ref={rootRef}
      className={cn(
        "breathe-shell relative flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-hidden text-ink",
        fullscreen && "fixed inset-0 z-[90] h-dvh max-h-dvh bg-canvas",
      )}
      style={fullscreen ? { paddingBottom: "env(safe-area-inset-bottom)", paddingTop: "env(safe-area-inset-top)" } : undefined}
    >
      {/* top bar */}
      <header className="z-10 flex shrink-0 items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <IconTooltip label="Keluar dari Breathe">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-muted-foreground hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md px-1"
            aria-label="Keluar dari Breathe"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Keluar</span>
          </Link>
        </IconTooltip>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Breathe</span>
        <IconTooltip label={fullscreen ? "Keluar layar penuh" : "Masuk layar penuh"}>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={fullscreen ? "Keluar layar penuh" : "Masuk layar penuh"}
            aria-pressed={fullscreen}
            className={iconBtn}
          >
            {fullscreen ? <Minimize className="h-4 w-4" aria-hidden="true" /> : <Maximize className="h-4 w-4" aria-hidden="true" />}
          </button>
        </IconTooltip>
      </header>

      {/* announcements: phase + completion only, never per-second */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {session.announce}
      </p>

      <PageEnter immediate className="flex min-h-0 flex-1 flex-col">
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-3 px-4 pb-4 pt-2 sm:px-6">
          {!completed ? (
            <FeatureIntro className="mx-auto max-w-md text-center">
              Ruang tenang untuk menarik napas. Latihan singkat membantu meredamkan, tanpa harus memaksa diri; kamu bisa berhenti kapan saja.
            </FeatureIntro>
          ) : null}
          {completed ? (
            <CompletionView
              onRepeat={() => session.restart(technique, durationMinutes)}
              onFinish={session.reset}
            />
          ) : (
            <>
              {/* hero text (not inside the scaled orb) */}
              <div className="text-center">
                <p className="font-serif text-2xl tracking-tight text-ink sm:text-3xl">{phaseLabel}</p>
                <p className="mt-1 text-sm text-muted-foreground">{phaseHint}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {techniqueId === "box" ? (
                    <>Tahan napas bersifat opsional. Tahan sebentar jika nyaman.</>
                  ) : (
                    <>Tidak ada hold. Ikuti ritme yang nyaman; tidak wajib memaksa diri.</>
                  )}
                </p>
              </div>

              {/* orb */}
              <BreathingOrb orbRef={session.orbRef} reduceMotion={reduce} />

              {/* countdowns */}
              <div className="flex items-center justify-center gap-6 text-center" aria-label="Hitung mundur">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Fase</p>
                  <p className="tabular-nums text-xl font-medium text-ink" role="timer" aria-label={`Sisa fase ${phaseRemaining} detik`}>
                    {view.phase ? `${phaseRemaining}s` : "—"}
                  </p>
                </div>
                <span className="h-8 w-px bg-border" aria-hidden="true" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Sisa sesi</p>
                  <p
                    className="tabular-nums text-xl font-medium text-ink"
                    role="timer"
                    aria-label={`Sisa sesi ${formatSeconds(view.sessionRemainingSeconds)}`}
                  >
                    {formatSeconds(view.sessionRemainingSeconds)}
                  </p>
                </div>
              </div>

              {/* session progress */}
              <div
                className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label="Progres sesi"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(view.progress * 100)}
              >
                <div className="h-full rounded-full bg-[#354839] dark:bg-[#b3c4a1]" style={{ width: `${Math.round(view.progress * 100)}%` }} />
              </div>

              {/* selectors (locked while active) */}
              <div className="w-full max-w-xl space-y-3">
                <fieldset disabled={active} className="space-y-2">
                  <legend className="sr-only">Pilih teknik pernapasan</legend>
                  <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Teknik pernapasan">
                    {TECHNIQUES.map((t) => {
                      const selected = t.id === technique.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={active || !t.available}
                          title={t.available ? t.description : t.description}
                          onClick={() => t.available && setTechniqueId(t.id)}
                          className={cn(
                            chipBtn,
                            selected
                              ? "border-[#354839] bg-[#e7ecdf] text-[#243128] dark:border-[#b3c4a1] dark:bg-[#3a4a3c] dark:text-[#eceae0]"
                              : "border-border bg-surface text-muted-foreground hover:text-ink",
                            !t.available && "cursor-not-allowed opacity-60",
                          )}
                        >
                          {t.label}
                          {!t.available ? <span className="ml-1 text-[10px] font-normal text-muted-foreground">(segera)</span> : null}
                        </button>
                      );
                    })}
                  </div>
                  {/* expose available techniques count for AT; Box disabled pending safety review */}
                  <p className="sr-only">
                    {AVAILABLE_TECHNIQUES.length} teknik tersedia. Pernapasan Kotak nonaktif sampai peninjauan keamanan.
                  </p>
                  <p className="text-center text-xs text-muted-foreground">{technique.description}</p>
                </fieldset>

                <fieldset disabled={active} className="space-y-2">
                  <legend className="sr-only">Pilih durasi sesi</legend>
                  <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Durasi sesi">
                    {DURATIONS_MINUTES.map((m) => {
                      const selected = m === durationMinutes;
                      return (
                        <button
                          key={m}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={active}
                          onClick={() => setDurationMinutes(m)}
                          className={cn(
                            chipBtn,
                            selected
                              ? "border-[#354839] bg-[#e7ecdf] text-[#243128] dark:border-[#b3c4a1] dark:bg-[#3a4a3c] dark:text-[#eceae0]"
                              : "border-border bg-surface text-muted-foreground hover:text-ink",
                          )}
                        >
                          {m} menit
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* controls */}
              <div
                className="flex flex-wrap items-center justify-center gap-2"
                role="group"
                aria-label="Kontrol latihan"
              >
                <button
                  type="button"
                  onClick={() => { trackEvent("breathing_started", { route: "/breathe", feature: "breathe", metadata: { mode: technique.id } }); session.start(technique, durationMinutes); }}
                  disabled={active}
                  className={cn(actionBtn, "bg-primary text-primary-foreground hover:bg-primary/90")}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Mulai
                </button>
                <button
                  type="button"
                  onClick={session.pause}
                  disabled={!running}
                  className={cn(actionBtn, "border border-border bg-surface text-ink hover:bg-muted")}
                >
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  Jeda
                </button>
                <button
                  type="button"
                  onClick={session.resume}
                  disabled={!paused}
                  className={cn(actionBtn, "border border-border bg-surface text-ink hover:bg-muted")}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Lanjutkan
                </button>
                <button
                  type="button"
                  onClick={session.reset}
                  className={cn(actionBtn, "border border-border bg-surface text-ink hover:bg-muted")}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Ulangi
                </button>
                <button
                  type="button"
                  onClick={session.stop}
                  disabled={!active}
                  className={cn(actionBtn, "border border-border bg-surface text-ink hover:bg-muted")}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Selesai
                </button>
              </div>

              {/* nature ambience: volume + mute (never blocks session) */}
              <div
                className="flex w-full max-w-xs items-center justify-center gap-3 rounded-lg border border-border bg-surface px-3 py-2"
                role="group"
                aria-label="Suara alam"
              >
                <button
                  type="button"
                  onClick={() => session.setAudioMuted(!session.audioMuted)}
                  aria-pressed={session.audioMuted}
                  aria-label={session.audioMuted ? "Aktifkan suara alam" : "Matikan suara alam"}
                  className={iconBtn}
                >
                  {session.audioMuted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
                </button>
                <label htmlFor="breathing-ambience-volume" className="sr-only">
                  Volume suara alam
                </label>
                <input
                  id="breathing-ambience-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(session.audioVolume * 100)}
                  onChange={(event) => session.setAudioVolume(Number(event.target.value) / 100)}
                  className="h-11 w-full cursor-pointer accent-[var(--primary)]"
                  aria-label="Volume suara alam"
                  aria-valuetext={`${Math.round(session.audioVolume * 100)} persen`}
                />
                <span className="w-9 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">
                  {Math.round(session.audioVolume * 100)}%
                </span>
              </div>
            </>
          )}
        </main>
      </PageEnter>

      {/* safety note */}
      <footer className="z-10 shrink-0 px-4 pb-3 pt-2 sm:px-6">
        <p className="mx-auto flex max-w-2xl items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{SAFETY_COPY}</span>
        </p>
      </footer>
    </div>
  );
}

function CompletionView({ onRepeat, onFinish }: { onRepeat: () => void; onFinish: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-6 text-center" role="status" aria-live="polite">
      <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#e7ecdf] text-[#354839] dark:bg-[#3a4a3c] dark:text-[#b3c4a1]">
        <Leaf className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-3 font-serif text-2xl tracking-tight text-ink">Selesai</h2>
      <p className="mt-1 text-sm text-muted-foreground">{COMPLETION_MESSAGE}</p>
      <p className="mt-1 text-xs text-muted-foreground">Tidak apa-apa berhenti kapan saja. Tidak ada penalti.</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onRepeat}
          className={cn(actionBtn, "bg-primary text-primary-foreground hover:bg-primary/90")}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Ulangi
        </button>
        <button
          type="button"
          onClick={onFinish}
          className={cn(actionBtn, "border border-border bg-surface text-ink hover:bg-muted")}
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Selesai
        </button>
      </div>
    </div>
  );
}
