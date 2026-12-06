import { requireAuth } from "@/lib/auth/session";
import { PhasePlaceholder } from "@/components/layout/placeholders";

export default async function Page() {
  await requireAuth();
  return <PhasePlaceholder eyebrow="Feedback" title="Feedback" description="Form feedback pengguna akan dikembangkan di Phase 7." />;
}
