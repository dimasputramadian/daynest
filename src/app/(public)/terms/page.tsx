import type { Metadata } from "next";
import { PublicPlaceholder } from "@/components/layout/placeholders";
import { canonicalFor } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Ketentuan penggunaan Daynest sebagai alat produktivitas personal, bukan layanan darurat.",
  alternates: canonicalFor("/terms"),
};

export default function Page() {
  return (
    <PublicPlaceholder
      title="Terms of Service"
      description="Daynest adalah alat produktivitas personal, bukan layanan darurat atau pengganti bantuan profesional. Ketentuan berikut merangkum batas penggunaan pada versi ini; peninjauan hukum final disarankan sebelum rilis produksi."
    >
      <div className="space-y-8 text-sm leading-7 text-muted-foreground">
        <section>
          <h2 className="text-lg font-semibold text-ink">Akun</h2>
          <p className="mt-2">
            Kamu bertanggung jawab menjaga akun dan password tetap aman. Kamu tidak boleh mencoba mengakses data, akun, atau konten pengguna
            lain, mengubah peran admin, melewati RLS/RBAC, atau menyalahgunakan akses. Email dipakai untuk login, pemulihan, dan komunikasi
            akun yang diperlukan.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Konten kamu</h2>
          <p className="mt-2">
            Kamu memegang konten yang kamu buat; kamu memberi izin teknis kepada Daynest untuk menyimpan dan menampilkan konten itu semata
            untuk menjalankan fitur. Kamu bertanggung jawab atas konten yang kamu kirim. Kamu dapat mengekspor data akunmu; permintaan
            penghapusan akun ditangani lewat kanal resmi jika tersedia. Jangan menyimpan informasi yang tidak boleh kamu simpan.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Penggunaan</h2>
          <p className="mt-2">
            Jangan menggunakan Daynest untuk pelanggaran hukum, spam, serangan keamanan, scraping akun, konten yang melanggar hak orang lain,
            atau aktivitas membahayakan orang. Daynest dapat membatasi penyalahgunaan. Tidak ada jaminan layanan terus-menerus, sinkron
            offline penuh, atau ketersediaan production tanpa verifikasi deployment.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">PWA & offline</h2>
          <p className="mt-2">
            Pemasangan aplikasi dan cache offline terbatas; data terbaru, task, jurnal, dan fokus memerlukan koneksi. Update aplikasi hanya
            dimuat ulang dengan tindakan pengguna dan tidak akan memaksa reload saat jurnal belum tersimpan atau fokus aktif. Pemasangan hanya
            dihitung saat event instalasi nyata dari browser.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Bantuan profesional & krisis</h2>
          <p className="mt-2">
            Materi Daynest bukan nasihat medis, psikologis, hukum, atau profesional lain. Jika ada risiko keselamatan sekarang, hubungi
            bantuan darurat atau kontak dukungan darurat setempat. Breathing dan fitur wellbeing bukan pengganti bantuan profesional.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Pembaruan</h2>
          <p className="mt-2">
            Ketentuan dan fitur dapat diperbarui. Versi dokumen legal final perlu ditinjau; sampai itu, halaman ini bukan saran hukum dan
            tidak boleh dipakai untuk keputusan hukum.
          </p>
        </section>
      </div>
    </PublicPlaceholder>
  );
}
