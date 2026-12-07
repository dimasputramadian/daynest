"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SettingsActionResult } from "@/features/settings/actions";

export function SettingsSection({
  id,
  title,
  description,
  children,
  danger = false,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn("scroll-mt-24 rounded-2xl border bg-surface p-5 sm:p-6", danger ? "border-danger/30" : "border-border")}
    >
      <div className="max-w-prose">
        <h2 id={`${id}-heading`} className="font-serif text-2xl tracking-tight text-ink">
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function SettingsField({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-5 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function SettingsResult({ result }: { result: SettingsActionResult | null }) {
  if (!result || !result.message) return null;
  const success = result.status === "success";
  return (
    <div
      role={success ? "status" : "alert"}
      aria-live={success ? "polite" : "assertive"}
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
        success ? "border-success/30 bg-success-bg text-success" : "border-danger/30 bg-error-bg text-danger",
      )}
    >
      {success ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{result.message}</span>
    </div>
  );
}

export function useSettingsAction() {
  const [pending, startTransition] = React.useTransition();
  const [result, setResult] = React.useState<SettingsActionResult | null>(null);

  const run = React.useCallback(
    (action: () => Promise<SettingsActionResult>, options?: { onSuccess?: (result: SettingsActionResult) => void }) => {
      startTransition(async () => {
        try {
          const next = await action();
          setResult(next);
          if (next.status === "success") options?.onSuccess?.(next);
        } catch {
          setResult({ status: "error", message: "Terjadi kendala. Coba lagi." });
        }
      });
    },
    [],
  );

  return { pending, result, run, setResult };
}

export function inlineError(result: SettingsActionResult | null, field: string): string | undefined {
  return result?.status === "error" ? result.fieldErrors?.[field]?.[0] : undefined;
}
