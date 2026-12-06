import { tasksViewMetadata, TasksViewPage } from "@/features/tasks/view-page";

export const metadata = tasksViewMetadata("inbox");

export default async function Page() {
  return <TasksViewPage view="inbox" />;
}
