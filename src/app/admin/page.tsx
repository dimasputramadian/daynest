import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, MessageSquareText } from "lucide-react";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { getUserTimezone } from "@/features/tasks/data";
import { adminRange, parseAdminPeriod } from "@/features/admin/period";
import { adminOverview, adminFeatureUsage } from "@/features/admin/data";
import { AdminPeriodNav } from "@/features/admin/components/AdminPeriodNav";
import { Stat, SectionError } from "@/features/admin/components/Stat";
import { BarChart, type BarDatum } from "@/features/review/components/BarChart";

export const metadata: Metadata = { title: "Ringkasan admin" };
export const dynamic = "force-dynamic";

const count = new Intl.NumberFormat("id-ID");

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();
  const sp = await searchParams;
  const period = parseAdminPeriod(Array.isArray(sp.period) ? sp.period[0] : sp.period);

  const tz = await getUserTimezone(user.id);
  const range = adminRange(period, tz);

  const [overview, features] = await Promise.all([adminOverview(range), adminFeatureUsage(range)]);

  // feature usage chart (aggregate)
  const featureData: BarDatum[] = (features.ok ? features.data.by_event : []).slice(0, 11).map((e) => ({ label: e.event_name, short: e.event_name.replace(/_/g, " "), value: e.count, title: `${e.event_name}: ${e.count} event, ${e.unique_users} pengguna unik` }));

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <AdminPageHeader title="Ringkasan admin" description="Pantau kunjungan, aktivitas pengguna, dan feedback Daynest." />

        <AdminPeriodNav basePath="/admin" period={period} range={range} />

        <section className="mt-6" aria-labelledby="admin-key-metrics">
          <h2 id="admin-key-metrics" className="mb-3 font-serif text-xl text-ink">Metrik utama</h2>
          {!overview.ok ? <SectionError title="Ringkasan gagal dimuat" message={overview.error} /> : (
            <>
              <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
                <Stat featured label="Total akun" value={count.format(overview.data.total_users)} hint="Sejak Daynest berjalan" />
                <Stat featured label="Pengguna aktif" value={count.format(overview.data.active_users)} hint="Akun unik yang beraktivitas" />
                <Stat featured label="Tampilan halaman" value={count.format(overview.data.page_views)} hint="Tamu dan pengguna terdaftar" />
                <Stat featured label="Feedback baru" value={count.format(overview.data.feedback_unreviewed)} hint="Belum ditinjau pada periode ini" />
              </div>
              <dl className="mt-3 grid grid-cols-2 rounded-xl border border-border bg-surface px-4 sm:grid-cols-3">
                {([
                  ["Akun baru", overview.data.new_users],
                  ["Kunjungan tamu", overview.data.guest_visits],
                  ["Kunjungan pengguna terdaftar", overview.data.registered_visits],
                  ["Aktivitas fitur", overview.data.feature_events],
                  ["Feedback masuk", overview.data.feedback_total],
                ] as const).map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1 border-t border-border px-2 py-3 first:border-t-0 [&:nth-child(2)]:border-t-0 sm:[&:nth-child(3)]:border-t-0">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-sm font-semibold tabular-nums text-ink">{count.format(value)}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </section>

        <Link href="/admin/feedback?status=new" className="mt-4 flex min-h-12 items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <MessageSquareText className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="flex-1">Tinjau feedback baru</span>
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>

        <div className="mt-5">
          {!features.ok ? <SectionError title="Penggunaan fitur gagal dimuat" message={features.error} /> : (
            <BarChart scrollable title="Penggunaan fitur" unit="event" data={featureData} seriesLabel="Event" valueLabel="Event" emptyMessage="Belum ada event penggunaan fitur pada periode ini." />
          )}
        </div>

      </div>
    </AdminShell>
  );
}
