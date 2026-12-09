import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

const linkClassName = "inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-ink transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3";

export function AdminPagination({ page, pageCount, href }: { page: number; pageCount: number; href: (page: number) => string }) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Paginasi" className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-xl border border-border bg-surface p-1">
      <div>
        {page > 1 && (
          <Link rel="prev" href={href(page - 1)} className={linkClassName}>
            <ChevronLeft className="size-4" aria-hidden="true" /> Sebelumnya
          </Link>
        )}
      </div>
      <span className="px-1 text-xs tabular-nums text-muted-foreground" aria-current="page">
        <span className="sr-only">Halaman </span>{page} / {pageCount}
      </span>
      <div className="justify-self-end">
        {page < pageCount && (
          <Link rel="next" href={href(page + 1)} className={linkClassName}>
            Berikutnya <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </nav>
  );
}
