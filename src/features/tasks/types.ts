import type { CategoryColor, TaskPriority, TaskStatus } from "@/types/database";

export type Subtask = {
  id: string;
  task_id: string;
  title: string;
  is_completed: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  user_id: string;
  name: string;
  color: CategoryColor;
  icon: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskCategoryRef = {
  id: string;
  name: string;
  color: CategoryColor;
  icon: string | null;
} | null;

/** Serializable task shape passed from Server Components to Client Components. */
export type Task = {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority | null;
  planned_date: string | null;
  due_date: string | null;
  due_time: string | null;
  estimated_duration_minutes: number | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  category: TaskCategoryRef;
  subtasks: Subtask[];
};

export type TaskView = "all" | "inbox" | "upcoming" | "completed";

export type SubtaskProgress = { done: number; total: number; ratio: number };

export type TaskActionResult =
  | { status: "success"; message: string; id?: string }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[]> };
