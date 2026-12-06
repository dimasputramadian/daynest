import { z } from "zod";
import { DAILY_PLAN_MAX_ITEMS } from "@/features/planning/types";

export const addDailyPlanTaskSchema = z.object({
  taskId: z.string().uuid(),
});

export const removeDailyPlanTaskSchema = z.object({
  taskId: z.string().uuid(),
});

export const reorderDailyPlanSchema = z.object({
  orderedTaskIds: z
    .array(z.string().uuid())
    .max(DAILY_PLAN_MAX_ITEMS, `Maksimal ${DAILY_PLAN_MAX_ITEMS} task per hari.`)
    .refine((ids) => new Set(ids).size === ids.length, { message: "Tidak boleh ada task duplikat." }),
});

export type AddDailyPlanTaskInput = z.input<typeof addDailyPlanTaskSchema>;
export type ReorderDailyPlanInput = z.input<typeof reorderDailyPlanSchema>;
