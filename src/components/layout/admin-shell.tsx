"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  Users,
  PieChart,
  MessageSquareText,
  Activity,
  LogOut,
  ArrowLeft,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import { IconTooltip } from "@/components/ui/icon-tooltip";
import { NestMark } from "@/components/brand/nest-mark";
import { InAppNotificationCenter } from "@/features/notifications/InAppNotificationCenter";
import * as DialogPrimitive from "@radix-ui/react-dialog";

const notificationClassName =
  "shrink-0 text-sidebar-foreground hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-sidebar-ring";

const nav = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin/traffic", label: "Lalu lintas", icon: BarChart3 },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/features", label: "Penggunaan fitur", icon: PieChart },
  { href: "/admin/feedback", label: "Feedback", icon: MessageSquareText },
  { href: "/admin/system", label: "Status sistem", icon: Activity },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  children,
  displayName,
  email,
}: {
  children: React.ReactNode;
  displayName: string;
  email: string;
}) {
  const pathname = usePathname();
  const currentSection = nav.find((item) => isActive(pathname, item.href))?.label;
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [lastPathname, setLastPathname] = React.useState(pathname);

  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    if (mobileOpen) setMobileOpen(false);
  }

  React.useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    closeOnDesktop();
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [mobileOpen]);

  return (
    <div className="min-h-dvh w-full max-w-full bg-canvas text-ink [overflow-wrap:anywhere]">
      <a href="#admin-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        Langsung ke konten
      </a>
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-sidebar-border bg-sidebar px-4 py-2 text-sidebar-foreground lg:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <IconTooltip label="Buka menu navigasi">
              <DialogPrimitive.Trigger className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-sidebar-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring" aria-label="Buka menu navigasi">
                <Menu className="h-5 w-5" />
              </DialogPrimitive.Trigger>
            </IconTooltip>
            <div className="min-w-0">
              <p className="text-xs text-sidebar-muted-foreground">Daynest Admin</p>
              <p className="truncate text-sm font-semibold">{currentSection}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <InAppNotificationCenter kind="feedback_new" className={notificationClassName} placement="mobile" />
            <ThemeToggle className="shrink-0 text-sidebar-foreground hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-sidebar-ring" />
          </div>
        </header>

        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="admin-drawer-overlay fixed inset-0 z-40 bg-ink/40 lg:hidden" />
          <DialogPrimitive.Content aria-describedby={undefined} className="admin-drawer fixed inset-y-0 left-0 z-50 flex w-[min(280px,calc(100vw-1rem))] max-w-[calc(100vw-1rem)] flex-col overflow-hidden bg-sidebar p-4 text-sidebar-foreground lg:hidden">
            <DialogPrimitive.Title className="sr-only">Menu admin</DialogPrimitive.Title>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-2 font-serif text-2xl tracking-tight">
                <NestMark className="h-7 w-7 shrink-0" />
                daynest
              </span>
              <IconTooltip label="Tutup menu">
                <DialogPrimitive.Close className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-sidebar-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring" aria-label="Tutup menu">
                  <X className="h-5 w-5" />
                </DialogPrimitive.Close>
              </IconTooltip>
            </div>
            <p className="mt-1 text-xs font-medium text-sidebar-muted-foreground">Ruang admin</p>
            <nav className="mt-8 min-h-0 flex-1 space-y-1 overflow-y-auto" aria-label="Navigasi admin">
              {nav.map((item) => <AdminNavLink key={item.href} item={item} active={isActive(pathname, item.href)} onNavigate={() => setMobileOpen(false)} />)}
            </nav>
            <div className="space-y-1 border-t border-sidebar-border pt-4">
              <Link href="/today" className={utilityLinkClassName} onClick={() => setMobileOpen(false)}>
                <ArrowLeft className="h-4 w-4 shrink-0" /> <span className="min-w-0 break-words">Buka ruang kerja</span>
              </Link>
              <div className="px-3 py-2">
                <p className="break-words text-sm font-medium text-sidebar-foreground">{displayName}</p>
                <p className="break-words text-xs text-sidebar-muted-foreground [overflow-wrap:anywhere]">{email}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-sidebar-muted-foreground">Admin</p>
              </div>
              <form action={signOutAction}>
                <button type="submit" className={utilityButtonClassName}>
                  <LogOut className="h-4 w-4 shrink-0" /> <span className="min-w-0 break-words">Keluar</span>
                </button>
              </form>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="lg:flex">
        <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
          <div className="border-b border-sidebar-border px-5 py-5">
            <Link href="/admin" className="inline-flex items-center gap-2 font-serif text-2xl tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
              <NestMark className="h-7 w-7 shrink-0" />
              daynest
            </Link>
            <p className="mt-2 text-xs font-medium text-sidebar-muted-foreground">Ruang admin</p>
          </div>
          <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigasi admin">
            {nav.map((item) => <AdminNavLink key={item.href} item={item} active={isActive(pathname, item.href)} />)}
          </nav>
          <div className="space-y-1 border-t border-sidebar-border p-3">
            <Link href="/today" className={utilityLinkClassName}>
              <ArrowLeft className="h-4 w-4 shrink-0" /> <span className="min-w-0 break-words">Buka ruang kerja</span>
            </Link>
            <div className="px-3 py-3">
              <p className="break-words text-sm font-medium text-sidebar-foreground">{displayName}</p>
              <p className="break-words text-xs text-sidebar-muted-foreground [overflow-wrap:anywhere]">{email}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-sidebar-muted-foreground">Admin</p>
            </div>
            <form action={signOutAction}>
              <button type="submit" className={utilityButtonClassName}>
                <LogOut className="h-4 w-4 shrink-0" /> <span className="min-w-0 break-words">Keluar</span>
              </button>
            </form>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-border bg-canvas/95 px-6 backdrop-blur-sm lg:flex">
            <p className="min-w-0 text-sm text-muted-foreground">
              Admin <span aria-hidden="true" className="mx-2">/</span> <span className="font-semibold text-ink">{currentSection}</span>
            </p>
            <div className="flex items-center gap-2">
              <InAppNotificationCenter kind="feedback_new" placement="desktop" />
              <ThemeToggle />
            </div>
          </header>
          <main id="admin-content" tabIndex={-1} className="admin-page min-w-0 flex-1 scroll-mt-20 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}

const navLinkBaseClassName =
  "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar";

const utilityLinkClassName =
  "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-muted-foreground transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar";

const utilityButtonClassName = cn(
  utilityLinkClassName,
  "w-full disabled:cursor-not-allowed disabled:bg-transparent disabled:text-sidebar-disabled-foreground disabled:opacity-100 disabled:hover:bg-transparent disabled:hover:text-sidebar-disabled-foreground",
);

function AdminNavLink({
  item,
  active,
  onNavigate,
}: {
  item: { href: string; label: string; icon: React.ComponentType<{ className?: string }> };
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const className = cn(
    navLinkBaseClassName,
    active
      ? "bg-sidebar-active font-semibold text-sidebar-active-foreground"
      : "text-sidebar-muted-foreground hover:bg-sidebar-hover hover:text-sidebar-foreground",
  );

  return (
    <Link href={item.href} onClick={onNavigate} className={className} aria-current={active ? "page" : undefined}>
      <Icon className="size-[18px] shrink-0" />
      <span className="min-w-0 flex-1 break-words">{item.label}</span>
      {active && <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />}
    </Link>
  );
}
