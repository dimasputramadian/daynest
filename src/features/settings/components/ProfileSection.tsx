"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { KeyRound, LogOut, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvatarPresetPicker, UserAvatar } from "@/components/brand/user-avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import { changePassword, updateAvatar, updateDisplayName } from "@/features/settings/actions";
import type { SettingsActionResult } from "@/features/settings/actions";
import { SettingsField, SettingsResult, SettingsSection, inlineError, useSettingsAction } from "@/features/settings/components/SettingsShared";
import type { SettingsData } from "@/features/settings/data";

const initialAction: SettingsActionResult | null = null;

export function ProfileSection({ data }: { data: SettingsData }) {
  const [name, setName] = React.useState(data.displayName);
  const { pending, result, run } = useSettingsAction();
  const [passwordOpen, setPasswordOpen] = React.useState(false);
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(data.avatarUrl);
  const [avatarPending, setAvatarPending] = React.useState(false);
  const [avatarResult, setAvatarResult] = React.useState<SettingsActionResult | null>(null);

  const saveAvatar = (key: string | null) => {
    if (avatarPending || key === avatarUrl) return;
    const previous = avatarUrl;
    setAvatarUrl(key); // optimistic preview
    setAvatarPending(true);
    setAvatarResult(null);
    void updateAvatar({ avatar: key }).then((next) => {
      setAvatarPending(false);
      setAvatarResult(next);
      if (next.status === "success") {
        toast.success(next.message);
      } else {
        setAvatarUrl(previous); // revert
      }
    })
    .catch(() => {
      setAvatarPending(false);
      setAvatarUrl(previous);
      setAvatarResult({ status: "error", message: "Gagal menyimpan avatar. Coba lagi." });
    });
  };

  const onSaveName = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(() => updateDisplayName({ displayName: name }), {
      onSuccess: (next) => {
        toast.success(next.message);
      },
    });
  };

  return (
    <SettingsSection
      id="profil"
      title="Profil & Akun"
      description="Perbarui nama tampilan, lihat email, dan kelola keamanan akun."
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <UserAvatar
          name={name || data.email || "Daynest"}
          avatarUrl={avatarUrl}
          className="h-16 w-16 text-xl font-semibold"
        />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-medium text-ink">Avatar inisial</p>
          <p className="text-xs leading-5 text-muted-foreground">
            Pilih warna untuk inisialmu. Avatar membantu kamu mengenali akun; tidak ada unggahan foto.
          </p>
          <AvatarPresetPicker value={avatarUrl} name={name || data.email || "Daynest"} pending={avatarPending} onChange={saveAvatar} />
          {avatarResult ? <SettingsResult result={avatarResult} /> : null}
        </div>
      </div>

      <form onSubmit={onSaveName} className="space-y-3" noValidate>
        <SettingsField
          label="Nama tampilan"
          htmlFor="display-name"
          hint="Boleh dikosongkan. Daynest akan memakai “Kamu” sebagai sapaan."
          error={inlineError(result, "displayName")}
        >
          <Input
            id="display-name"
            name="displayName"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            autoComplete="nickname"
            aria-invalid={Boolean(inlineError(result, "displayName"))}
          />
        </SettingsField>
        <SettingsResult result={result} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Menyimpan..." : "Simpan nama"}
          </Button>
        </div>
      </form>

      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" /> Email
          </p>
          <p className="mt-1 truncate text-sm text-ink">{data.email}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Email dipakai untuk masuk dan pemulihan akun.</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas/50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Peran
          </p>
          <p className="mt-1 text-sm text-ink">{data.role === "admin" ? "Admin" : "Pengguna"}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {data.role === "admin"
              ? "Kamu punya akses dashboard admin. Data pribadi pengguna tetap tidak terbuka."
              : "Akses pribadi. Data task, jurnal, dan fokus hanya milikmu."}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-ink">Keamanan akun</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Ganti password atau keluar dari perangkat ini.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
            <DialogTrigger asChild>
              <Button type="button" variant="outline">
                <KeyRound className="h-4 w-4" aria-hidden="true" /> Ganti password
              </Button>
            </DialogTrigger>
            <DialogContent>
              <ChangePasswordDialog onDone={() => setPasswordOpen(false)} />
            </DialogContent>
          </Dialog>
          <form action={signOutAction}>
            <Button type="submit" variant="ghost">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Keluar
            </Button>
          </form>
        </div>
      </div>
    </SettingsSection>
  );
}

function ChangePasswordDialog({ onDone }: { onDone: () => void }) {
  const [state, action] = useActionState(changePasswordAction, initialAction);
  const handledRef = React.useRef(false);

  React.useEffect(() => {
    if (state?.status === "success" && !handledRef.current) {
      handledRef.current = true;
      toast.success(state.message);
      onDone();
    }
  }, [state, onDone]);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Ganti password</DialogTitle>
        <DialogDescription>
          Masukkan password saat ini untuk memastikan ini benar-benar kamu. Password tidak pernah ditampilkan atau disimpan di browser.
        </DialogDescription>
      </DialogHeader>

      <form action={action} className="space-y-4" noValidate>
        <SettingsResult result={state} />
        <SettingsField label="Password saat ini" htmlFor="current-password" error={state?.status === "error" ? state.fieldErrors?.currentPassword?.[0] : undefined}>
          <Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required />
        </SettingsField>
        <SettingsField
          label="Password baru"
          htmlFor="new-password"
          hint="Minimal 8 karakter, mengandung huruf dan angka."
          error={state?.status === "error" ? state.fieldErrors?.newPassword?.[0] : undefined}
        >
          <Input id="new-password" name="newPassword" type="password" autoComplete="new-password" required />
        </SettingsField>
        <SettingsField label="Konfirmasi password baru" htmlFor="confirm-password" error={state?.status === "error" ? state.fieldErrors?.confirmPassword?.[0] : undefined}>
          <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required />
        </SettingsField>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Batal
          </Button>
          <PasswordSubmitButton />
        </DialogFooter>
      </form>
    </>
  );
}

function changePasswordAction(
  _previous: SettingsActionResult | null,
  formData: FormData,
): Promise<SettingsActionResult> {
  return changePassword({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
}

function PasswordSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Menyimpan..." : "Simpan password"}
    </Button>
  );
}
