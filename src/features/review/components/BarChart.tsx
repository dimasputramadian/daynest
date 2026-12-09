import { cn } from "@/lib/utils";

export interface BarDatum {
  label: string;
  /** short label for x-axis (e.g. "Sen", "1") */
  short?: string;
  value: number;
  /** optional secondary series */
  value2?: number;
  title?: string; // tooltip text
}

/**
 * Lightweight, accessible bar chart. CSS bars (transform/opacity only, no heavy lib),
 * clear title + units, per-bar tooltip (title attr), empty state, and a visually-hidden
 * text table alternative. Not color-only (value labels always rendered).
 */
export function BarChart({
  title,
  unit = "",
  data,
  emptyMessage = "Belum ada data pada periode ini.",
  seriesLabel,
  series2Label,
  className,
  valueLabel = "Nilai",
  scrollable = false,
}: {
  title: string;
  unit?: string;
  data: BarDatum[];
  emptyMessage?: string;
  seriesLabel?: string;
  series2Label?: string;
  className?: string;
  valueLabel?: string;
  scrollable?: boolean;
}) {
  const hasData = data.some((d) => d.value > 0 || (d.value2 ?? 0) > 0);
  const max = Math.max(1, ...data.flatMap((d) => [d.value, d.value2 ?? 0]));

  return (
    <section className={cn("rounded-xl border border-border bg-surface p-4 sm:p-5", className)} aria-label={title}>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {seriesLabel ? <p className="mt-0.5 text-xs text-muted-foreground">{seriesLabel}{unit ? ` (${unit})` : ""}</p> : null}

      {!hasData ? (
        <p className="mt-4 rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">{emptyMessage}</p>
      ) : (
        <div className="mt-4">
          {/* visual bars */}
          <div
            className={scrollable ? "overflow-x-auto rounded-sm pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" : undefined}
            tabIndex={scrollable ? 0 : undefined}
            role={scrollable ? "region" : undefined}
            aria-label={scrollable ? `Area grafik ${title}` : undefined}
          >
            <div className="flex items-end gap-1 sm:gap-1.5" style={scrollable ? { minWidth: data.length * 42 } : undefined} role="img" aria-label={`${title}. ${data.length} titik data. Lihat tabel di bawah.`}>
              {data.map((d, i) => {
                const h = Math.round((d.value / max) * 100);
                const h2 = d.value2 !== undefined ? Math.round((d.value2 / max) * 100) : null;
                return (
                  <div key={`${d.label}-${i}`} className="flex min-w-0 flex-1 flex-col items-center" title={d.title ?? `${d.label}: ${fmt(d.value)}${unit ? ` ${unit}` : ""}`}>
                    <span className="mb-1 text-[10px] tabular-nums text-muted-foreground">{fmt(d.value)}{d.value2 !== undefined ? `/${fmt(d.value2)}` : ""}</span>
                    <div className="flex h-24 w-full items-end justify-center gap-0.5">
                      <div className="w-full max-w-[10px] rounded-t-sm bg-chart-1" style={{ height: `${Math.max(d.value > 0 ? 4 : 0, h)}%` }} aria-hidden="true" />
                      {h2 !== null ? <div className="w-full max-w-[10px] rounded-t-sm bg-chart-2" style={{ height: `${Math.max((d.value2 ?? 0) > 0 ? 4 : 0, h2)}%` }} aria-hidden="true" /> : null}
                    </div>
                    <span className="mt-1 w-full break-words text-center text-[10px] leading-tight text-muted-foreground [overflow-wrap:anywhere]">{d.short ?? d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* text alternative */}
          <div className="sr-only">
            <table className="w-full">
              <caption>{title}{unit ? ` (${unit})` : ""}</caption>
              <thead>
                <tr>
                  <th scope="col">Periode</th>
                  <th scope="col">{seriesLabel ?? valueLabel}</th>
                  {series2Label ? <th scope="col">{series2Label}</th> : null}
                </tr>
              </thead>
              <tbody>
                {data.map((d, i) => (
                  <tr key={`${d.label}-t-${i}`}>
                    <th scope="row">{d.label}</th>
                    <td>{fmt(d.value)}</td>
                    {series2Label ? <td>{fmt(d.value2 ?? 0)}</td> : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {series2Label ? (
            <p className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex min-w-0 items-center gap-1 break-words"><span className="h-2 w-2 shrink-0 rounded-sm bg-chart-1" aria-hidden="true" />{seriesLabel ?? valueLabel}</span>
              <span className="inline-flex min-w-0 items-center gap-1 break-words"><span className="h-2 w-2 shrink-0 rounded-sm bg-chart-2" aria-hidden="true" />{series2Label}</span>
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}
