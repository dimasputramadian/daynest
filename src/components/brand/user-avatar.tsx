import { cn } from "@/lib/utils";

/**
 * Reusable account avatar. Supports initials + named preset colors stored in
 * `profiles.avatar_url` (no uploads). Falls back to the first letter + neutral.
 * Photo URLs (http(s)/site-root) are rendered as images when present.
 */

export const AVATAR_PRESETS = [
  { key: "preset-forest", label: "Hijau tua", className: "bg-primary text-primary-foreground" },
  { key: "preset-olive", label: "Olive", className: "bg-accent/25 text-primary" },
  { key: "preset-moss", label: "Moss", className: "bg-moss text-primary" },
  { key: "preset-warm", label: "Krem", className: "bg-warm text-ink" },
  { key: "preset-clay", label: "Tanah", className: "bg-terracotta/30 text-ink" },
  { key: "preset-paper", label: "Kertas", className: "bg-secondary text-primary" },
] as const;

export type AvatarPresetKey = (typeof AVATAR_PRESETS)[number]["key"];

export function isAvatarPreset(value: string | null | undefined): value is AvatarPresetKey {
  return Boolean(value) && AVATAR_PRESETS.some((p) => p.key === value);
}

function presetFor(value: string | null | undefined) {
  return AVATAR_PRESETS.find((p) => p.key === value);
}

export function initialFor(name: string, email = ""): string {
  const source = name.trim() || email.trim();
  return (source.charAt(0) || "D").toUpperCase();
}

export function UserAvatar({
  name,
  avatarUrl,
  className,
  title,
}: {
  name: string;
  avatarUrl?: string | null;
  className?: string;
  title?: string;
}) {
  const shared = cn("flex shrink-0 items-center justify-center overflow-hidden rounded-full", className);

  // Photo avatar (not used in-product today; keeps avatar_url forward-compatible).
  if (avatarUrl && /^(https?:\/\/|\/)/.test(avatarUrl) && !avatarUrl.startsWith("/icons/")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={avatarUrl} alt="" className={cn(shared, "object-cover")} title={title} />
    );
  }

  const preset = presetFor(avatarUrl);
  return (
    <span
      className={cn(shared, preset ? preset.className : "bg-moss text-primary")}
      title={title}
      aria-hidden="true"
    >
      {initialFor(name)}
    </span>
  );
}

/** Preset picker grid for Settings (no uploads). */
export function AvatarPresetPicker({
  value,
  name,
  pending,
  onChange,
}: {
  value: string | null | undefined;
  name: string;
  pending?: boolean;
  onChange: (key: string | null) => void;
}) {
  const activePreset = presetFor(value);
  const isInitials = !activePreset && !(value && /^(https?:\/\/|\/)/.test(value));
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Pilih avatar</legend>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(null)}
          disabled={pending}
          aria-pressed={isInitials}
          className={cn(
            "rounded-full border p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isInitials ? "border-primary" : "border-border hover:border-primary/50",
          )}
          title="Inisial"
        >
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-full bg-moss text-sm font-medium text-primary")}>
            {initialFor(name)}
          </span>
          <span className="sr-only">Inisial</span>
        </button>
        {AVATAR_PRESETS.map((preset) => {
          const selected = activePreset?.key === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => onChange(preset.key)}
              disabled={pending}
              aria-pressed={selected}
              className={cn(
                "rounded-full border p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "border-primary" : "border-border hover:border-primary/50",
              )}
              title={preset.label}
            >
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium", preset.className)}>
                {initialFor(name)}
              </span>
              <span className="sr-only">{preset.label}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Pilih warna avatar inisial. Unggahan foto belum tersedia.
      </p>
    </fieldset>
  );
}
