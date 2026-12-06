import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { PERIOD_LABEL, REVIEW_PERIODS, type ReviewPeriod } from "@/features/review/review-period";
import { IconTooltip } from "@/components/ui/icon-tooltip";

function href(period: ReviewPeriod, offset: number): string {
  const sp = new URLSearchParams();
  sp.set("period", period);
  if (offset !== 0) sp.set("offset", String(offset));
  return `/review?${sp.toString()}`;
}

export function PeriodNav({ period, offset, rangeLabel }: { period: ReviewPeriod; offset: number; rangeLabel: string }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter periode">
        {REVIEW_PERIODS.map((p) => {
          const active = p === period && offset === 0;
          return (
            <Link
              key={p}
              href={href(p, 0)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[44px] items-center rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-[#354839] bg-[#e7ecdf] text-[#243128] dark:border-[#b3c4a1] dark:bg-[#3a4a3c] dark:text-[#eceae0]"
                  : "border-border bg-surface text-muted-foreground hover:text-ink",
              )}
            >
              {PERIOD_LABEL[p]}
            </Link>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" aria-live="polite">{rangeLabel}</p>
        <div className="flex items-center gap-1">
          <IconTooltip label="Periode sebelumnya">
            <Link href={href(period, offset - 1)} aria-label="Periode sebelumnya" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </IconTooltip>
          <IconTooltip label="Periode berikutnya">
            <Link href={href(period, offset + 1)} aria-label="Periode berikutnya" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </IconTooltip>
          {offset !== 0 ? (
            <Link href={href(period, 0)} className="inline-flex min-h-[44px] items-center rounded-md px-2 text-xs font-medium text-[#5e6e4f] hover:underline dark:text-[#93a57e]">Kembali ke periode ini</Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
