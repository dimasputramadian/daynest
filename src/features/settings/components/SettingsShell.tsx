"use client";

import * as React from "react";
import { FeatureIntro } from "@/components/layout/feature-intro";
import { cn } from "@/lib/utils";
import { ProfileSection } from "@/features/settings/components/ProfileSection";
import { PreferencesSections } from "@/features/settings/components/PreferencesSections";
import { AppPwaSection } from "@/features/settings/components/AppPwaSection";
import { PrivacySection } from "@/features/settings/components/PrivacySection";
import { HelpSection } from "@/features/settings/components/HelpSection";
import type { SettingsData } from "@/features/settings/data";

const SECTIONS = [
  { id: "profil", label: "Profil & Akun" },
  { id: "tampilan", label: "Tampilan" },
  { id: "produktivitas", label: "Produktivitas" },
  { id: "notifikasi", label: "Notifikasi" },
  { id: "aplikasi", label: "Aplikasi" },
  { id: "privasi", label: "Privasi & Data" },
  { id: "bantuan", label: "Bantuan & Info" },
] as const;

export function SettingsShell({ data }: { data: SettingsData }) {
  const [active, setActive] = React.useState<string>("profil");

  React.useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActive(visible[0].target.id);
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0 },
    );

    const elements = SECTIONS.map((section) => document.getElementById(section.id)).filter(
      (element): element is HTMLElement => element !== null,
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const jumpTo = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="mx-auto max-w-5xl">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Settings</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-ink">Settings</h1>
        <FeatureIntro className="mt-3 max-w-2xl">
          Atur tampilan, waktu, suara, dan data akunmu di satu tempat. Perubahan berlaku untuk sesi berikutnya, jadi kamu bisa
          menyesuaikan tanpa mengganggu fokus yang sedang berjalan.
        </FeatureIntro>
      </header>

      <div className="mt-6 lg:hidden">
        <label htmlFor="settings-jump" className="sr-only">
          Lompat ke bagian pengaturan
        </label>
        <select
          id="settings-jump"
          value={active}
          onChange={(event) => {
            setActive(event.target.value);
            jumpTo(event.target.value);
          }}
          className="h-11 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {SECTIONS.map((section) => (
            <option key={section.id} value={section.id}>
              {section.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-8">
        <nav aria-label="Bagian pengaturan" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1">
            {SECTIONS.map((section) => {
              const selected = active === section.id;
              return (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    aria-current={selected ? "true" : undefined}
                    onClick={(event) => {
                      event.preventDefault();
                      setActive(section.id);
                      jumpTo(section.id);
                    }}
                    className={cn(
                      "block rounded-lg px-3 py-2 text-sm transition-colors",
                      selected ? "bg-secondary text-ink" : "text-muted-foreground hover:bg-muted hover:text-ink",
                    )}
                  >
                    {section.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-5">
          <ProfileSection data={data} />
          <PreferencesSections initial={data.preferences} />
          <AppPwaSection version={data.appVersion} />
          <PrivacySection appVersion={data.appVersion} deletionConfigured={data.deletionConfigured} />
          <HelpSection appVersion={data.appVersion} />
        </div>
      </div>
    </div>
  );
}
