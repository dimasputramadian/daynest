import { cn } from "@/lib/utils";

export function Stat({ label, value, hint, small, featured }: { label: string; value: string; hint?: string; small?: boolean; featured?: boolean }) {
  return (
    <div className={cn("min-w-0 rounded-2xl border border-border bg-surface", small ? "p-4" : "p-4 sm:p-5", featured && "border-primary/25 bg-secondary/70")}>
      <p className="text-sm font-medium leading-snug text-ink">{label}</p>
      <p className={cn("mt-3 font-serif leading-tight tabular-nums text-ink [overflow-wrap:anywhere]", small ? "text-2xl" : "text-3xl")}>{value}</p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SectionError({ title, message }: { title: string; message?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-danger/30 bg-surface p-4 text-ink" role="alert">
      <p className="break-words text-sm font-medium text-danger">{title}</p>
      {message && <p className="mt-1 break-words text-sm text-muted-foreground">{message}</p>}
      <a href="" className="mt-2 inline-flex min-h-[44px] items-center rounded-lg border border-danger/40 px-3 py-2 text-xs font-medium text-danger underline-offset-2 hover:bg-muted hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Coba lagi</a>
    </div>
  );
}
