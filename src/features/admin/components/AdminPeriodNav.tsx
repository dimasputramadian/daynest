import Link from "next/link";
import { cn } from "@/lib/utils";
import { ADMIN_PERIODS, ADMIN_PERIOD_LABEL, type AdminPeriod } from "@/features/admin/period";

export function AdminPeriodNav({ basePath, period, extra }: { basePath: string; period: AdminPeriod; extra?: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter periode">
      {ADMIN_PERIODS.map((p) => {
        const active = p === period;
        const sp = new URLSearchParams();
        sp.set("period", p);
        if (extra) sp.set("extra", extra);
        return (
          <Link
            key={p}
            href={`${basePath}?${sp.toString()}`}
            aria-current={active ? "page" : undefined}
            className={cn("inline-flex min-h-[44px] items-center rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", active ? "border-[#354839] bg-[#e7ecdf] text-[#243128] dark:border-[#b3c4a1] dark:bg-[#3a4a3c] dark:text-[#eceae0]" : "border-border bg-surface text-muted-foreground hover:text-ink")}
          >
            {ADMIN_PERIOD_LABEL[p]}
          </Link>
        );
      })}
    </div>
  );
}
