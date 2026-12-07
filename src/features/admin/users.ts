import "server-only";

import { createClient } from "@/lib/supabase/server";

export type AdminUserSort = "created_desc" | "created_asc" | "email_asc" | "email_desc" | "last_sign_in";

export interface AdminUserRow {
  id: string;
  display_name: string | null;
  email: string | null;
  role: "user" | "admin";
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
}

export interface AdminUsersResult {
  users: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

const SORTS: readonly AdminUserSort[] = ["created_desc", "created_asc", "email_asc", "email_desc", "last_sign_in"];

/** Admin-only minimum identity. NO private task/journal/focus/preference data; no password. Server-side search/pagination/sort. */
export async function adminListUsers(opts: { search?: string; page?: number; pageSize?: number; sort?: string }): Promise<{ ok: true; data: AdminUsersResult } | { ok: false; error: string }> {
  try {
    const supabase = await createClient();
    const page = Math.max(1, Math.trunc(opts.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Math.trunc(opts.pageSize ?? 20)));
    const sort = SORTS.includes(opts.sort as AdminUserSort) ? (opts.sort as AdminUserSort) : "created_desc";

    const { data, error } = await supabase.rpc("admin_list_users", {
      p_search: opts.search?.trim() ? opts.search.trim() : null,
      p_limit: pageSize,
      p_offset: (page - 1) * pageSize,
      p_sort: sort,
    });
    if (error) return { ok: false, error: error.message };

    const rows = (data ?? []) as Array<AdminUserRow & { total_count: number }>;
    const total = rows.length > 0 ? Number(rows[0].total_count ?? 0) : 0;
    const users = rows.map((u) => ({
      id: u.id,
      display_name: u.display_name,
      email: u.email,
      role: u.role === "admin" ? "admin" : "user",
      created_at: u.created_at,
      last_sign_in_at: u.last_sign_in_at,
      email_confirmed_at: u.email_confirmed_at,
    }) as AdminUserRow);
    return { ok: true, data: { users, total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal memuat pengguna." };
  }
}
