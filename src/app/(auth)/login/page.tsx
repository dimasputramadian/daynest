import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { LoginForm } from "@/features/auth/components/auth-forms";
import { hasPublicEnv } from "@/lib/env";
import { SupabaseConfigMissing } from "@/components/layout/supabase-config-missing";
import { getSafeNextPath } from "@/lib/auth/redirect";

export const metadata: Metadata = {
  title: "Masuk",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; setup?: string }>;
}) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next, "/today");

  if (!hasPublicEnv()) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-10">
        <SupabaseConfigMissing />
      </main>
    );
  }

  return (
    <AuthShell
      title="Selamat datang kembali."
      description="Masuk untuk melanjutkan ruang kerja pribadimu."
      footer={
        <p>
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-[#354839] underline underline-offset-4 dark:text-[#b3c4a1]">
            Daftar
          </Link>
        </p>
      }
    >
      {params.setup === "1" ? (
        <div className="mb-5 rounded-lg border border-[#e3c0af] bg-[#fbeae7] px-4 py-3 text-sm text-[#8f4632]" role="alert">
          Koneksi Supabase belum dikonfigurasi. Isi <code>.env.local</code> lalu restart server.
        </div>
      ) : null}
      <LoginForm nextPath={nextPath} />
    </AuthShell>
  );
}
