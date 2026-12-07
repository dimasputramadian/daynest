import { z } from "zod";

export const FEEDBACK_CATEGORIES = [
  "General Feedback",
  "Bug Report",
  "Feature Request",
  "UI/UX Suggestion",
  "Performance Issue",
  "Other",
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_STATUSES = ["new", "reviewed", "in_progress", "resolved"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const FEEDBACK_STATUS_LABEL: Record<FeedbackStatus, string> = {
  new: "Baru",
  reviewed: "Ditinjau",
  in_progress: "Dalam proses",
  resolved: "Selesai",
};

export const MESSAGE_MAX = 4000;
export const ADMIN_NOTE_MAX = 2000;

export const feedbackSubmitSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  category: z.enum(FEEDBACK_CATEGORIES).default("General Feedback"),
  message: z.string().trim().min(1, "Pesan tidak boleh kosong").max(MESSAGE_MAX, `Maksimal ${MESSAGE_MAX} karakter`),
});
export type FeedbackSubmitInput = z.input<typeof feedbackSubmitSchema>;

export const feedbackStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(FEEDBACK_STATUSES),
  admin_note: z.string().trim().max(ADMIN_NOTE_MAX).nullable().optional(),
});

export interface FeedbackRow {
  id: string;
  user_id: string;
  rating: number | null;
  category: string;
  message: string;
  status: string;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}
