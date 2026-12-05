import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { AdminShell } from "@/components/layout/admin-shell";
import { PhasePlaceholder } from "@/components/layout/placeholders";
import { hasPublicEnv } from "@/lib/env";

export default async function Page() {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();
  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <PhasePlaceholder eyebrow="Features" title="Feature Usage" description="Monitoring penggunaan fitur agregat akan dikembangkan di Phase 8." backHref="/admin" backLabel="Kembali ke overview" />
    </AdminShell>
  );
}
