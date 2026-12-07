import { requireAuth } from "@/lib/auth/session";
import { PhasePlaceholder } from "@/components/layout/placeholders";

export default async function Page() {
  await requireAuth();
  return (
    <PhasePlaceholder
      eyebrow="Settings"
      title="Settings"
      description="Sesuaikan profil, preferensi tampilan, waktu, suara, dan kenyamanan. Perubahan yang tersimpan berlaku untuk ruang kerja harianmu."
    />
  );
}
