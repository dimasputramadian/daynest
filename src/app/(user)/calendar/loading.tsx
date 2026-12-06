export default function CalendarLoading() {
  return (
    <div className="mx-auto max-w-6xl" role="status" aria-label="Memuat kalender">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Calendar</p>
      <div className="mt-5 h-14 animate-pulse rounded-xl border border-border bg-surface" />
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="h-[420px] animate-pulse rounded-2xl border border-border bg-surface" />
        <div className="h-[420px] animate-pulse rounded-2xl border border-border bg-surface" />
      </div>
      <p className="sr-only">Memuat kalender…</p>
    </div>
  );
}