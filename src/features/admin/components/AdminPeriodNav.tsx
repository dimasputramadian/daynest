import Link from "next/link";
import { cn } from "@/lib/utils";
import { ADMIN_PERIODS, ADMIN_PERIOD_LABEL, type AdminPeriod } from "@/features/admin/period";
import type { AdminRange } from "@/features/admin/period-types";

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" });

export function AdminPeriodNav({ basePath, period, range }: { basePath: string; period: AdminPeriod; range: AdminRange }) {
  const start = new Date(range.startLocal);
  const end = new Date(range.endLocal);

  return (
    <div className="mt-5 flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-2.5">
      <nav className="flex min-w-0 flex-wrap gap-1 rounded-lg bg-muted/60 p-1" aria-label="Periode laporan">
        {ADMIN_PERIODS.map((p) => (
          <Link
            key={p}
            href={`${basePath}?period=${p}`}
            aria-current={p === period ? "page" : undefined}
            className={cn("inline-flex min-h-11 items-center rounded-md px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3 sm:text-sm", p === period ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-surface hover:text-ink")}
          >
            {ADMIN_PERIOD_LABEL[p]}
          </Link>
        ))}
      </nav>
      <p className="px-1 text-xs tabular-nums text-muted-foreground">
        {dateFormat.formatRange(start, end)} <span className="whitespace-nowrap">· {range.tz}</span>
      </p>
    </div>
  );
}
