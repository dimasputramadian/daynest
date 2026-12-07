import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { PageEnter } from "@/components/motion/page-enter";
import { adminListUsers, type AdminUserSort } from "@/features/admin/users";
import { SectionError } from "@/features/admin/components/Stat";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SORTS: { value: AdminUserSort; label: string }[] = [
  { value: "created_desc", label: "Terbaru" },
  { value: "created_asc", label: "Terlama" },
  { value: "email_asc", label: "Email A→Z" },
  { value: "email_desc", label: "Email Z→A" },
  { value: "last_sign_in", label: "Terakhir aktif" },
];

function first(v: string | string[] | undefined): string { return Array.isArray(v) ? v[0] ?? "" : v ?? ""; }

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!hasPublicEnv()) redirect("/login?setup=1");
  const { profile, user } = await requireAdmin();
  const sp = await searchParams;

  const search = first(sp.q);
  const sort = first(sp.sort) || "created_desc";
  const page = Math.max(1, Number(first(sp.page) || "1") || 1);
  const pageSize = 20;

  const result = await adminListUsers({ search, page, pageSize, sort });

  const href = (p: number) => {
    const u = new URLSearchParams();
    if (search) u.set("q", search);
    if (sort !== "created_desc") u.set("sort", sort);
    if (p !== 1) u.set("page", String(p));
    return `/admin/users?${u.toString()}`;
  };

  return (
    <AdminShell displayName={profile.display_name || "Admin"} email={user.email ?? ""}>
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <PageEnter immediate>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">User Statistics</p>
          <h1 className="mt-1 font-serif text-3xl tracking-tight text-ink">Pengguna</h1>
          <p className="mt-2 text-sm text-muted-foreground">Informasi akun minimum. <span className="font-medium">Bukan</span> akses data produktivitas individual atau catatan pribadi. Tidak ada ubah role, hapus, atau suspend.</p>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">Cari, urutkan, dan halaman. Tetap agregat administratif.</p>
        </PageEnter>

        {/* search + sort (server-side; GET form = no client JS) */}
        <form method="get" className="mt-5 flex min-w-0 flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 break-words text-sm font-medium text-ink">Cari
            <div className="mt-1 flex min-w-0 items-center gap-2">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input name="q" defaultValue={search} placeholder="Nama atau email" className="h-11 w-full min-w-0 rounded-lg border border-border bg-canvas px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </div>
          </label>
          <label className="min-w-0 break-words text-sm font-medium text-ink">Urutkan
            <select name="sort" defaultValue={sort} className="mt-1 h-11 w-full max-w-full rounded-lg border border-border bg-canvas px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <button type="submit" className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover">Terapkan</button>
        </form>

        {!result.ok ? <div className="mt-4"><SectionError title="Pengguna gagal dimuat" message={result.error} /></div> : (
          <>
            <p className="mt-4 text-xs text-muted-foreground">{result.data.total} pengguna · halaman {result.data.page}/{result.data.pageCount}</p>
            <div className="mt-3 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[640px] break-words text-sm">
                <thead className="bg-canvas text-left text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2.5">Identitas</th>
                    <th scope="col" className="px-3 py-2.5">Email</th>
                    <th scope="col" className="px-3 py-2.5">Role</th>
                    <th scope="col" className="px-3 py-2.5">Registrasi</th>
                    <th scope="col" className="px-3 py-2.5">Terakhir masuk</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.users.length === 0 ? (
                    <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">Tidak ada pengguna yang cocok.</td></tr>
                  ) : result.data.users.map((u) => (
                    <tr key={u.id} className="border-t border-border">
                      <td className="px-3 py-2.5"><span className="font-medium text-ink">{u.display_name || "—"}</span></td>
                      <td className="px-3 py-2.5 text-muted-foreground">{u.email || "—"}</td>
                      <td className="px-3 py-2.5"><span className={cn("inline-flex min-w-0 break-words rounded-md px-2 py-0.5 text-[11px] font-medium", u.role === "admin" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{u.role}</span></td>
                      <td className="px-3 py-2.5 text-muted-foreground">{fmt(u.created_at)}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{u.last_sign_in_at ? fmt(u.last_sign_in_at) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav className="mt-4 flex items-center justify-between" aria-label="Pagination">
              {result.data.page > 1 ? <Link href={href(result.data.page - 1)} className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"><ChevronLeft className="h-4 w-4" />Sebelumnya</Link> : <span />}
              {result.data.page < result.data.pageCount ? <Link href={href(result.data.page + 1)} className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">Berikutnya<ChevronRight className="h-4 w-4" /></Link> : <span />}
            </nav>
          </>
        )}
      </div>
    </AdminShell>
  );
}

function fmt(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
