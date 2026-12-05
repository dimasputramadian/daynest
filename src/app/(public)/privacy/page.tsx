import { PublicPlaceholder } from "@/components/layout/placeholders";

export default function Page() {
  return (
    <PublicPlaceholder title="Privacy Policy" description="Kebijakan privasi lengkap akan ditinjau sebelum rilis produksi. Ringkasnya: Daynest mengumpulkan data seperlunya, task/jurnal adalah data pribadi pengguna, dan admin tidak memiliki akses ke isi task atau jurnal.">
      <div className="prose prose-sm max-w-none text-muted-foreground">
        <p className="text-sm leading-7">Dokumen legal final memerlukan peninjauan sebelum produksi. Versi Phase 1 ini hanya placeholder agar navigasi publik tidak rusak.</p>
      </div>
    </PublicPlaceholder>
  );
}
