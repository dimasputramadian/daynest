import Link from "next/link";

export function SupabaseConfigMissing() {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-[#d8d3c3] bg-[#fbfaf5] p-6 text-[#292f29]">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5e6e4f]">Konfigurasi diperlukan</p>
      <h1 className="mt-2 font-serif text-3xl">Supabase belum terhubung</h1>
      <p className="mt-3 text-sm leading-6 text-[#5e665c]">
        Fitur autentikasi dan data membutuhkan kredensial Supabase. Salin <code className="rounded bg-[#efebdf] px-1 py-0.5">.env.example</code> menjadi <code className="rounded bg-[#efebdf] px-1 py-0.5">.env.local</code>, lalu isi nilai berikut:
      </p>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-[#efebdf] p-4 text-xs leading-5"><code>{`NEXT_PUBLIC_SUPABASE_URL=\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`}</code></pre>
      <p className="mt-4 text-sm leading-6 text-[#5e665c]">
        Setelah itu jalankan migration <code className="rounded bg-[#efebdf] px-1 py-0.5">supabase/migrations/0001_foundation_auth_roles.sql</code> di Supabase SQL Editor, lalu restart server development.
      </p>
      <div className="mt-5">
        <Link href="/" className="text-sm font-medium text-[#354839] underline underline-offset-4">Kembali ke beranda</Link>
      </div>
    </div>
  );
}
