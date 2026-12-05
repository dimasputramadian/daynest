import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { PhasePlaceholder } from "@/components/layout/placeholders";

export default async function Page() {
  const { profile, user } = await requireAuth();
  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <PhasePlaceholder eyebrow="Weekly Review" title="Weekly Review" description="Ringkasan mingguan akan dikembangkan di Phase 7." />
    </UserShell>
  );
}
