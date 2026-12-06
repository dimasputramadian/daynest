import { tasksViewMetadata, TasksViewPage } from "@/features/tasks/view-page";

export const metadata = tasksViewMetadata("all");

export default async function Page() {
  return <TasksViewPage view="all" />;
}
