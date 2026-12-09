import { redirect } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/session";
import { hasPublicEnv } from "@/lib/env";
import { AdminPagination } from "@/features/admin/components/AdminPagination";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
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
        <AdminPageHeader title="Pengguna" description="Cari akun berdasarkan nama atau email dan lihat aktivitas masuk terakhir." />

        {/* search + sort (server-side; GET form = no client JS) */}
        <form method="get" className="mt-5 flex min-w-0 flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-4" aria-label="Filter pengguna">
          <label className="min-w-0 flex-[1_0_100%] text-sm font-medium text-ink sm:flex-[1_1_13rem]">Cari
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input name="q" defaultValue={search} placeholder="Nama atau email" className="h-11 w-full min-w-0 rounded-lg border border-border bg-canvas pl-9 pr-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </div>
          </label>
          <label className="min-w-0 flex-1 text-sm font-medium text-ink sm:flex-none">Urutkan
            <select name="sort" defaultValue={sort} className="mt-1 h-11 w-full max-w-full rounded-lg border border-border bg-canvas px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Cari pengguna</button>
          {(search || sort !== "created_desc") ? <Link href="/admin/users" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-ink transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Reset</Link> : null}
        </form>

        {!result.ok ? <div className="mt-4"><SectionError title="Pengguna gagal dimuat" message={result.error} /></div> : (
          <>
            <p className="mt-4 text-xs text-muted-foreground">{result.data.total} pengguna ·</p>
            <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface">
              <table role="table" aria-label="Daftar akun pengguna" className="w-full text-sm max-md:block md:table-fixed">
                <thead role="rowgroup" className="bg-muted/60 text-left text-xs text-muted-foreground max-md:sr-only">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="px-3 py-2.5">Identitas</th>
                    <th role="columnheader" scope="col" className="w-[30%] px-3 py-2.5">Email</th>
                    <th role="columnheader" scope="col" className="w-[12%] px-3 py-2.5">Peran</th>
                    <th role="columnheader" scope="col" className="px-3 py-2.5">Registrasi</th>
                    <th role="columnheader" scope="col" className="px-3 py-2.5">Terakhir masuk</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="max-md:block">
                  {result.data.users.length === 0 ? (
                    <tr role="row" className="max-md:block"><td role="cell" colSpan={5} className="px-3 py-6 max-md:block text-center text-muted-foreground">Tidak ada pengguna yang cocok.</td></tr>
                  ) : result.data.users.map((u) => (
                    <tr role="row" key={u.id} className="border-t border-border transition-colors first:max-md:border-t-0 hover:bg-muted/35 max-md:grid max-md:grid-cols-2 max-md:gap-2 max-md:p-4">
                      <td role="cell" className="font-medium text-ink max-md:col-span-2 md:px-3 md:py-3"><span>{u.display_name || "—"}</span></td>
                      <td role="cell" className="text-muted-foreground max-md:col-span-2 md:px-3 md:py-3">{u.email || "—"}</td>
                      <td role="cell" className="max-md:col-span-2 md:px-3 md:py-3"><span className={cn("inline-flex min-w-0 break-words rounded-md px-2 py-0.5 text-[11px] font-medium", u.role === "admin" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{u.role}</span></td>
                      <td role="cell" className="text-muted-foreground md:px-3 md:py-3"><span aria-hidden="true" className="block text-xs md:hidden">Registrasi</span>{fmt(u.created_at)}</td>
                      <td role="cell" className="text-muted-foreground md:px-3 md:py-3"><span aria-hidden="true" className="block text-xs md:hidden">Terakhir masuk</span>{u.last_sign_in_at ? fmt(u.last_sign_in_at) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination page={result.data.page} pageCount={result.data.pageCount} href={href} />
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
