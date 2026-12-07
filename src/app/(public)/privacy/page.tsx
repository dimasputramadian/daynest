import type { Metadata } from "next";
import { PublicPlaceholder } from "@/components/layout/placeholders";
import { canonicalFor } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Bagaimana Daynest memakai, menyimpan, melindungi, mengekspor, dan menghapus data pribadi.",
  alternates: canonicalFor("/privacy"),
};

export default function Page() {
  return (
    <PublicPlaceholder
      title="Privacy Policy"
      description="Ringkasnya: Daynest memakai data seperlunya, melindungi data pribadi, dan tidak menjual data. Bagian ini menguraikan praktik pada versi aplikasi ini; peninjauan hukum final disarankan sebelum rilis produksi."
    >
      <div className="space-y-8 text-sm leading-7 text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-ink">Data yang dikumpulkan</h2>
          <p className="mt-2">
            Daynest menyimpan akun (email, nama tampilan, avatar key, peran, waktu pembuatan), profil, task, jurnal, brain dump, draft, riwayat
            fokus, feedback, preferensi pengguna, dan analytics peristiwa tanpa isi pribadi. Tidak ada penggunaan AI.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Cara data dipakai</h2>
          <p className="mt-2">
            Data pribadi dipakai hanya untuk menyediakan fitur, mengamankan akun, menampilkan statistik pribadi, agregat admin yang diizinkan,
            dan memproses feedback. Data task, jurnal, brain dump, dan riwayat fokus tidak dibagikan kepada pengguna lain. Admin tidak membaca
            isi pribadi di luar yang diizinkan dokumen produk; admin mendapat statistik agregat dan feedback yang dikirim eksplisit.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Analytics</h2>
          <p className="mt-2">
            Peristiwa seperti page_view, feature_opened, task_created, task_completed, focus_session_started, focus_session_completed,
            journal_feature_opened, breathing_started, feedback_submitted, dan pwa_install_completed dicatat tanpa konten pribadi. Identitas
            pengguna terdaftar diberi pseudonym HMAC server-side; kunjungan tamu di-rate-limit; payload divalidasi dan payload tidak dikenal
            ditolak. HTTP 202 tidak dianggap bukti penyimpanan.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Keamanan</h2>
          <p className="mt-2">
            Akses dilindungi Supabase Auth, Row Level Security, RBAC, owner checks server-side, validasi input, rate limiting, dan pemrosesan
            CSRF/authorization. Kunci service role dan HMAC hanya di server, tidak pernah dikirim ke browser. Kamu tidak dapat mengakses data
            milik pengguna lain.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Ekspor & penghapusan</h2>
          <p className="mt-2">
            Kamu dapat mengunduh ekspor JSON atau CSV data akunmu dari Settings. Penghapusan akun mandiri perlu verifikasi password ulang + konfirmasi `HAPUS`, konfigurasi service-role server-side yang aman, dan penghapusan lintas tabel; jika belum tersedia di instalasi ini, kirim permintaan lewat Feedback. Data terkait mengikuti aturan `on delete cascade`, kebijakan retensi, dan kewajiban hukum. Jangan berbagi file ekspor secara publik.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Cache & PWA</h2>
          <p className="mt-2">
            Service worker offline hanya menyimpan aset publik yang aman + halaman offline. HTML pribadi, jurnal, task, preferensi, payload
            Supabase, respons API, token, dan konten admin tidak di-cache. Logout/account switch/isolation pengguna disiapkan agar data tidak
            bocor di perangkat bersama; periksa Cache Storage di DevTools jika ragu.
          </p>
        </section>
      </div>
    </PublicPlaceholder>
  );
}
