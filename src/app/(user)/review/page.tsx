import { requireAuth } from "@/lib/auth/session";
import { PhasePlaceholder } from "@/components/layout/placeholders";

export default async function Page() {
  await requireAuth();
  return <PhasePlaceholder eyebrow="Weekly Review" title="Weekly Review" description="Ringkasan mingguan akan dikembangkan di Phase 7." />;
}
