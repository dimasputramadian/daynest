import { cn } from "@/lib/utils";

/**
 * Reusable Daynest mark. Source master: `public/brand/logo.svg`.
 * Purely decorative; callers provide adjacent text or an accessible name.
 */
export function NestMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cn("shrink-0", className)} aria-hidden="true">
      <path d="M14 30c8 8 28 8 36 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M10 38c10 10 34 10 44 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18 22c7 6 21 6 28 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="32" cy="34" r="4.5" fill="#e6d5a9" />
    </svg>
  );
}

/** Logo lockup: nest mark + "daynest" wordmark. Callers add linking. */
export function Brand({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <NestMark className={markClassName ?? "h-7 w-7"} />
      <span className="font-serif tracking-tight">daynest</span>
    </span>
  );
}
