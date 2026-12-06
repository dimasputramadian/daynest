import { z } from "zod";
import { CUSTOM_MAX_SECONDS, CUSTOM_MIN_SECONDS } from "@/features/focus/types";

export const FOCUS_MODE_VALUES = ["pomodoro", "custom", "stopwatch"] as const;
export const SESSION_TYPE_VALUES = ["focus", "short_break", "long_break"] as const;
export const SESSION_STATUS_VALUES = ["active", "paused", "completed", "stopped", "skipped", "cancelled"] as const;

export const focusModeSchema = z.enum(FOCUS_MODE_VALUES);
export const sessionTypeSchema = z.enum(SESSION_TYPE_VALUES);
export const sessionStatusSchema = z.enum(SESSION_STATUS_VALUES);

const isoDatetime = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal/waktu tidak valid");

export const startFocusSessionSchema = z.object({
  id: z.string().uuid(),
  mode: focusModeSchema,
  session_type: sessionTypeSchema.default("focus"),
  planned_duration_seconds: z.number().int().min(0).max(24 * 3600).nullable().optional(),
  task_id: z.string().uuid().nullable().optional(),
  task_title: z.string().trim().max(500).nullable().optional(),
  started_at: isoDatetime,
});
export type StartFocusSessionInput = z.input<typeof startFocusSessionSchema>;

export const recordFocusSessionSchema = z.object({
  id: z.string().uuid(),
  mode: focusModeSchema,
  session_type: sessionTypeSchema.default("focus"),
  planned_duration_seconds: z.number().int().min(0).max(24 * 3600).nullable().optional(),
  actual_duration_seconds: z.number().int().min(0).max(24 * 3600 * 7),
  started_at: isoDatetime,
  ended_at: isoDatetime,
  status: sessionStatusSchema.exclude(["active", "paused"]), // finished only
  task_id: z.string().uuid().nullable().optional(),
  task_title: z.string().trim().max(500).nullable().optional(),
});
export type RecordFocusSessionInput = z.input<typeof recordFocusSessionSchema>;

export const timerSoundPrefsSchema = z.object({
  enabled: z.boolean(),
  volume: z.number().min(0).max(1),
});

// Custom timer duration validation (1..180 menit).
export const customDurationSchema = z.number().int().min(CUSTOM_MIN_SECONDS).max(CUSTOM_MAX_SECONDS);

export const pomodoroSettingsSchema = z.object({
  focusSeconds: z.number().int().min(CUSTOM_MIN_SECONDS).max(CUSTOM_MAX_SECONDS),
  shortBreakSeconds: z.number().int().min(CUSTOM_MIN_SECONDS).max(CUSTOM_MAX_SECONDS),
  longBreakSeconds: z.number().int().min(CUSTOM_MIN_SECONDS).max(CUSTOM_MAX_SECONDS),
  sessionsBeforeLongBreak: z.number().int().min(1).max(12),
});

export const focusSessionIdSchema = z.object({
  id: z.string().uuid(),
});
