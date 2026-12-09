import { redirect } from "next/navigation";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { getUserTimezone } from "@/features/tasks/data";
import { adminRange, parseAdminPeriod } from "@/features/admin/period";
import { adminTraffic } from "@/features/admin/data";
import { AdminPeriodNav } from "@/features/admin/components/AdminPeriodNav";
import { Stat, SectionError } from "@/features/admin/components/Stat";
import { BarChart, type BarDatum } from "@/features/review/components/BarChart";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();
  const sp = await searchParams;
  const period = parseAdminPeriod(Array.isArray(sp.period) ? sp.period[0] : sp.period);
  const tz = await getUserTimezone(user.id);
  const range = adminRange(period, tz);

  const traffic = await adminTraffic(range);

  const dayData: BarDatum[] = (traffic.ok ? traffic.data.per_day : []).map((d) => ({ label: d.day, short: d.day.slice(5), value: d.page_views, value2: d.active_users, title: `${d.day}: ${d.page_views} kunjungan, ${d.active_users} pengguna aktif, ${d.guest_visits} tamu` }));
  const routeData: BarDatum[] = (traffic.ok ? traffic.data.top_routes : []).map((r) => ({ label: r.route, short: r.route, value: r.count, title: `${r.route}: ${r.count}` }));

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <AdminPageHeader title="Lalu lintas" description="Bandingkan kunjungan per hari dan lihat halaman yang paling sering dibuka." />
        <AdminPeriodNav basePath="/admin/traffic" period={period} range={range} />

        {!traffic.ok ? <div className="mt-4"><SectionError title="Traffic gagal dimuat" message={traffic.error} /></div> : (
          <>
            <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3">
              <Stat small label="Total page views" value={String(traffic.data.total_page_views)} />
              <Stat small label="Pengguna aktif" value={String(traffic.data.active_users)} hint="unik terdaftar" />
              <Stat small label="Guest visits" value={String(traffic.data.guest_visits)} />
              <Stat small label="Pengunjung terdaftar" value={String(traffic.data.registered_visits)} />
            </div>
            <div className="mt-4"><BarChart scrollable title="Kunjungan per hari" unit="kunjungan" data={dayData} seriesLabel="Page views" series2Label="Pengguna aktif" valueLabel="Kunjungan" emptyMessage="Belum ada traffic pada periode ini." /></div>
            <div className="mt-3"><BarChart scrollable title="Halaman paling sering dikunjungi" unit="kunjungan" data={routeData} seriesLabel="Kunjungan" valueLabel="Kunjungan" emptyMessage="Belum ada data halaman." /></div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
