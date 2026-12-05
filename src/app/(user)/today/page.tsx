import type { Metadata } from "next";
import { UserShell } from "@/components/layout/user-shell";
import { requireAuth } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Today",
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function formatLongDate() {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export default async function TodayPage() {
  const { profile, user } = await requireAuth();

  const name = profile.display_name?.trim() || user.email?.split("@")[0] || "di sana";

  return (
    <UserShell displayName={profile.display_name || "Pengguna"} email={user.email ?? ""} isAdmin={profile.role === "admin"}>
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Today</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink sm:text-5xl">{getGreeting()}, {name}.</h1>
        <p className="mt-3 text-base text-muted-foreground">{formatLongDate()}</p>

        <div className="mt-10 rounded-[20px] border border-border bg-surface px-6 py-8 sm:px-8">
          <p className="font-serif text-2xl tracking-tight text-ink">Belum ada rencana hari ini.</p>
          <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">
            Daynest sedang disiapkan langkah demi langkah. Fitur Task Management akan hadir di Phase 2, supaya kamu bisa mulai menulis dan menyelesaikan hal-hal penting dengan tenang.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <span className="inline-flex items-center rounded-full border border-[#c7d4bc] bg-[#e7ecdf] px-3 py-1 text-xs font-medium text-[#4f6b4f] dark:border-[#455a46] dark:bg-[#2a362b] dark:text-[#b4c9a5]">
              Phase 1: fondasi siap
            </span>
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              Phase 2: task management berikutnya
            </span>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <PlaceholderCard title="Top Three" description="Tempat memilih tiga hal paling penting. Akan aktif saat task tersedia." />
          <PlaceholderCard title="Focus" description="Timer fokus akan tersedia di Phase 4. Untuk sekarang, ruang ini sengaja disiapkan lebih dulu." />
        </div>
      </div>
    </UserShell>
  );
}

function PlaceholderCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface/70 p-5">
      <h2 className="font-sans text-sm font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}
