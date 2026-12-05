import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { ResetPasswordForm } from "@/features/auth/components/auth-forms";
import { hasPublicEnv } from "@/lib/env";
import { SupabaseConfigMissing } from "@/components/layout/supabase-config-missing";

export const metadata: Metadata = {
  title: "Reset password",
};

export default function ResetPasswordPage() {
  if (!hasPublicEnv()) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-10">
        <SupabaseConfigMissing />
      </main>
    );
  }

  return (
    <AuthShell
      title="Buat password baru."
      description="Pilih password baru untuk akunmu. Setelah disimpan, kamu bisa masuk kembali."
      footer={
        <p>
          <Link href="/forgot-password" className="font-medium text-[#354839] underline underline-offset-4 dark:text-[#b3c4a1]">
            Minta tautan baru
          </Link>
        </p>
      }
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
