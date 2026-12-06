"use client";

import * as React from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CheckSquare,
  Clock3,
  NotebookPen,
  Wind,
  BarChart3,
  Settings,
  MessageSquareText,
  LifeBuoy,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import { IconTooltip } from "@/components/ui/icon-tooltip";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; secondary?: boolean; adminOnly?: boolean };

const primary: NavItem[] = [
  { href: "/today", label: "Today", icon: CalendarDays },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/focus", label: "Focus", icon: Clock3 },
  { href: "/journal", label: "Journal", icon: NotebookPen },
  { href: "/breathe", label: "Breathe", icon: Wind },
];

const secondary: NavItem[] = [
  { href: "/calendar", label: "Calendar", icon: CalendarDays, secondary: true },
  { href: "/review", label: "Weekly Review", icon: BarChart3, secondary: true },
  { href: "/settings", label: "Settings", icon: Settings, secondary: true },
  { href: "/feedback", label: "Feedback", icon: MessageSquareText, secondary: true },
  { href: "/support", label: "Support", icon: LifeBuoy, secondary: true },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function UserShell({
  children,
  displayName,
  email,
  isAdmin,
}: {
  children: React.ReactNode;
  displayName: string;
  email: string;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [lastPathname, setLastPathname] = React.useState(pathname);

  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    if (mobileOpen) setMobileOpen(false);
  }

  const navItems = [...primary, ...secondary];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-canvas/95 px-4 backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-3">
          <IconTooltip label="Buka menu navigasi">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
          </IconTooltip>
          <Link href="/today" className="font-serif text-xl tracking-tight text-[#354839] dark:text-[#b3c4a1]">
            daynest
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <UserMenuButton displayName={displayName} email={email} isAdmin={isAdmin} />
        </div>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <button className="absolute inset-0 bg-[#292f29]/40" aria-label="Tutup menu" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex h-dvh max-h-dvh w-[280px] flex-col border-r border-border bg-surface p-4 motion-safe:animate-in motion-safe:slide-in-from-left-2 motion-safe:fade-in duration-200">
            <div className="flex shrink-0 items-center justify-between">
              <span className="font-serif text-2xl tracking-tight text-[#354839] dark:text-[#b3c4a1]">daynest</span>
              <IconTooltip label="Tutup menu">
                <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Tutup menu" onClick={() => setMobileOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </IconTooltip>
            </div>
            <nav className="mt-8 min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar" aria-label="Navigasi utama">
              {navItems.map((item) => (
                <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} collapsed={false} onNavigate={() => setMobileOpen(false)} />
              ))}
              {isAdmin ? <NavLink item={{ href: "/admin", label: "Admin", icon: Shield, secondary: true }} active={pathname.startsWith("/admin")} collapsed={false} onNavigate={() => setMobileOpen(false)} /> : null}
            </nav>
            <div className="shrink-0 border-t border-border pt-4">
              <p className="truncate text-sm font-medium text-ink">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">{email}</p>
              <form action={signOutAction} className="mt-3">
                <button type="submit" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-ink">
                  <LogOut className="h-4 w-4" /> Keluar
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      <div className="lg:flex">
        <aside className={cn("sticky top-0 hidden h-dvh shrink-0 overflow-x-hidden overflow-y-hidden border-r border-border bg-surface lg:flex lg:flex-col", collapsed ? "w-[76px]" : "w-[264px]")}>
          <div className={cn("flex h-16 shrink-0 items-center border-b border-border px-4", collapsed ? "justify-center" : "justify-between")}>
            {!collapsed ? (
              <Link href="/today" className="font-serif text-2xl tracking-tight text-[#354839] dark:text-[#b3c4a1]">daynest</Link>
            ) : (
              <Link href="/today" aria-label="Daynest home" className="text-[#354839] dark:text-[#b3c4a1]">
                <NestIcon className="h-7 w-7" />
              </Link>
            )}
            {!collapsed ? (
              <IconTooltip label="Ciutkan sidebar" side="bottom">
                <button type="button" onClick={() => setCollapsed(true)} aria-label="Ciutkan sidebar" aria-expanded={!collapsed} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </IconTooltip>
            ) : null}
          </div>
          {collapsed ? (
            <div className="flex shrink-0 justify-center py-2">
              <IconTooltip label="Buka sidebar" side="bottom">
                <button type="button" onClick={() => setCollapsed(false)} aria-label="Buka sidebar" aria-expanded={!collapsed} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </IconTooltip>
            </div>
          ) : null}

          <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar px-3 py-4" aria-label="Navigasi utama">
            {!collapsed ? <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Utama</p> : null}
            {primary.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} collapsed={collapsed} />
            ))}
            <div className="my-4 border-t border-border" />
            {!collapsed ? <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Lainnya</p> : null}
            {secondary.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} collapsed={collapsed} />
            ))}
            {isAdmin ? <NavLink item={{ href: "/admin", label: "Admin", icon: Shield, secondary: true }} active={pathname.startsWith("/admin")} collapsed={collapsed} /> : null}
          </nav>

          <div className={cn("shrink-0 border-t border-border p-3", collapsed && "flex flex-col items-center")}>
            {!collapsed ? (
              <div className="flex items-center gap-3 rounded-lg px-2 py-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dce3d3] text-sm font-medium text-[#354839] dark:bg-[#3a4a3c] dark:text-[#dce3d3]">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">{email}</p>
                </div>
              </div>
            ) : (
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#dce3d3] text-sm font-medium text-[#354839] dark:bg-[#3a4a3c] dark:text-[#dce3d3]" title={displayName}>
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <form action={signOutAction} className={collapsed ? "" : "mt-1 px-2"}>
              <IconTooltip label="Keluar dari akun">
                <button type="submit" className={cn("inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", collapsed ? "h-9 w-9 justify-center hover:bg-muted" : "px-1 py-1")} aria-label="Keluar dari akun" title="Keluar dari akun">
                  <LogOut className="h-4 w-4" />
                  {!collapsed ? <span>Keluar</span> : <span className="sr-only">Keluar</span>}
                </button>
              </IconTooltip>
            </form>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-border bg-canvas/95 px-6 backdrop-blur-sm lg:flex">
            <div>
              <p className="text-sm text-muted-foreground">Ruang kerja pribadi</p>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
            </div>
          </header>
          <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden" aria-label="Navigasi utama mobile">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {primary.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={cn("flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 text-[11px]", active ? "text-[#354839] dark:text-[#b3c4a1]" : "text-muted-foreground")}>
                <Icon className={cn("h-5 w-5", active && "stroke-[2.2]")} />
                <span>{item.label}</span>
                <LinkStatusDot active={active} className="h-1 w-1" />
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="h-20 lg:hidden" aria-hidden="true" />
    </div>
  );
}

function NavLink({ item, active, collapsed, onNavigate }: { item: NavItem; active: boolean; collapsed: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150",
        active ? "bg-[#e7ecdf] text-[#243128] dark:bg-[#3a4a3c] dark:text-[#eceae0]" : "text-muted-foreground hover:bg-muted hover:text-ink",
        collapsed && "justify-center px-0",
      )}
    >
      <Icon className={cn("h-[18px] w-[18px] shrink-0 transition-transform duration-150 group-hover:scale-[1.03]", active && "text-[#354839] dark:text-[#b3c4a1]")} />
      {!collapsed ? <span className="motion-safe:animate-in motion-safe:fade-in duration-200">{item.label}</span> : <span className="sr-only">{item.label}</span>}
      {!collapsed ? <LinkStatusDot active={active} className="ml-auto" /> : null}
    </Link>
  );
}

/**
 * Instant navigation feedback for a <Link>: pulses while the destination is
 * pending (Next `useLinkStatus`), then settles to the active dot. Gives users a
 * response on the same tick as the click, before the server round-trip finishes.
 */
function LinkStatusDot({ active, className }: { active: boolean; className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={cn(
        "h-1.5 w-1.5 shrink-0 rounded-full bg-current transition-opacity duration-150",
        pending ? "opacity-80 motion-safe:animate-pulse" : active ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}

function UserMenuButton({ displayName, email, isAdmin }: { displayName: string; email: string; isAdmin: boolean }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative">
      <IconTooltip label={open ? "Tutup menu akun" : "Buka menu akun"}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dce3d3] text-sm font-medium text-[#354839] transition-transform duration-150 active:scale-[0.97] dark:bg-[#3a4a3c] dark:text-[#dce3d3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={open ? "Tutup menu akun" : "Buka menu akun"}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          {displayName.charAt(0).toUpperCase()}
        </button>
      </IconTooltip>
      {open ? (
        <>
          <button className="fixed inset-0 z-10" aria-label="Tutup menu akun" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-11 z-20 w-64 rounded-xl border border-border bg-surface p-2 shadow-sm motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 duration-150" role="menu">
            <div className="px-3 py-2">
              <p className="truncate text-sm font-medium text-ink">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">{email}</p>
            </div>
            <div className="my-1 border-t border-border" />
            <Link href="/settings" className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-ink" role="menuitem" onClick={() => setOpen(false)}>Settings</Link>
            <Link href="/feedback" className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-ink" role="menuitem" onClick={() => setOpen(false)}>Feedback</Link>
            {isAdmin ? <Link href="/admin" className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-ink" role="menuitem" onClick={() => setOpen(false)}>Admin dashboard</Link> : null}
            <div className="my-1 border-t border-border" />
            <form action={signOutAction}>
              <button type="submit" className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-ink" role="menuitem">
                <LogOut className="h-4 w-4" /> Keluar
              </button>
            </form>
          </div>
        </>
      ) : null}
    </div>
  );
}

function NestIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M14 30c8 8 28 8 36 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M10 38c10 10 34 10 44 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18 22c7 6 21 6 28 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="32" cy="34" r="4.5" fill="#e6d5a9" />
    </svg>
  );
}
