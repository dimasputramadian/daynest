export function Stat({ label, value, hint, small }: { label: string; value: string; hint?: string; small?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border border-border bg-surface ${small ? "p-3" : "p-4"}`}>
      <p className="break-words text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className={`mt-1 break-words font-serif tabular-nums text-ink [overflow-wrap:anywhere] ${small ? "text-lg" : "text-2xl"}`}>{value}</p>
      {hint ? <p className="mt-1 break-words text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SectionError({ title, message }: { title: string; message?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-danger/30 bg-surface p-4 text-ink" role="alert">
      <p className="break-words text-sm font-medium text-danger">{title}</p>
      <p className="mt-1 break-words text-xs text-muted-foreground">Gagal dimuat — ini <span className="font-medium">bukan</span> data kosong. {message ?? ""}</p>
      <a href="" className="mt-2 inline-flex min-h-[44px] items-center rounded-lg border border-danger/40 px-3 py-2 text-xs font-medium text-danger underline-offset-2 hover:bg-muted hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Coba lagi</a>
    </div>
  );
}
