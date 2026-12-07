import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { PageEnter } from "@/components/motion/page-enter";
import { getUserTimezone } from "@/features/tasks/data";
import { adminRange, parseAdminPeriod, ADMIN_PERIOD_LABEL } from "@/features/admin/period";
import { adminOverview, adminFeatureUsage } from "@/features/admin/data";
import { AdminPeriodNav } from "@/features/admin/components/AdminPeriodNav";
import { Stat, SectionError } from "@/features/admin/components/Stat";
import { BarChart, type BarDatum } from "@/features/review/components/BarChart";

export const metadata: Metadata = { title: "Admin Overview" };
export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();
  const sp = await searchParams;
  const period = parseAdminPeriod(Array.isArray(sp.period) ? sp.period[0] : sp.period);

  const tz = await getUserTimezone(user.id);
  const range = adminRange(period, tz);

  const [overview, features] = await Promise.all([adminOverview(range), adminFeatureUsage(range)]);

  // feature usage chart (aggregate)
  const featureData: BarDatum[] = (features.ok ? features.data.by_event : []).slice(0, 11).map((e) => ({ label: e.event_name, short: e.event_name.replace(/_/g, " ").slice(0, 12), value: e.count, title: `${e.event_name}: ${e.count} event, ${e.unique_users} pengguna unik` }));

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto max-w-6xl">
        <PageEnter immediate>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Overview</p>
          <h1 className="mt-1 font-serif text-3xl tracking-tight text-ink sm:text-4xl">Dashboard admin</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Monitoring operasional agregat. <span className="font-medium">Bukan</span> pengawasan data pribadi: tidak ada isi task, jurnal, Brain Dump, atau riwayat fokus individual.
          </p>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">Pahami ritme penggunaan dan hal yang perlu perhatian. Pilih periode, lalu putuskan langkah operasional berikutnya.</p>
        </PageEnter>

        <div className="mt-5"><AdminPeriodNav basePath="/admin" period={period} /></div>
        <p className="mt-2 text-xs text-muted-foreground">Periode: {ADMIN_PERIOD_LABEL[period]} · {range.startLocal} s.d. {range.endLocal} · timezone {tz}</p>

        <p className="mt-4 rounded-lg bg-canvas px-3 py-2 text-[11px] text-muted-foreground">
          <span className="font-medium">Definisi:</span> Page views = event `page_view`. Pengguna aktif = pengguna terdaftar unik dengan event valid pada periode. Guest visits = `page_view` tamu (`user_id` null), dipisah. Event ≠ pengguna unik. Feedback belum ditinjau = status `new` pada periode. <span className="font-medium">Sanitized error</span> tidak diklaim tanpa sumber.
        </p>

        {!overview.ok ? <div className="mt-4"><SectionError title="Overview gagal dimuat" message={overview.error} /></div> : (
          <PageEnter className="mt-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <Stat label="Total pengguna" value={String(overview.data.total_users)} hint="terdaftar" />
              <Stat label="Pengguna baru" value={String(overview.data.new_users)} hint="periode" />
              <Stat label="Pengguna aktif" value={String(overview.data.active_users)} hint="unik, event valid" />
              <Stat label="Total page views" value={String(overview.data.page_views)} hint="event page_view" />
              <Stat label="Guest visits" value={String(overview.data.guest_visits)} hint="tamu, dipisah" />
              <Stat label="Pengunjung terdaftar" value={String(overview.data.registered_visits)} hint="page_view user" />
              <Stat label="Feature events" value={String(overview.data.feature_events)} hint="non page_view" />
              <Stat label="Feedback masuk" value={String(overview.data.feedback_total)} hint="periode" />
              <Stat label="Feedback belum ditinjau" value={String(overview.data.feedback_unreviewed)} hint="status new" />
              <Stat label="Sanitized error" value="—" hint="tidak ada sumber; tidak dikarang" />
            </div>
          </PageEnter>
        )}

        <div className="mt-4">
          {!features.ok ? <SectionError title="Penggunaan fitur gagal dimuat" message={features.error} /> : (
            <BarChart title="Penggunaan fitur" unit="event" data={featureData} seriesLabel="Event" valueLabel="Event" emptyMessage="Belum ada event penggunaan fitur pada periode ini." />
          )}
        </div>

        <p className="mt-4 text-[11px] text-muted-foreground">Privasi: agregat saja; tidak ada data pribadi; tidak ada service-role di browser; RLS + RPC admin-only.</p>
      </div>
    </AdminShell>
  );
}
