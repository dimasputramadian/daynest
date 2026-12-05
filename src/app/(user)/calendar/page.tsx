import { requireAuth } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/user-shell";
import { PhasePlaceholder } from "@/components/layout/placeholders";

export default async function Page() {
  const { profile, user } = await requireAuth();
  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <PhasePlaceholder eyebrow="Calendar" title="Calendar" description="Kalender tugas direncanakan setelah fondasi task management stabil." />
    </UserShell>
  );
}
