import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { PhasePlaceholder } from "@/components/layout/placeholders";

export default async function Page() {
  const { profile, user } = await requireAuth();
  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <PhasePlaceholder eyebrow="Tasks" title="Tasks" description="Manajemen tugas, kategori, dan prioritas akan dikembangkan di Phase 2 dan Phase 3." />
    </UserShell>
  );
}
