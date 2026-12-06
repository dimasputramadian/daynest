import { tasksViewMetadata, TasksViewPage } from "@/features/tasks/view-page";

export const metadata = tasksViewMetadata("upcoming");

export default async function Page() {
  return <TasksViewPage view="upcoming" />;
}
