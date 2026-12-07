export function Stat({ label, value, hint, small }: { label: string; value: string; hint?: string; small?: boolean }) {
  return (
    <div className={`rounded-xl border border-border bg-surface ${small ? "p-3" : "p-4"}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className={`mt-1 font-serif tabular-nums text-ink ${small ? "text-lg" : "text-2xl"}`}>{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SectionError({ title, message }: { title: string; message?: string }) {
  return (
    <div className="rounded-xl border border-[#A8433A]/30 bg-[#FBEAE7] p-4 text-[#A8433A] dark:border-[#E5A096]/30 dark:bg-[#3A2624] dark:text-[#E5A096]" role="alert">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs opacity-90">Gagal dimuat — ini <span className="font-medium">bukan</span> data kosong. {message ?? ""}</p>
      <a href="" className="mt-2 inline-flex min-h-[40px] items-center rounded-lg border border-current px-3 py-2 text-xs font-medium underline-offset-2 hover:underline">Coba lagi</a>
    </div>
  );
}
