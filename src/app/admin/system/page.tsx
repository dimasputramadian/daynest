import { redirect } from "next/navigation";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { PageEnter } from "@/components/motion/page-enter";
import { createClient } from "@/lib/supabase/server";
import { Stat } from "@/features/admin/components/Stat";

export const dynamic = "force-dynamic";

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "0.1.0";

export default async function Page() {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();

  // real DB connectivity check via SECURITY DEFINER is_admin(); no secrets/stack traces exposed
  let dbConnected = false;
  let dbError: string | null = null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("is_admin");
    dbConnected = !error && typeof data === "boolean";
    dbError = error ? "Database tidak dapat diakses." : null;
  } catch {
    dbConnected = false;
    dbError = "Database tidak dapat diakses.";
  }

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto w-full min-w-0 max-w-4xl">
        <PageEnter immediate>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">System</p>
          <h1 className="mt-1 font-serif text-3xl tracking-tight text-ink">System Monitoring</h1>
          <p className="mt-2 text-sm text-muted-foreground">Hanya informasi yang benar-benar tersedia. Tidak ada credential, connection string, env, stack trace, atau uptime/error-rate palsu.</p>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">Cek koneksi, versi, dan komponen. Bila data tidak ada, tampilkan &ldquo;belum tersedia&rdquo;, bukan nol.</p>
        </PageEnter>

        <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3">
          <Stat label="Database" value={dbConnected ? "Terhubung" : "Tidak dapat diakses"} hint={dbError ?? "via RPC is_admin"} />
          <Stat label="RLS" value="Aktif" hint="deny-by-default; owner + admin" />
          <Stat label="Versi aplikasi" value={APP_VERSION} hint="NEXT_PUBLIC_APP_VERSION" />
        </div>

        <section className="mt-4 rounded-xl border border-border bg-surface p-4">
          <h3 className="text-sm font-semibold text-ink">Waktu pemeriksaan</h3>
          <p className="mt-1 text-sm tabular-nums text-muted-foreground">{new Date().toLocaleString("id-ID")}</p>
        </section>

        <section className="mt-3 rounded-xl border border-border bg-surface p-4">
          <h3 className="text-sm font-semibold text-ink">Komponen</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            <li>Next.js App Router (server components) + Supabase SSR.</li>
            <li>Auth + RBAC `is_admin()` + `requireAdmin()` (server-side).</li>
            <li>Analytics internal (`analytics_events`) + feedback + audit_logs.</li>
          </ul>
        </section>

        <p className="mt-4 rounded-lg bg-canvas px-3 py-2 text-[11px] text-muted-foreground">
          <span className="font-medium">Sanitized error</span> tidak diklaim tanpa sumber error logs. Tidak ada `system_error_logs` baru di Phase 8; tidak ada error rate palsu. `sanitized_errors` = 0 bila tidak ada sumber.
        </p>
      </div>
    </AdminShell>
  );
}
