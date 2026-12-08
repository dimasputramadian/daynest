"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, CheckCircle2, Circle } from "lucide-react";

import { cn } from "@/lib/utils";
import { IconTooltip } from "@/components/ui/icon-tooltip";
import {
  inAppNotificationFallbackUrl,
  safeInternalPath,
  type InAppNotification,
  type InAppNotificationKind,
} from "@/lib/notifications/in-app";
import { useInAppNotifications } from "@/features/notifications/use-in-app-notifications";

const COPY: Record<InAppNotificationKind, { title: string; tooltip: string; empty: string; emptyDetail: string }> = {
  task_deadline: {
    title: "Notifikasi task",
    tooltip: "Pusat notifikasi task",
    empty: "Tidak ada notifikasi.",
    emptyDetail: "Belum ada task yang melewati deadline.",
  },
  feedback_new: {
    title: "Notifikasi feedback",
    tooltip: "Pusat notifikasi feedback",
    empty: "Tidak ada notifikasi.",
    emptyDetail: "Belum ada feedback baru dari pengguna.",
  },
};

function formatCreatedAt(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

export function InAppNotificationCenter({
  kind,
  className,
  tooltipClassName,
  placement = "always",
}: {
  kind: InAppNotificationKind;
  className?: string;
  tooltipClassName?: string;
  /** Which responsive header this instance sits in; only one instance per viewport checks. `always` = single instance. */
  placement?: "always" | "mobile" | "desktop";
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)"); // Tailwind `lg`
  const active = placement === "always" || placement === (isDesktop ? "desktop" : "mobile");
  const { notifications, unreadCount, loading, error, markRead, markAllRead, checkNow } = useInAppNotifications(
    kind,
    undefined,
    active,
  );
  const copy = COPY[kind];
  const panelTitleId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);

  // Close on Escape.
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Close on click-away (pointer down outside this notification center).
  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Refresh when opening; close + refresh state stay in sync across navigation.
  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) void checkNow();
  };

  const badge = unreadCount > 99 ? "99+" : String(unreadCount);

  const onItemClick = async (notification: InAppNotification) => {
    await markRead(notification.id);
    setOpen(false);
    const href = safeInternalPath(notification.url, inAppNotificationFallbackUrl(kind));
    router.push(href);
  };

  return (
    <div className="relative inline-flex" ref={rootRef}>
      <IconTooltip label={copy.tooltip} className={tooltipClassName}>
        <button
          type="button"
          onClick={toggleOpen}
          className={cn(
            "relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-transparent text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
          aria-label={unreadCount > 0 ? `${copy.tooltip}. ${unreadCount} notifikasi belum dibaca.` : copy.tooltip}
          title={copy.tooltip}
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span
              className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground"
              aria-hidden="true"
            >
              {badge}
            </span>
          ) : null}
        </button>
      </IconTooltip>

      {open ? (
          <div
            role="dialog"
            aria-labelledby={panelTitleId}
            className="absolute right-0 top-11 z-50 w-[min(92vw,360px)] origin-top-right rounded-xl border border-border bg-surface text-ink shadow-lg sm:w-[360px]"
          >
            <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
              <div className="min-w-0">
                <p id={panelTitleId} className="text-sm font-semibold text-ink">
                  {copy.title}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground" aria-live="polite">
                  {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : "Semua notifikasi sudah dibaca"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={unreadCount === 0}
                className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tandai semua sudah dibaca
              </button>
            </div>

            <div className="max-h-[min(70vh,32rem)] overflow-y-auto overscroll-contain">
              {loading && notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">Memuat notifikasi…</p>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <Bell className="mx-auto h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-ink">{copy.empty}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{copy.emptyDetail}</p>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {notifications.map((notification) => {
                    const unread = notification.read_at === null;
                    return (
                      <li key={notification.id}>
                        <button
                          type="button"
                          onClick={() => void onItemClick(notification)}
                          className={cn(
                            "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                            unread ? "bg-primary/5" : "bg-transparent",
                          )}
                        >
                          <span className="mt-1 shrink-0 text-primary" aria-hidden="true">
                            {unread ? <Circle className="h-2.5 w-2.5 fill-current" /> : <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium text-muted-foreground">{notification.title}</span>
                            <span className={cn("mt-0.5 block break-words text-sm leading-snug", unread ? "font-medium text-ink" : "text-muted-foreground")}>
                              {notification.message}
                            </span>
                            <span className="mt-1.5 flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  "rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                                  unread ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                                )}
                              >
                                {unread ? "Belum dibaca" : "Sudah dibaca"}
                              </span>
                              {notification.created_at ? (
                                <time className="text-[11px] text-muted-foreground" dateTime={notification.created_at}>
                                  {formatCreatedAt(notification.created_at)}
                                </time>
                              ) : null}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {error ? <p className="border-t border-border px-4 py-2 text-xs text-danger">Gagal memuat notifikasi. Coba lagi.</p> : null}
          </div>
      ) : null}
    </div>
  );
}
