import "server-only";

import { requireAuth } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { APP_VERSION } from "@/lib/app-version";
import { accountDeletionConfigured } from "@/lib/supabase/admin";
import type { ReducedMotionPreference, ThemePreference } from "@/types/database";
import type { ReducedMotionValue, ThemeValue } from "@/features/settings/schema";

export type SettingsPreferences = {
  theme: ThemeValue;
  timezone: string;
  defaultFocusMinutes: number;
  defaultShortBreakMinutes: number;
  defaultLongBreakMinutes: number;
  timerSoundEnabled: boolean;
  timerSoundVolume: number;
  reducedMotion: ReducedMotionValue;
  // Daynest v1.1
  pushDeadlineReminders: boolean;
  pushDailyPlanning: boolean;
  dailyPlanningReminderTime: string;
};

export type SettingsData = {
  displayName: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
  role: "user" | "admin";
  createdAt: string | null;
  preferences: SettingsPreferences;
  appVersion: string;
  deletionConfigured: boolean;
};

const DEFAULT_PREFERENCES: SettingsPreferences = {
  theme: "system",
  timezone: "Asia/Jakarta",
  defaultFocusMinutes: 25,
  defaultShortBreakMinutes: 5,
  defaultLongBreakMinutes: 15,
  timerSoundEnabled: true,
  timerSoundVolume: 0.7,
  reducedMotion: "system",
  pushDeadlineReminders: false,
  pushDailyPlanning: false,
  dailyPlanningReminderTime: "08:00",
};

function toTheme(value: string | null | undefined): ThemeValue {
  return value === "light" || value === "dark" ? value : "system";
}

function toReducedMotion(value: string | null | undefined): ReducedMotionValue {
  return value === "on" || value === "off" ? value : "system";
}

function toMinutes(value: number | null | undefined, fallback: number, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function toVolume(value: number | null | undefined, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

function toReminderTime(value: string | null | undefined, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value.trim());
  return match ? `${match[1]}:${match[2]}` : fallback;
}

function initialFor(name: string, email: string): string {
  const source = name.trim() || email.trim();
  return (source.charAt(0) || "D").toUpperCase();
}

/**
 * Loads only the owner's profile + preferences through the user session (RLS).
 * Missing rows fall back to safe defaults rather than blocking Settings.
 */
export async function loadSettingsData(): Promise<SettingsData> {
  const { user, profile } = await requireAuth();

  let preferences = { ...DEFAULT_PREFERENCES };

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("user_preferences")
      .select(
        "theme, timezone, default_focus_minutes, default_short_break_minutes, default_long_break_minutes, timer_sound_enabled, timer_sound_volume, reduced_motion, push_deadline_reminders, push_daily_planning, daily_planning_reminder_time",
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (data) {
      preferences = {
        theme: toTheme(data.theme as ThemePreference | null),
        timezone: data.timezone || DEFAULT_PREFERENCES.timezone,
        defaultFocusMinutes: toMinutes(data.default_focus_minutes, DEFAULT_PREFERENCES.defaultFocusMinutes, 1, 120),
        defaultShortBreakMinutes: toMinutes(data.default_short_break_minutes, DEFAULT_PREFERENCES.defaultShortBreakMinutes, 1, 60),
        defaultLongBreakMinutes: toMinutes(data.default_long_break_minutes, DEFAULT_PREFERENCES.defaultLongBreakMinutes, 1, 60),
        timerSoundEnabled: data.timer_sound_enabled ?? DEFAULT_PREFERENCES.timerSoundEnabled,
        timerSoundVolume: toVolume(data.timer_sound_volume, DEFAULT_PREFERENCES.timerSoundVolume),
        reducedMotion: toReducedMotion(data.reduced_motion as ReducedMotionPreference | null),
        pushDeadlineReminders: data.push_deadline_reminders ?? DEFAULT_PREFERENCES.pushDeadlineReminders,
        pushDailyPlanning: data.push_daily_planning ?? DEFAULT_PREFERENCES.pushDailyPlanning,
        dailyPlanningReminderTime: toReminderTime(
          data.daily_planning_reminder_time as string | null,
          DEFAULT_PREFERENCES.dailyPlanningReminderTime,
        ),
      };
    }
  } catch {
    // Preferences are non-critical; defaults keep the page usable.
  }

  return {
    displayName: profile.display_name ?? "",
    email: user.email ?? "",
    initials: initialFor(profile.display_name ?? "", user.email ?? ""),
    avatarUrl: profile.avatar_url ?? null,
    role: profile.role,
    createdAt: profile.created_at ?? null,
    preferences,
    appVersion: APP_VERSION,
    deletionConfigured: accountDeletionConfigured(),
  };
}

export { DEFAULT_PREFERENCES };
