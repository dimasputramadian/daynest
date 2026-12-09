import { describe, it, expect } from "vitest";
import {
  taskFormSchema,
  categoryFormSchema,
  subtaskCreateSchema,
  subtaskReorderSchema,
  taskStatusChangeSchema,
  taskPrioritySchema,
  taskStatusSchema,
} from "@/features/tasks/schema";

const deadline = { due_date: "2026-12-05" };

describe("taskFormSchema", () => {
  it("requires a non-empty title", () => {
    expect(taskFormSchema.safeParse({ ...deadline, title: "" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...deadline, title: "   " }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...deadline, title: "Belanja" }).success).toBe(true);
    expect(taskFormSchema.safeParse({}).success).toBe(false);
  });

  it("trims title", () => {
    const r = taskFormSchema.safeParse({ ...deadline, title: "  Halo  " });
    expect(r.success && r.data.title).toBe("Halo");
  });

  it("applies pending default and nullable optionals", () => {
    const r = taskFormSchema.safeParse({ ...deadline, title: "x" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.status).toBe("pending");
      expect(r.data.priority).toBeNull();
      expect(r.data.planned_date).toBeNull();
      expect(r.data.due_date).toBe(deadline.due_date);
      expect(r.data.due_time).toBeNull();
      expect(r.data.estimated_duration_minutes).toBeNull();
      expect(r.data.category_id).toBeNull();
    }
  });

  it("accepts valid P1-P4 priority and rejects invalid", () => {
    for (const p of ["P1", "P2", "P3", "P4"]) expect(taskPrioritySchema.safeParse(p).success).toBe(true);
    expect(taskPrioritySchema.safeParse("P5").success).toBe(false);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", priority: "P5" }).success).toBe(false);
  });

  it("accepts valid statuses only", () => {
    for (const s of ["pending", "in_progress", "completed"]) expect(taskStatusSchema.safeParse(s).success).toBe(true);
    expect(taskStatusSchema.safeParse("done").success).toBe(false);
  });

  it("validates date-only format YYYY-MM-DD", () => {
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", planned_date: "2026-12-05" }).success).toBe(true);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", planned_date: "05/12/2026" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ title: "x", due_date: "2026-13-99" }).success).toBe(false);
  });

  it("requires a valid calendar deadline with or without a time", () => {
    for (const due_date of [undefined, null, "", "2026-02-30"]) {
      const result = taskFormSchema.safeParse({ title: "x", due_date });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0]?.path).toEqual(["due_date"]);
    }
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", due_time: "09:30" }).success).toBe(true);
  });

  it("validates time format", () => {
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", due_date: "2026-12-05", due_time: "9:30" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", due_date: "2026-12-05", due_time: "09:30" }).success).toBe(true);
  });

  it("requires positive integer estimated duration", () => {
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", estimated_duration_minutes: 0 }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", estimated_duration_minutes: -5 }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", estimated_duration_minutes: 1.5 }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", estimated_duration_minutes: 25 }).success).toBe(true);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", estimated_duration_minutes: "" }).success).toBe(true);
  });

  it("category_id must be uuid or empty", () => {
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", category_id: "nope" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", category_id: "550e8400-e29b-41d4-a716-446655440000" }).success).toBe(true);
    expect(taskFormSchema.safeParse({ ...deadline, title: "x", category_id: "" }).success).toBe(true);
  });
});

describe("categoryFormSchema", () => {
  it("requires name", () => {
    expect(categoryFormSchema.safeParse({ name: "" }).success).toBe(false);
    expect(categoryFormSchema.safeParse({ name: "Kuliah", color: "forest-green" }).success).toBe(true);
  });
  it("restricts color to approved palette", () => {
    expect(categoryFormSchema.safeParse({ name: "x", color: "blue" }).success).toBe(false);
    expect(categoryFormSchema.safeParse({ name: "x", color: "terracotta" }).success).toBe(true);
  });
  it("defaults color", () => {
    const r = categoryFormSchema.safeParse({ name: "x" });
    expect(r.success && r.data.color).toBe("olive-leaf");
  });
});

describe("subtask schemas", () => {
  const taskId = "550e8400-e29b-41d4-a716-446655440000";
  it("requires parent task uuid + title", () => {
    expect(subtaskCreateSchema.safeParse({ task_id: taskId, title: "Langkah" }).success).toBe(true);
    expect(subtaskCreateSchema.safeParse({ task_id: "nope", title: "Langkah" }).success).toBe(false);
    expect(subtaskCreateSchema.safeParse({ task_id: taskId, title: "" }).success).toBe(false);
  });
  it("reorder requires non-empty uuid list", () => {
    expect(subtaskReorderSchema.safeParse({ task_id: taskId, ordered_ids: [] }).success).toBe(false);
    expect(subtaskReorderSchema.safeParse({ task_id: taskId, ordered_ids: [taskId] }).success).toBe(true);
    expect(subtaskReorderSchema.safeParse({ task_id: taskId, ordered_ids: ["x"] }).success).toBe(false);
  });
});

describe("taskStatusChangeSchema", () => {
  it("requires uuid id + valid status", () => {
    expect(taskStatusChangeSchema.safeParse({ id: "550e8400-e29b-41d4-a716-446655440000", status: "completed" }).success).toBe(true);
    expect(taskStatusChangeSchema.safeParse({ id: "x", status: "completed" }).success).toBe(false);
    expect(taskStatusChangeSchema.safeParse({ id: "550e8400-e29b-41d4-a716-446655440000", status: "x" }).success).toBe(false);
  });
});
