import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  deleteAccountSchema,
  displayNameUpdateSchema,
  isValidTimeZone,
  preferencesSchema,
} from "@/features/settings/schema";
import { escapeCell, toCsv } from "@/lib/csv-export";

describe("Phase 10 settings schemas", () => {
  it("accepts optional display name and trims it", () => {
    expect(displayNameUpdateSchema.parse({ displayName: "  Kamu  " }).displayName).toBe("Kamu");
    expect(displayNameUpdateSchema.parse({ displayName: "" }).displayName).toBe("");
    expect(displayNameUpdateSchema.safeParse({ displayName: "x".repeat(61) }).success).toBe(false);
  });

  it("validates theme enum, IANA timezone, duration bounds, sound + reduced motion", () => {
    const base = {
      theme: "light" as const,
      timezone: "Asia/Jakarta",
      defaultFocusMinutes: 25,
      defaultShortBreakMinutes: 5,
      defaultLongBreakMinutes: 15,
      timerSoundEnabled: true,
      timerSoundVolume: 0.7,
      reducedMotion: "system" as const,
    };
    expect(preferencesSchema.safeParse(base).success).toBe(true);
    expect(preferencesSchema.safeParse({ ...base, theme: "sepia" }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, timezone: "Not/AZone" }).success).toBe(false);
    expect(isValidTimeZone("Asia/Makassar")).toBe(true);
    expect(preferencesSchema.safeParse({ ...base, defaultFocusMinutes: 0 }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, defaultFocusMinutes: 121 }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, defaultShortBreakMinutes: 61 }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, defaultLongBreakMinutes: 61 }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, timerSoundVolume: -0.1 }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, timerSoundVolume: 1.1 }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...base, reducedMotion: "fast" }).success).toBe(false);
  });

  it("preferences schema targets new session defaults only; no active-session duration override field exists", () => {
    expect(preferencesSchema.safeParse({ defaultFocusMinutes: 25 }).success).toBe(false); // required base fields
    expect(Object.keys(preferencesSchema.shape)).toEqual(
      expect.not.arrayContaining(["activeSessionDurationSeconds", "sessionDurationSeconds", "currentSessionDurationSeconds"]),
    );
  });

  it("change password requires current, strong new, matching confirm, different from current", () => {
    const good = { currentPassword: "lama12345", newPassword: "baru1234", confirmPassword: "baru1234" };
    expect(changePasswordSchema.safeParse(good).success).toBe(true);
    expect(changePasswordSchema.safeParse({ ...good, currentPassword: "" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ ...good, newPassword: "short" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ ...good, newPassword: "nodigitshere", confirmPassword: "nodigitshere" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ ...good, confirmPassword: "baru1235" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ ...good, newPassword: "lama12345", confirmPassword: "lama12345" }).success).toBe(false);
  });

  it("account deletion requires current password + exact HAPUS confirmation", () => {
    expect(deleteAccountSchema.safeParse({ currentPassword: "x", confirmation: "HAPUS" }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ currentPassword: "x", confirmation: "hapus" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ currentPassword: "x", confirmation: "HAPUS " }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ currentPassword: "", confirmation: "HAPUS" }).success).toBe(false);
  });
});

describe("Phase 10 CSV export", () => {
  it("quotes, escapes quotes/newlines, preserves unicode, and neutralizes formulas", () => {
    expect(escapeCell('Saya "suka"\nDaynest')).toBe('"Saya ""suka""\nDaynest"');
    expect(escapeCell("=1+1")).toBe(`"'=1+1"`);
    expect(escapeCell("+cmd")).toBe(`"'+cmd"`);
    expect(escapeCell("-1")).toBe(`"'-1"`); // leading '-' protected; numeric -1 not emitted unquoted anyway
    expect(escapeCell("@SUM(1)")).toBe(`"'@SUM(1)"`);
    expect(escapeCell("Rencanakan hari")).toBe('"Rencanakan hari"');
    expect(escapeCell(null)).toBe("");
  });

  it("builds CRLF CSV with header + rows + BOM; no private columns added", () => {
    const csv = toCsv([{ id: "1", title: "A" }], ["id", "title"]);
    expect(csv).toBe("\uFEFF\"id\",\"title\"\r\n\"1\",\"A\"");
  });
});
