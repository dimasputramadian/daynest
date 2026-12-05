import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Admin Overview",
};

export default async function AdminPage() {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Overview</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink">Dashboard admin</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#5e665c] dark:text-[#a6b0a3]">
          Halo, {profile.display_name || "Admin"}. Area ini khusus untuk monitoring operasional Daynest. Fitur analytics dan monitoring lengkap akan dikembangkan pada Phase 8.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total pengguna" value="—" note="Tersedia setelah analytics Phase 8." />
          <MetricCard label="Page views" value="—" note="Tersedia setelah analytics Phase 8." />
          <MetricCard label="Feedback" value="—" note="Tersedia setelah feedback Phase 7." />
          <MetricCard label="Error tersanitasi" value="—" note="Tersedia setelah monitoring Phase 8." />
        </div>

        <div className="mt-8 rounded-xl border border-[#d8d3c3] bg-[#fbfaf5] p-6 dark:border-[#3a453b] dark:bg-[#222a23]">
          <h2 className="font-sans text-base font-semibold text-ink">Status Phase 1</h2>
          <ul className="mt-4 space-y-3 text-sm text-[#5e665c] dark:text-[#a6b0a3]">
            <li className="flex gap-3"><span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#3e6b4a]" aria-hidden="true" /><span>Role-based access control aktif (user/admin).</span></li>
            <li className="flex gap-3"><span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#3e6b4a]" aria-hidden="true" /><span>Admin route dilindungi server-side.</span></li>
            <li className="flex gap-3"><span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#8a5a1f]" aria-hidden="true" /><span>Data agregat, traffic, dan feedback management belum diimplementasikan.</span></li>
          </ul>
          <p className="mt-5 text-xs leading-5 text-[#667065] dark:text-[#8c978a]">
            Catatan privasi: dashboard admin tidak menampilkan isi task, jurnal, Brain Dump, atau data fokus pribadi pengguna.
          </p>
        </div>
      </div>
    </AdminShell>
  );
}

function MetricCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl border border-[#d8d3c3] bg-[#fbfaf5] p-5 dark:border-[#3a453b] dark:bg-[#222a23]">
      <p className="text-sm text-[#5e665c] dark:text-[#a6b0a3]">{label}</p>
      <p className="mt-3 font-sans text-3xl font-medium tabular-nums text-ink">{value}</p>
      <p className="mt-3 text-xs leading-5 text-[#667065] dark:text-[#8c978a]">{note}</p>
    </div>
  );
}
