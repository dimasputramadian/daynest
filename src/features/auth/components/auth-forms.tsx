"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconTooltip } from "@/components/ui/icon-tooltip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { loginAction, registerAction, forgotPasswordAction, resetPasswordAction } from "@/features/auth/actions/auth-actions";
import type { ActionState } from "@/lib/validation/action-state";

const initialState: ActionState = { status: "idle" };

function SubmitButton({ idle, pending }: { idle: string; pending: string }) {
  const { pending: isPending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={isPending}>
      {isPending ? pending : idle}
    </Button>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-[#a8433a]">{message}</p>;
}

function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  const isError = state.status === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm ${isError ? "border-[#e3c0af] bg-[#fbeae7] text-[#8f4632]" : "border-[#c7d4bc] bg-[#e8f0e7] text-[#3e6b4a]"}`}
    >
      {state.message}
    </div>
  );
}

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, action] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = React.useState(false);

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="next" value={nextPath} />
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!state.fieldErrors?.email} />
        <FieldError message={state.fieldErrors?.email?.[0]} />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="password">Password</Label>
          <Link href="/forgot-password" className="text-sm text-[#5e6e4f] underline-offset-4 hover:underline dark:text-[#b3c4a1]">
            Lupa password?
          </Link>
        </div>
        <div className="relative">
          <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required aria-invalid={!!state.fieldErrors?.password} className="pr-11" />
          <IconTooltip label={showPassword ? "Sembunyikan password" : "Tampilkan password"}>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </IconTooltip>
        </div>
        <FieldError message={state.fieldErrors?.password?.[0]} />
      </div>
      <SubmitButton idle="Masuk" pending="Memproses..." />
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, initialState);
  const [showPassword, setShowPassword] = React.useState(false);

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <div className="space-y-2">
        <Label htmlFor="displayName">Nama panggilan <span className="font-normal text-muted-foreground">(opsional)</span></Label>
        <Input id="displayName" name="displayName" type="text" autoComplete="nickname" maxLength={60} aria-invalid={!!state.fieldErrors?.displayName} />
        <FieldError message={state.fieldErrors?.displayName?.[0]} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!state.fieldErrors?.email} />
        <FieldError message={state.fieldErrors?.email?.[0]} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required aria-invalid={!!state.fieldErrors?.password} className="pr-11" />
          <IconTooltip label={showPassword ? "Sembunyikan password" : "Tampilkan password"}>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </IconTooltip>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">Minimal 8 karakter, mengandung huruf dan angka.</p>
        <FieldError message={state.fieldErrors?.password?.[0]} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Konfirmasi password</Label>
        <Input id="confirmPassword" name="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" required aria-invalid={!!state.fieldErrors?.confirmPassword} />
        <FieldError message={state.fieldErrors?.confirmPassword?.[0]} />
      </div>
      <div className="space-y-2">
        <label className="flex items-start gap-3 text-sm leading-6 text-muted-foreground">
          <Checkbox id="acceptedTerms" name="acceptedTerms" required aria-invalid={!!state.fieldErrors?.acceptedTerms} className="mt-1" />
          <span>
            Saya setuju dengan <Link href="/privacy" className="text-[#354839] underline underline-offset-4 dark:text-[#b3c4a1]">Privacy Policy</Link> dan <Link href="/terms" className="text-[#354839] underline underline-offset-4 dark:text-[#b3c4a1]">Terms of Service</Link>.
          </span>
        </label>
        <FieldError message={state.fieldErrors?.acceptedTerms?.[0]} />
      </div>
      <SubmitButton idle="Buat akun" pending="Membuat akun..." />
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, initialState);

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!state.fieldErrors?.email} />
        <FieldError message={state.fieldErrors?.email?.[0]} />
      </div>
      <SubmitButton idle="Kirim tautan reset" pending="Mengirim..." />
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPasswordAction, initialState);
  const [showPassword, setShowPassword] = React.useState(false);

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      {state.status === "success" ? (
        <div className="pt-2">
          <Link href="/login" className="inline-flex h-11 items-center justify-center rounded-[10px] bg-primary px-5 text-sm font-medium text-primary-foreground">
            Ke halaman masuk
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="password">Password baru</Label>
            <div className="relative">
              <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required aria-invalid={!!state.fieldErrors?.password} className="pr-11" />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-ink"
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs leading-5 text-muted-foreground">Minimal 8 karakter, mengandung huruf dan angka.</p>
            <FieldError message={state.fieldErrors?.password?.[0]} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Konfirmasi password baru</Label>
            <Input id="confirmPassword" name="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" required aria-invalid={!!state.fieldErrors?.confirmPassword} />
            <FieldError message={state.fieldErrors?.confirmPassword?.[0]} />
          </div>
          <SubmitButton idle="Simpan password baru" pending="Menyimpan..." />
        </>
      )}
    </form>
  );
}
