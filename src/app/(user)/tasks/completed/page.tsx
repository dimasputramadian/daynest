import { tasksViewMetadata, TasksViewPage } from "@/features/tasks/view-page";

export const metadata = tasksViewMetadata("completed");

export default async function Page() {
  return <TasksViewPage view="completed" />;
}
