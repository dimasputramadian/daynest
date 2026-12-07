import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Owner-only data export (JSON). Uses the user's Supabase session + RLS.
 * Never uses the service-role key, never caches, never exposes another user's rows.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const supabase = await createClient();
    const [
      profile,
      preferences,
      categories,
      tasks,
      subtasks,
      dailyPlans,
      dailyPlanItems,
      focusSessions,
      journalEntries,
      feedback,
    ] = await Promise.all([
      supabase.from("profiles").select("id, display_name, avatar_url, role, created_at, updated_at").eq("id", user.id).maybeSingle(),
      supabase.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("categories").select("*").eq("user_id", user.id),
      supabase.from("tasks").select("*").eq("user_id", user.id),
      supabase.from("subtasks").select("*"),
      supabase.from("daily_plans").select("*").eq("user_id", user.id),
      supabase.from("daily_plan_items").select("*"),
      supabase.from("focus_sessions").select("*").eq("user_id", user.id),
      supabase.from("journal_entries").select("*").eq("user_id", user.id),
      supabase.from("feedback").select("id, user_id, rating, category, message, status, created_at, updated_at").eq("user_id", user.id),
    ]);

    const failed = [profile, preferences, categories, tasks, subtasks, dailyPlans, dailyPlanItems, focusSessions, journalEntries, feedback]
      .find((result) => result.error);

    if (failed?.error) {
      return new NextResponse("Export gagal disiapkan. Coba lagi.", { status: 500 });
    }

    const payload = {
      app: "Daynest",
      exported_at: new Date().toISOString(),
      account: { id: user.id, email: user.email ?? null },
      profile: profile.data ?? null,
      preferences: preferences.data ?? null,
      categories: categories.data ?? [],
      tasks: tasks.data ?? [],
      subtasks: subtasks.data ?? [],
      daily_plans: dailyPlans.data ?? [],
      daily_plan_items: dailyPlanItems.data ?? [],
      focus_sessions: focusSessions.data ?? [],
      journal_entries: journalEntries.data ?? [],
      feedback: feedback.data ?? [],
    };

    const filename = `daynest-export-${new Date().toISOString().slice(0, 10)}.json`;
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="${filename}"`,
        "cache-control": "no-store, max-age=0",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Export gagal disiapkan. Coba lagi.", { status: 500 });
  }
}
