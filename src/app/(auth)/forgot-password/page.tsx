import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/auth-forms";
import { hasPublicEnv } from "@/lib/env";
import { SupabaseConfigMissing } from "@/components/layout/supabase-config-missing";

export const metadata: Metadata = {
  title: "Lupa password",
};

export default function ForgotPasswordPage() {
  if (!hasPublicEnv()) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-10">
        <SupabaseConfigMissing />
      </main>
    );
  }

  return (
    <AuthShell
      title="Lupa password?"
      description="Masukkan emailmu. Jika terdaftar, kami akan mengirim tautan untuk membuat password baru."
      footer={
        <p>
          Ingat passwordmu?{" "}
          <Link href="/login" className="font-medium text-[#354839] underline underline-offset-4 dark:text-[#b3c4a1]">
            Kembali ke masuk
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
