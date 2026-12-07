import { z } from "zod";

export const THEME_VALUES = ["system", "light", "dark"] as const;
export const REDUCED_MOTION_VALUES = ["system", "on", "off"] as const;

/** `HH:mm`, 24-hour local wall-clock reminder time. */
export const REMINDER_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export type ThemeValue = (typeof THEME_VALUES)[number];
export type ReducedMotionValue = (typeof REDUCED_MOTION_VALUES)[number];

/** IANA timezone check that never throws. Falls back to false on bad input. */
export function isValidTimeZone(value: string): boolean {
  if (!value || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const displayNameUpdateSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(60, "Nama maksimal 60 karakter."),
});

export const preferencesSchema = z.object({
  theme: z.enum(THEME_VALUES),
  timezone: z
    .string()
    .trim()
    .min(1, "Zona waktu wajib dipilih.")
    .max(64, "Zona waktu tidak valid.")
    .refine(isValidTimeZone, "Zona waktu tidak dikenali."),
  defaultFocusMinutes: z.coerce
    .number()
    .int("Durasi fokus harus bilangan bulat.")
    .min(1, "Durasi fokus minimal 1 menit.")
    .max(120, "Durasi fokus maksimal 120 menit."),
  defaultShortBreakMinutes: z.coerce
    .number()
    .int("Durasi short break harus bilangan bulat.")
    .min(1, "Short break minimal 1 menit.")
    .max(60, "Short break maksimal 60 menit."),
  defaultLongBreakMinutes: z.coerce
    .number()
    .int("Durasi long break harus bilangan bulat.")
    .min(1, "Long break minimal 1 menit.")
    .max(60, "Long break maksimal 60 menit."),
  timerSoundEnabled: z.boolean(),
  timerSoundVolume: z.coerce
    .number()
    .min(0, "Volume minimal 0.")
    .max(1, "Volume maksimal 100%."),
  reducedMotion: z.enum(REDUCED_MOTION_VALUES),
  // ---- Daynest v1.1 push notifications ----
  pushDeadlineReminders: z.boolean().default(false),
  pushDailyPlanning: z.boolean().default(false),
  dailyPlanningReminderTime: z
    .string()
    .trim()
    .regex(REMINDER_TIME_RE, "Jam pengingat tidak valid.")
    .default("08:00"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi.").max(72),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter.")
      .max(72, "Password baru maksimal 72 karakter.")
      .regex(/[A-Za-z]/, "Password baru harus mengandung huruf.")
      .regex(/[0-9]/, "Password baru harus mengandung angka."),
    confirmPassword: z.string().min(1, "Konfirmasi password baru wajib diisi."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi password tidak sama.",
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    message: "Password baru harus berbeda dari password saat ini.",
  });

export const deleteAccountSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi.").max(72),
  confirmation: z.literal("HAPUS", { message: "Ketik HAPUS untuk konfirmasi." }),
});

export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

export type DisplayNameUpdate = z.infer<typeof displayNameUpdateSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
