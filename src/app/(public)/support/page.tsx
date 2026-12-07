import type { Metadata } from "next";
import Link from "next/link";
import { PublicPlaceholder } from "@/components/layout/placeholders";
import { canonicalFor } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Support",
  description: "Pusat bantuan Daynest. Kirim feedback, laporkan kendala, dan panduan cepat.",
  alternates: canonicalFor("/support"),
};

export default function Page() {
  return (
    <PublicPlaceholder
      title="Support"
      description="Pusat bantuan Daynest. Untuk kendala akun, bug, atau saran, kirim lewat halaman Feedback. Kanal email dukungan resmi belum terverifikasi, jadi kami tidak mencantumkan alamat palsu."
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-lg font-semibold text-ink">Lapor kendala</h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Buka Feedback setelah masuk. Pilih kategori, beri penilaian, tulis pesan singkat, lampirkan hal yang kamu lakukan, apa yang kamu
            harapkan, dan apa yang terjadi. Jangan kirim password, token, konten pribadi yang tidak perlu, atau data pengguna lain.
          </p>
          <Link href="/feedback" className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
            Buka Feedback
          </Link>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Panduan cepat</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-7 text-muted-foreground">
            <li>Today: rencanakan hari dan pilih satu prioritas.</li>
            <li>Tasks: kelola task, kategori, kalender, dan matrix.</li>
            <li>Focus: Pomodoro, Custom, Stopwatch; kamu memilih satu tugas untuk sesi ini.</li>
            <li>Journal: jurnal, brain dump, autosave dan simpan terakhir; jangan tinggalkan halaman saat status simpan belum selesai.</li>
            <li>Breathe: pilih teknik, durasi, start/pause/resume/reset/stop; berhenti jika pusing, sesak, atau tidak nyaman.</li>
            <li>Settings: profil, tampilan, produktivitas, aplikasi, privasi & data, bantuan & info.</li>
            <li>PWA: pasang di browser yang mendukung; offline hanya untuk aset publik + halaman offline; data terbaru butuh koneksi.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Darurat</h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Daynest bukan layanan darurat. Jika kamu atau orang lain berisiko terluka atau merugikan diri sendiri, hubungi layanan darurat
            lokal atau kontak dukungan darurat. Jangan tunggu balasan dari fitur ini.
          </p>
        </section>
      </div>
    </PublicPlaceholder>
  );
}
