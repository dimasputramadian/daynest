import { PublicPlaceholder } from "@/components/layout/placeholders";
import Image from "next/image";

export default function Page() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas text-ink">
      <Image
        src="/images/breathe-cover.jpg"
        alt=""
        fill
        aria-hidden="true"
        className="object-cover"
        sizes="100vw"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-canvas/70 dark:bg-canvas/80" aria-hidden="true" />
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 px-4">
        <PublicPlaceholder title="Breathe" description="Latihan napas publik akan tersedia di Phase 6. Daynest bukan pengganti bantuan profesional." />
      </div>
    </div>
  );
}
