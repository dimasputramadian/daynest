/**
 * Lightweight route-level loading skeleton.
 * Rendered on the server as the Suspense fallback for a segment, so navigation
 * paints an immediate placeholder while the next page's data streams in.
 * Uses CSS-only animation (no client JS) and respects reduced motion.
 */
export function PageLoading({ label = "Memuat halaman" }: { label?: string }) {
  return (
    <div className="mx-auto max-w-4xl animate-pulse motion-reduce:animate-none" aria-busy="true" aria-live="polite">
      <div className="h-3 w-16 rounded bg-muted" />
      <div className="mt-4 h-10 w-64 max-w-full rounded-lg bg-muted" />
      <div className="mt-3 h-4 w-72 max-w-full rounded bg-muted/60" />
      <div className="mt-8 grid gap-4">
        <div className="h-32 rounded-xl border border-border bg-surface" />
        <div className="h-24 rounded-xl border border-border bg-surface" />
        <div className="h-24 rounded-xl border border-border bg-surface" />
      </div>
      <p className="sr-only">{label}…</p>
    </div>
  );
}
