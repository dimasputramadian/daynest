import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UserShell } from "@/components/layout/user-shell";
import { requireAuth } from "@/lib/auth/session";
import { TaskDetailClient } from "@/features/tasks/components/TaskDetailClient";
import { loadCategories, loadTask } from "@/features/tasks/data";

export const metadata: Metadata = { title: "Task Detail" };

// UUID v4-ish guard to avoid querying non-uuid ids.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { profile, user } = await requireAuth();
  const { id } = await params;

  if (!UUID_RE.test(id)) notFound();

  const [task, categories] = await Promise.all([loadTask(user.id, id), loadCategories(user.id)]);
  if (!task) notFound();

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <TaskDetailClient task={task} categories={categories} />
    </UserShell>
  );
}
