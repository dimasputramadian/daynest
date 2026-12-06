import { requireAuth } from "@/lib/auth/session";
import { PhasePlaceholder } from "@/components/layout/placeholders";

export default async function Page() {
  await requireAuth();
  return <PhasePlaceholder eyebrow="Settings" title="Settings" description="Pengaturan profil dan preferensi akan dilengkapi pada fase berikutnya." />;
}
