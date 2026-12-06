export default function MatrixLoading() {
  return (
    <div className="mx-auto max-w-6xl" role="status" aria-label="Memuat matrix">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e6e4f] dark:text-[#93a57e]">Eisenhower Matrix</p>
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="min-h-[180px] animate-pulse rounded-2xl border border-border bg-surface p-3">
            <div className="h-4 w-24 rounded bg-muted" />
            <div className="mt-3 h-16 rounded-xl bg-muted" />
            <div className="mt-2 h-16 rounded-xl bg-muted" />
          </div>
        ))}
      </div>
      <p className="sr-only">Memuat task…</p>
    </div>
  );
}