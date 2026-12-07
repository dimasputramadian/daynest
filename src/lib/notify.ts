"use client";

import { toast } from "sonner";

/**
 * Consistent Daynest notification patterns on top of Sonner.
 * Warm, short, plain Indonesian. Success only after server confirms. No spam. No raw errors/secrets.
 * Callers decide what's inline vs toast; routine feedback stays inline.
 */
export const notify = {
  /** Success after server confirms. */
  success(message: string, id?: string): void {
    toast.success(message, id ? { id } : undefined);
  },
  /** Something failed; no false success; offer retry separately if relevant. */
  error(message = "Belum berhasil disimpan. Coba lagi.", id?: string): void {
    toast.error(message, id ? { id } : undefined);
  },
  /** Non-fatal notice. */
  warning(message: string, id?: string): void {
    toast.warning(message, id ? { id } : undefined);
  },
  /** Neutral information. */
  info(message: string, id?: string): void {
    toast.info(message, id ? { id } : undefined);
  },
};

export const FEEDBACK_MESSAGES = {
  saved: "Jurnal berhasil disimpan.",
  taskAdded: "Tugas berhasil ditambahkan.",
  settingsSaved: "Pengaturan berhasil diperbarui.",
  profileSaved: "Profil berhasil diperbarui.",
  failed: "Belum berhasil disimpan. Coba lagi.",
  cancelled: "Perubahan dibatalkan.",
  unsaved: "Ada perubahan yang belum tersimpan.",
} as const;
