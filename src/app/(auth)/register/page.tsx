import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { RegisterForm } from "@/features/auth/components/auth-forms";
import { hasPublicEnv } from "@/lib/env";
import { SupabaseConfigMissing } from "@/components/layout/supabase-config-missing";

export const metadata: Metadata = {
  title: "Daftar",
};

export default function RegisterPage() {
  if (!hasPublicEnv()) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-10">
        <SupabaseConfigMissing />
      </main>
    );
  }

  return (
    <AuthShell
      title="Mulai dengan tenang."
      description="Buat akun Daynest untuk merencanakan hari dan menjaga fokus dengan lebih ringan."
      footer={
        <p>
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-[#354839] underline underline-offset-4 dark:text-[#b3c4a1]">
            Masuk
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
