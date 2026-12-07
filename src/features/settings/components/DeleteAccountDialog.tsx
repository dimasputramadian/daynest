"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteAccount } from "@/features/settings/actions";
import type { SettingsActionResult } from "@/features/settings/actions";
import { SettingsField, SettingsResult } from "@/features/settings/components/SettingsShared";

export function DeleteAccountDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [result, setResult] = React.useState<SettingsActionResult | null>(null);

  const canSubmit = currentPassword.length > 0 && confirmation === "HAPUS" && !pending;

  const reset = () => {
    setCurrentPassword("");
    setConfirmation("");
    setResult(null);
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return; // duplicate-submit + strong confirmation guard
    setPending(true);
    setResult(null);
    void deleteAccount({ currentPassword, confirmation })
      .then((next) => {
        setPending(false);
        setResult(next);
        if (next.status === "success") {
          toast.success(next.message);
          router.push("/"); // session/account removed server-side
          router.refresh();
        }
      })
      .catch(() => {
        setPending(false);
        setResult({ status: "error", message: "Terjadi kendala. Coba lagi." });
      });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="danger">
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Hapus akun
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-danger">Hapus akun secara permanen?</DialogTitle>
          <DialogDescription>
            Tindakan ini tidak dapat dibatalkan. Task, jurnal, brain dump, riwayat fokus, preferensi, feedback milikmu, dan data pribadi lain
            yang terkait akan dihapus. Audit operasional tidak pribadi dapat dipertahankan sesuai kebijakan retensi/kewajiban hukum.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <SettingsResult result={result} />
          <SettingsField label="Password saat ini" htmlFor="delete-current-password" hint="Untuk memastikan ini benar-benar kamu.">
            <Input
              id="delete-current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              disabled={pending}
              aria-invalid={Boolean(result?.status === "error" && result.fieldErrors?.currentPassword)}
            />
          </SettingsField>
          <SettingsField
            label="Ketik HAPUS"
            htmlFor="delete-confirmation"
            hint="Ketik kata HAPUS persis untuk mengonfirmasi penghapusan permanen."
          >
            <Input
              id="delete-confirmation"
              type="text"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              required
              disabled={pending}
              autoComplete="off"
              placeholder="HAPUS"
            />
          </SettingsField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Batal
            </Button>
            <Button type="submit" variant="danger" disabled={!canSubmit}>
              {pending ? "Menghapus..." : "Hapus permanen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Shown when server-side service-role verification/configuration is unavailable. */
export function DeletionBlockedNote({ appVersion }: { appVersion: string }) {
  return (
    <div className="rounded-lg border border-warning/30 bg-warning-bg px-4 py-3">
      <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
        <ShieldCheck className="h-4 w-4 text-warning" aria-hidden="true" /> Penghapusan akun butuh konfigurasi server
      </p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        Penghapusan akun mandiri perlu verifikasi server-side yang aman dan konfigurasi `SUPABASE_SERVICE_ROLE_KEY` (kunci hanya di server,
        tidak pernah dikirim ke browser). Kami tidak menyediakan tombol yang pura-pura menghapus. Sementara ini, unduh datamu lalu kirim
        permintaan lewat Feedback. Versi aplikasi {appVersion}.
      </p>
      <p className="mt-2">
        <a href="/feedback" className="text-sm text-primary underline-offset-4 hover:underline">
          Ajukan lewat Feedback
        </a>
      </p>
    </div>
  );
}
