import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { toCsv } from "@/lib/csv-export";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ExportType = "tasks" | "focus" | "journal";

const TYPE_COLUMNS: Record<ExportType, string[]> = {
  tasks: [
    "id",
    "title",
    "description",
    "status",
    "priority",
    "planned_date",
    "due_date",
    "due_time",
    "estimated_duration_minutes",
    "completed_at",
    "created_at",
    "updated_at",
  ],
  focus: [
    "id",
    "task_title",
    "mode",
    "session_type",
    "planned_duration_seconds",
    "actual_duration_seconds",
    "started_at",
    "ended_at",
    "status",
  ],
  journal: ["id", "entry_date", "entry_type", "title", "content", "created_at", "updated_at"],
};

function isExportType(value: string | null): value is ExportType {
  return value === "tasks" || value === "focus" || value === "journal";
}

/** Route handler below uses `toCsv` from `@/lib/csv-export`. */

/**
 * Owner-only CSV export. Uses the user's session + RLS and an explicit user_id
 * filter; never the service-role key. No-store, no private data in shared caches.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const type = new URL(request.url).searchParams.get("type");
  if (!isExportType(type)) {
    return new NextResponse("Tipe ekspor tidak dikenal.", { status: 400 });
  }

  try {
    const supabase = await createClient();
    let rows: Record<string, unknown>[] = [];

    if (type === "tasks") {
      const { data, error } = await supabase
        .from("tasks")
        .select(
          "id, title, description, status, priority, planned_date, due_date, due_time, estimated_duration_minutes, completed_at, created_at, updated_at",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      rows = (data ?? []) as unknown as Record<string, unknown>[];
    } else if (type === "focus") {
      const { data, error } = await supabase
        .from("focus_sessions")
        .select(
          "id, task_title, mode, session_type, planned_duration_seconds, actual_duration_seconds, started_at, ended_at, status",
        )
        .eq("user_id", user.id)
        .order("started_at", { ascending: false });
      if (error) throw error;
      rows = (data ?? []) as unknown as Record<string, unknown>[];
    } else {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("id, entry_date, entry_type, title, content, created_at, updated_at")
        .eq("user_id", user.id)
        .order("entry_date", { ascending: false });
      if (error) throw error;
      rows = (data ?? []) as unknown as Record<string, unknown>[];
    }

    const csv = toCsv(rows, TYPE_COLUMNS[type]);
    const filename = `daynest-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${filename}"`,
        "cache-control": "no-store, max-age=0",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Ekspor gagal disiapkan. Coba lagi.", { status: 500 });
  }
}
