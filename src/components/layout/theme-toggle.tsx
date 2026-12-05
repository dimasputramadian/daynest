"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(emptySubscribe, () => true, () => false);

  const cycle = () => {
    if (theme === "system") setTheme("light");
    else if (theme === "light") setTheme("dark");
    else setTheme("system");
  };

  const label = theme === "system" ? "Tema: sistem" : theme === "light" ? "Tema: terang" : "Tema: gelap";
  const Icon = theme === "system" ? Monitor : theme === "light" ? Sun : Moon;

  if (!mounted) {
    return <div className={cn("h-9 w-9 rounded-md border border-border bg-surface", className)} aria-hidden="true" />;
  }

  return (
    <button
      type="button"
      onClick={cycle}
      className={cn("inline-flex h-9 w-9 items-center justify-center rounded-md border border-transparent text-muted-foreground hover:bg-muted hover:text-ink", className)}
      aria-label={`${label}. Klik untuk ganti.`}
      title={label}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
