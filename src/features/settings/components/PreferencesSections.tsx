"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Monitor, Moon, Play, Sun, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { updatePreferences } from "@/features/settings/actions";
import type { SettingsPreferences } from "@/features/settings/data";
import { PushPermissionControls } from "@/features/notifications/PushPermissionControls";
import { SettingsField, SettingsResult, SettingsSection, inlineError, useSettingsAction } from "@/features/settings/components/SettingsShared";
import { TimerAudio } from "@/lib/audio/timer-sounds";
import { TIMER_SOUND_FILES, soundAvailable } from "@/lib/audio/timer-sounds";
import {
  NotificationSound,
  readNotificationSoundEnabled,
  writeNotificationSoundEnabled,
} from "@/lib/audio/notification-sound";
import { THEME_VALUES, REDUCED_MOTION_VALUES, type ReducedMotionValue, type ThemeValue } from "@/features/settings/schema";

const TIMEZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Singapore",
  "Asia/Kuala_Lumpur",
  "Asia/Bangkok",
  "Asia/Manila",
  "Asia/Hong_Kong",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Amsterdam",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Australia/Perth",
  "Australia/Sydney",
  "Pacific/Auckland",
  "UTC",
] as const;

const THEME_COPY: Record<ThemeValue, { label: string; description: string; icon: typeof Sun }> = {
  system: { label: "Ikut sistem", description: "Mengikuti pengaturan perangkatmu.", icon: Monitor },
  light: { label: "Terang", description: "Nuansa kertas hangat dan hijau alam.", icon: Sun },
  dark: { label: "Gelap", description: "Latar lebih redup untuk malam.", icon: Moon },
};

const MOTION_COPY: Record<ReducedMotionValue, { label: string; description: string }> = {
  system: { label: "Ikut sistem", description: "Mengikuti preferensi gerak perangkat." },
  on: { label: "Kurangi gerak", description: "Transisi dibuat hampir instan." },
  off: { label: "Gerak penuh", description: "Animasi tetap aktif meski perangkat meminta redup." },
};

type SectionKey = "appearance" | "productivity" | "notifications";

const subscribeHydration = () => () => {};

export function PreferencesSections({ initial }: { initial: SettingsPreferences }) {
  const router = useRouter();
  const { theme: activeTheme, setTheme } = useTheme();
  const hydrated = React.useSyncExternalStore(subscribeHydration, () => true, () => false);
  const [prefs, setPrefs] = React.useState<SettingsPreferences>(initial);
  const [savedFrom, setSavedFrom] = React.useState<SectionKey | null>(null);
  const { pending, result, run } = useSettingsAction();
  const audioRef = React.useRef<TimerAudio | null>(null);
  const notificationSoundRef = React.useRef<NotificationSound | null>(null);
  const [soundReady, setSoundReady] = React.useState<boolean | null>(null);
  const [previewing, setPreviewing] = React.useState(false);
  const [notificationSoundEnabled, setNotificationSoundEnabled] = React.useState(true);
  const [previewingNotification, setPreviewingNotification] = React.useState(false);

  // next-themes reads local storage during its first browser render. Keep
  // the server's radio selection through hydration, then show the device theme.
  const selectedTheme: ThemeValue =
    hydrated && (activeTheme === "light" || activeTheme === "dark" || activeTheme === "system")
      ? activeTheme
      : prefs.theme;

  React.useEffect(() => {
    // next-themes applies an existing local choice before paint. Only when no
    // local choice exists do we adopt the saved account preference. Calling the
    // external theme setter does not set React component state directly.
    try {
      const stored = window.localStorage.getItem("theme");
      if (stored !== "light" && stored !== "dark" && stored !== "system" && initial.theme !== "system") {
        setTheme(initial.theme);
      }
    } catch {
      // localStorage unavailable; keep currently applied/system preference.
    }
  }, [initial.theme, setTheme]);

  React.useEffect(() => {
    let cancelled = false;
    void soundAvailable(TIMER_SOUND_FILES.timerComplete).then((ok) => {
      if (!cancelled) setSoundReady(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Device-local preference; read after mount so server and client markup match.
  React.useEffect(() => {
    queueMicrotask(() => setNotificationSoundEnabled(readNotificationSoundEnabled()));
  }, []);

  React.useEffect(() => {
    audioRef.current = new TimerAudio();
    return () => {
      audioRef.current?.cleanup();
      audioRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    return () => {
      notificationSoundRef.current?.cleanup();
      notificationSoundRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    audioRef.current?.setPrefs({ enabled: prefs.timerSoundEnabled, volume: prefs.timerSoundVolume });
  }, [prefs.timerSoundEnabled, prefs.timerSoundVolume]);

  const update = <K extends keyof SettingsPreferences>(key: K, value: SettingsPreferences[K]) => {
    setPrefs((current) => ({ ...current, [key]: value }));
  };

  const save = (from: SectionKey) => {
    setSavedFrom(from);
    // The in-app notification sound preference is device-local (no migration).
    if (from === "notifications") writeNotificationSoundEnabled(notificationSoundEnabled);
    run(() => updatePreferences({ ...prefs, theme: selectedTheme }), {
      onSuccess: (next) => {
        toast.success(next.message);
        router.refresh();
      },
    });
  };

  const preview = async () => {
    if (previewing) return;
    setPreviewing(true);
    try {
      const played = await audioRef.current?.preview("timerComplete", prefs.timerSoundVolume);
      if (!played) toast.info("Aset suara belum tersedia.");
      else toast.success("Pratinjau suara diputar.");
    } finally {
      setPreviewing(false);
    }
  };

  const toggleNotificationSound = (enabled: boolean) => {
    setNotificationSoundEnabled(enabled);
    writeNotificationSoundEnabled(enabled);
    toast.success(enabled ? "Suara notifikasi diaktifkan." : "Suara notifikasi dimatikan.");
  };

  const previewNotificationSound = async () => {
    if (previewingNotification) return;
    setPreviewingNotification(true);
    try {
      const sound = (notificationSoundRef.current ??= new NotificationSound());
      if (await sound.preview()) {
        toast.success("Pratinjau suara notifikasi diputar.");
      } else {
        // A failed media element may keep its error until it is replaced.
        sound.cleanup();
        toast.error("Suara notifikasi belum bisa diputar. Coba lagi.");
      }
    } finally {
      setPreviewingNotification(false);
    }
  };

  const timezoneOptions = React.useMemo(() => {
    const zones: string[] = [...TIMEZONES];
    if (prefs.timezone && !zones.includes(prefs.timezone)) zones.unshift(prefs.timezone);
    return zones;
  }, [prefs.timezone]);

  return (
    <>
      <SettingsSection
        id="tampilan"
        title="Tampilan"
        description="Pilih suasana yang paling nyaman. Tema diterapkan langsung di perangkat ini."
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save("appearance");
          }}
          className="space-y-5"
          noValidate
        >
          <fieldset>
            <legend className="text-sm font-medium text-ink">Tema</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {THEME_VALUES.map((value) => {
                const copy = THEME_COPY[value];
                const Icon = copy.icon;
                const selected = selectedTheme === value;
                return (
                  <label
                    key={value}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors",
                      selected ? "border-primary bg-secondary/60" : "border-border bg-surface hover:bg-muted",
                    )}
                  >
                    <input
                      type="radio"
                      name="theme"
                      value={value}
                      checked={selected}
                      onChange={() => {
                        update("theme", value);
                        setTheme(value);
                      }}
                      className="mt-1 h-4 w-4 accent-[var(--primary)]"
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
                        <Icon className="h-4 w-4" aria-hidden="true" /> {copy.label}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{copy.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-ink">Gerak dan animasi</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {REDUCED_MOTION_VALUES.map((value) => {
                const copy = MOTION_COPY[value];
                const selected = prefs.reducedMotion === value;
                return (
                  <label
                    key={value}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors",
                      selected ? "border-primary bg-secondary/60" : "border-border bg-surface hover:bg-muted",
                    )}
                  >
                    <input
                      type="radio"
                      name="reducedMotion"
                      value={value}
                      checked={selected}
                      onChange={() => update("reducedMotion", value)}
                      className="mt-1 h-4 w-4 accent-[var(--primary)]"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink">{copy.label}</span>
                      <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{copy.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {savedFrom === "appearance" ? <SettingsResult result={result} /> : null}
          <Button type="submit" disabled={pending}>
            {pending && savedFrom === "appearance" ? "Menyimpan..." : "Simpan tampilan"}
          </Button>
        </form>
      </SettingsSection>

      <SettingsSection
        id="produktivitas"
        title="Produktivitas"
        description="Atur waktu dan suara timer. Nilai ini dipakai saat kamu memulai sesi baru; sesi yang sedang berjalan tidak berubah."
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save("productivity");
          }}
          className="space-y-5"
          noValidate
        >
          <SettingsField
            label="Zona waktu"
            htmlFor="timezone"
            hint="Menentukan batas hari untuk Today, kalender, dan review."
            error={inlineError(result, "timezone")}
          >
            <select
              id="timezone"
              name="timezone"
              value={prefs.timezone}
              onChange={(event) => update("timezone", event.target.value)}
              className="h-11 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {timezoneOptions.map((zone) => (
                <option key={zone} value={zone}>
                  {zone.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </SettingsField>

          <fieldset>
            <legend className="text-sm font-medium text-ink">Durasi default</legend>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">Dipakai untuk sesi Pomodoro dan Custom yang baru.</p>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <DurationField
                id="default-focus"
                label="Fokus (menit)"
                value={prefs.defaultFocusMinutes}
                min={1}
                max={120}
                error={inlineError(result, "defaultFocusMinutes")}
                onChange={(value) => update("defaultFocusMinutes", value)}
              />
              <DurationField
                id="default-short-break"
                label="Short break (menit)"
                value={prefs.defaultShortBreakMinutes}
                min={1}
                max={60}
                error={inlineError(result, "defaultShortBreakMinutes")}
                onChange={(value) => update("defaultShortBreakMinutes", value)}
              />
              <DurationField
                id="default-long-break"
                label="Long break (menit)"
                value={prefs.defaultLongBreakMinutes}
                min={1}
                max={60}
                error={inlineError(result, "defaultLongBreakMinutes")}
                onChange={(value) => update("defaultLongBreakMinutes", value)}
              />
            </div>
          </fieldset>

          <div className="border-t border-border pt-4">
            <label htmlFor="timer-sound-enabled" className="flex items-start justify-between gap-4">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">Suara saat timer selesai</span>
                <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                  Satu bunyi lembut saat fokus atau istirahat selesai. Tidak ada suara berulang.
                </span>
              </span>
              <ToggleSwitch
                id="timer-sound-enabled"
                checked={prefs.timerSoundEnabled}
                onChange={(checked) => update("timerSoundEnabled", checked)}
              />
            </label>

            <div className="mt-4">
              <SettingsField
                label={`Volume ${Math.round(prefs.timerSoundVolume * 100)}%`}
                htmlFor="timer-volume"
                hint="Geser untuk mengatur seberapa jelas bunyi timer."
              >
                <input
                  id="timer-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(prefs.timerSoundVolume * 100)}
                  onChange={(event) => update("timerSoundVolume", Number(event.target.value) / 100)}
                  className="h-11 w-full cursor-pointer accent-[var(--primary)]"
                  aria-valuetext={`${Math.round(prefs.timerSoundVolume * 100)} persen`}
                />
              </SettingsField>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void preview()}
                disabled={soundReady === false || previewing}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {previewing ? "Memutar..." : "Coba suara"}
              </Button>
              {soundReady === false ? (
                <span className="text-xs text-muted-foreground">Aset suara belum tersedia.</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> Pratinjau hanya memutar satu kali.
                </span>
              )}
            </div>
          </div>

          {savedFrom === "productivity" ? <SettingsResult result={result} /> : null}
          <Button type="submit" disabled={pending}>
            {pending && savedFrom === "productivity" ? "Menyimpan..." : "Simpan produktivitas"}
          </Button>
        </form>
      </SettingsSection>

      <SettingsSection
        id="notifikasi"
        title="Notifikasi"
        description="Pengingat deadline task dan daily planning lewat Web Push. Zona waktu mengikuti pengaturan produktivitas."
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save("notifications");
          }}
          className="space-y-5"
          noValidate
        >
          <PushPermissionControls />

          <div className="space-y-4 rounded-xl border border-border bg-surface px-4 py-3">
            <label htmlFor="push-deadline-reminders" className="flex items-start justify-between gap-4">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">Pengingat deadline task</span>
                <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                  Kirim notifikasi 3, 2, dan 1 jam sebelum deadline task yang belum selesai. Task tanpa jam
                  deadline dianggap pukul 23:59. Task selesai tidak diingatkan; setelah deadline lewat,
                  pengingat muncul di Notification Center.
                </span>
              </span>
              <ToggleSwitch
                id="push-deadline-reminders"
                checked={prefs.pushDeadlineReminders}
                onChange={(checked) => update("pushDeadlineReminders", checked)}
              />
            </label>

            <div className="border-t border-border pt-4">
              <label htmlFor="push-daily-planning" className="flex items-start justify-between gap-4">
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">Pengingat daily planning</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                    Pengingat harian untuk menyusun rencana. Jam mengikuti zona waktu {prefs.timezone}.
                  </span>
                </span>
                <ToggleSwitch
                  id="push-daily-planning"
                  checked={prefs.pushDailyPlanning}
                  onChange={(checked) => update("pushDailyPlanning", checked)}
                />
              </label>

              <div className="mt-4">
                <SettingsField
                  label="Jam pengingat daily planning"
                  htmlFor="daily-planning-reminder-time"
                  hint="Jam lokal sesuai zona waktu kamu."
                  error={inlineError(result, "dailyPlanningReminderTime")}
                >
                  <input
                    id="daily-planning-reminder-time"
                    name="dailyPlanningReminderTime"
                    type="time"
                    step={60}
                    value={prefs.dailyPlanningReminderTime}
                    onChange={(event) => update("dailyPlanningReminderTime", event.target.value || "08:00")}
                    className="h-11 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </SettingsField>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-surface px-4 py-3">
            <label htmlFor="in-app-sound-enabled" className="flex items-start justify-between gap-4">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">Suara notifikasi dalam aplikasi</span>
                <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                  Bunyi singkat untuk pengingat deadline yang diterima saat tab Daynest aktif, task yang
                  baru terlambat, dan feedback baru. Suara notifikasi di luar tab mengikuti pengaturan perangkat.
                </span>
              </span>
              <ToggleSwitch
                id="in-app-sound-enabled"
                checked={notificationSoundEnabled}
                onChange={toggleNotificationSound}
              />
            </label>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => void previewNotificationSound()}
                disabled={previewingNotification}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {previewingNotification ? "Memutar..." : "Coba suara notifikasi"}
              </Button>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> Pengaturan suara disimpan di perangkat ini.
              </span>
            </div>
          </div>

          {savedFrom === "notifications" ? <SettingsResult result={result} /> : null}
          <Button type="submit" disabled={pending}>
            {pending && savedFrom === "notifications" ? "Menyimpan..." : "Simpan notifikasi"}
          </Button>
        </form>
      </SettingsSection>
    </>
  );
}

function DurationField({
  id,
  label,
  value,
  min,
  max,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  error?: string;
  onChange: (value: number) => void;
}) {
  return (
    <SettingsField label={label} htmlFor={id} error={error}>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={Number.isFinite(value) ? value : min}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isFinite(next)) return;
          onChange(Math.max(min, Math.min(max, Math.round(next))));
        }}
        aria-invalid={Boolean(error)}
      />
    </SettingsField>
  );
}

function ToggleSwitch({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <span className="relative inline-flex shrink-0 items-center">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "h-6 w-11 rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface",
          checked ? "border-primary bg-primary" : "border-border-strong/50 bg-muted",
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-0.5 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform",
          checked && "translate-x-5",
        )}
      />
    </span>
  );
}
