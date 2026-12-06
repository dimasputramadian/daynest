export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse" aria-busy="true" aria-live="polite">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Tasks</p>
      <div className="mt-3 h-10 w-56 rounded-lg bg-muted" />
      <div className="mt-6 h-12 w-full rounded-xl bg-muted" />
      <div className="mt-4 h-12 w-full rounded-xl bg-muted/60" />
      <div className="mt-4 grid gap-2">
        <div className="h-16 rounded-xl border border-border bg-surface" />
        <div className="h-16 rounded-xl border border-border bg-surface" />
        <div className="h-16 rounded-xl border border-border bg-surface" />
      </div>
      <p className="sr-only">Memuat task…</p>
    </div>
  );
}
