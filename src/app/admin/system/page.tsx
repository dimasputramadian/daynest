import { redirect } from "next/navigation";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { createClient } from "@/lib/supabase/server";
import { Stat } from "@/features/admin/components/Stat";
import { getUserTimezone } from "@/features/tasks/data";

export const dynamic = "force-dynamic";

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "0.1.0";

export default async function Page() {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();
  const timezone = await getUserTimezone(user.id);

  // real DB connectivity check via SECURITY DEFINER is_admin(); no secrets/stack traces exposed
  let dbConnected = false;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("is_admin");
    dbConnected = !error && typeof data === "boolean";
  } catch {
    dbConnected = false;
  }
  const checkedAt = new Date();

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <AdminPageHeader title="Status sistem" description="Periksa koneksi database, versi aplikasi, dan komponen Daynest." />

        <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3">
          <Stat featured={dbConnected} label="Database" value={dbConnected ? "Terhubung" : "Tidak dapat diakses"} />
          <Stat label="RLS" value="Aktif" hint="Kebijakan akses per baris" />
          <Stat label="Versi aplikasi" value={APP_VERSION} />
        </div>

        <section className="mt-4 rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-ink">Waktu pemeriksaan</h2>
          <time dateTime={checkedAt.toISOString()} className="mt-1 block text-sm tabular-nums text-muted-foreground">
            {checkedAt.toLocaleString("id-ID", { timeZone: timezone, dateStyle: "medium", timeStyle: "short" })} · {timezone}
          </time>
        </section>

        <section className="mt-3 rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-ink">Komponen</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            <li>Next.js App Router (server components) + Supabase SSR.</li>
            <li>Auth + RBAC `is_admin()` + `requireAdmin()` (server-side).</li>
            <li>Analytics internal (`analytics_events`) + feedback + audit_logs.</li>
          </ul>
        </section>

        <p className="mt-4 text-xs text-muted-foreground">Data uptime dan tingkat error belum tersedia.</p>
      </div>
    </AdminShell>
  );
}
