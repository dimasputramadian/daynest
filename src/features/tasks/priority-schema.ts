import { z } from "zod";
import { PRIORITY_LEVELS } from "@/features/tasks/priority";

export const taskPrioritySchema = z.enum(PRIORITY_LEVELS);

/** null = Unprioritized (remove priority). "" also accepted and normalized to null. */
export const setTaskPrioritySchema = z.object({
  id: z.string().uuid(),
  priority: z
    .union([taskPrioritySchema, z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
});

export type SetTaskPriorityInput = z.input<typeof setTaskPrioritySchema>;
