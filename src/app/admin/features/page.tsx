import { redirect } from "next/navigation";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { getUserTimezone } from "@/features/tasks/data";
import { adminRange, parseAdminPeriod } from "@/features/admin/period";
import { adminFeatureUsage } from "@/features/admin/data";
import { AdminPeriodNav } from "@/features/admin/components/AdminPeriodNav";
import { SectionError } from "@/features/admin/components/Stat";
import { BarChart, type BarDatum } from "@/features/review/components/BarChart";

export const dynamic = "force-dynamic";

// PRD feature categories -> whitelisted events (no private data; aggregate only)
const FEATURE_MAP: { label: string; events: string[] }[] = [
  { label: "Task Management", events: ["task_created", "task_completed", "feature_opened"] },
  { label: "Priority Matrix", events: ["feature_opened"] },
  { label: "Daily Planning & Calendar", events: ["feature_opened"] },
  { label: "Focus Timer", events: ["focus_session_started", "focus_session_completed"] },
  { label: "Journaling", events: ["journal_feature_opened", "feature_opened"] },
  { label: "Breathing Exercise", events: ["breathing_started", "feature_opened"] },
  { label: "Productivity Review", events: ["feature_opened"] },
  { label: "Feedback", events: ["feedback_submitted"] },
];

const EVENT_LABEL: Record<string, string> = {
  feature_opened: "feature_opened", task_created: "task_created", task_completed: "task_completed",
  focus_session_started: "focus_session_started", focus_session_completed: "focus_session_completed",
  journal_feature_opened: "journal_feature_opened", breathing_started: "breathing_started",
  feedback_submitted: "feedback_submitted", signup_completed: "signup_completed", pwa_install_completed: "pwa_install_completed",
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();
  const sp = await searchParams;
  const period = parseAdminPeriod(Array.isArray(sp.period) ? sp.period[0] : sp.period);
  const tz = await getUserTimezone(user.id);
  const range = adminRange(period, tz);

  const usage = await adminFeatureUsage(range);
  const byEvent = usage.ok ? usage.data.by_event : [];
  const byFeature = usage.ok ? usage.data.by_feature : [];

  const eventChart: BarDatum[] = byEvent.map((e) => ({ label: EVENT_LABEL[e.event_name] ?? e.event_name, short: (EVENT_LABEL[e.event_name] ?? e.event_name).replace(/_/g, " "), value: e.count, value2: e.unique_users, title: `${e.event_name}: ${e.count} event, ${e.unique_users} pengguna unik` }));
  const featureChart: BarDatum[] = byFeature.map((f) => ({ label: f.feature, short: f.feature, value: f.count }));

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <AdminPageHeader title="Penggunaan fitur" description="Lihat jumlah aktivitas dan pengguna unik per fitur pada periode yang dipilih." />
        <AdminPeriodNav basePath="/admin/features" period={period} range={range} />

        {!usage.ok ? <div className="mt-4"><SectionError title="Penggunaan fitur gagal dimuat" message={usage.error} /></div> : (
          <>
            <div className="mt-4"><BarChart scrollable title="Event per kategori" unit="event" data={eventChart} seriesLabel="Event" series2Label="Pengguna unik" valueLabel="Event" emptyMessage="Belum ada event pada periode ini." /></div>
            {featureChart.length ? <div className="mt-3"><BarChart scrollable title="Per kategori fitur" unit="event" data={featureChart} seriesLabel="Event" valueLabel="Event" /></div> : null}
          </>
        )}

        <section className="mt-4 rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-ink">Cakupan fitur Daynest</h2>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-2">
            {FEATURE_MAP.map((f) => <li key={f.label} className="min-w-0 break-words rounded-lg bg-canvas px-3 py-2 text-sm text-ink">{f.label}</li>)}
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
