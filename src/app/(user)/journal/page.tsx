import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { PhasePlaceholder } from "@/components/layout/placeholders";

export default async function Page() {
  const { profile, user } = await requireAuth();
  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <PhasePlaceholder eyebrow="Journal" title="Journal" description="Jurnal pribadi, Brain Dump, dan refleksi akan dikembangkan di Phase 5." />
    </UserShell>
  );
}
