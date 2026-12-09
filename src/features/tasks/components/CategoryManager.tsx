"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { IconTooltip } from "@/components/ui/icon-tooltip";
import { Pencil, Trash2, Check, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORY_COLORS, categoryFormSchema, type CategoryFormValues } from "@/features/tasks/schema";
import { createCategory, deleteCategory, updateCategory } from "@/features/tasks/actions";
import type { Category } from "@/features/tasks/types";
import { CATEGORY_COLOR_VAR, CATEGORY_LABEL } from "@/features/tasks/format";

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-lg tracking-tight text-ink">Kategori</h2>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Buat kelompok seperti Kerja, Kuliah, atau Pribadi. Tugas dari kategori yang dihapus akan tetap tersimpan sebagai belum dikelompokkan.</p>

      <ul className="mt-3 grid gap-2">
        {categories.length === 0 ? (
          <li className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">Belum ada kategori.</li>
        ) : (
          categories.map((c) => (
            <CategoryRow key={c.id} category={c} pending={pending} confirming={confirmDelete === c.id}
              onAskDelete={() => setConfirmDelete(c.id)} onCancelDelete={() => setConfirmDelete(null)}
              onDelete={() => {
                startTransition(async () => {
                  const res = await deleteCategory({ id: c.id });
                  if (res.status === "error") toast.error(res.message); else toast.success(res.message);
                  setConfirmDelete(null);
                });
              }} />
          ))
        )}
      </ul>

      <AddCategory disabled={pending} />
    </div>
  );
}

function CategoryRow({
  category, pending, confirming, onAskDelete, onCancelDelete, onDelete,
}: {
  category: Category; pending: boolean; confirming: boolean;
  onAskDelete: () => void; onCancelDelete: () => void; onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: category.name, color: category.color, icon: category.icon ?? "" },
  });

  const onSave = handleSubmit((values) => {
    startTransition(async () => {
      const res = await updateCategory({ id: category.id, ...values });
      if (res.status === "error") toast.error(res.message);
      else { setEditing(false); reset(values); toast.success("Kategori disimpan."); }
    });
  });

  if (editing) {
    return (
      <li className="rounded-lg border border-border bg-canvas/40 p-2">
        <form onSubmit={onSave} className="grid gap-2" noValidate>
          <div className="flex items-center gap-2">
            <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLOR_VAR[category.color] }} aria-hidden />
            <Input aria-label="Nama kategori" aria-invalid={Boolean(errors.name)} {...register("name")} />
          </div>
          {errors.name ? <p className="text-xs text-danger">{errors.name.message}</p> : null}
          <ColorPicker name="color" register={register} />
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" disabled={isPending}><Check className="h-4 w-4" /> Simpan</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}><X className="h-4 w-4" /> Batal</Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-2 rounded-lg border border-border/60 px-2 py-1.5">
      <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLOR_VAR[category.color] }} aria-hidden />
      <span className="flex-1 text-sm text-ink">{category.name}</span>
      {confirming ? (
        <span className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground">Hapus?</span>
          <Button type="button" size="sm" variant="danger" disabled={pending} onClick={onDelete}>Hapus</Button>
          <Button type="button" size="sm" variant="outline" onClick={onCancelDelete}>Batal</Button>
        </span>
      ) : (
        <span className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 focus-within:opacity-100">
          <IconTooltip label="Ubah kategori"><Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Ubah kategori" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /></Button></IconTooltip>
          <IconTooltip label="Hapus kategori"><Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-danger" aria-label="Hapus kategori" disabled={pending} onClick={onAskDelete}><Trash2 className="h-4 w-4" /></Button></IconTooltip>
        </span>
      )}
    </li>
  );
}

function AddCategory({ disabled }: { disabled: boolean }) {
  const [isPending, startTransition] = useTransition();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: "", color: "olive-leaf", icon: "" },
  });

  const onAdd = handleSubmit((values) => {
    startTransition(async () => {
      const res = await createCategory(values);
      if (res.status === "error") toast.error(res.message);
      else { reset({ name: "", color: "olive-leaf", icon: "" }); toast.success("Kategori dibuat."); }
    });
  });

  return (
    <form onSubmit={onAdd} className="mt-3 grid gap-2 border-t border-border pt-3" noValidate>
      <div className="flex items-center gap-2">
        <Input placeholder="Nama kategori baru" aria-label="Nama kategori baru" aria-invalid={Boolean(errors.name)} disabled={disabled || isPending} {...register("name")} />
        <IconTooltip label="Tambah kategori"><Button type="submit" variant="secondary" disabled={disabled || isPending} aria-label="Tambah kategori"><Plus className="h-4 w-4" /></Button></IconTooltip>
      </div>
      {errors.name ? <p className="text-xs text-danger">{errors.name.message}</p> : null}
      <ColorPicker name="color" register={register} />
    </form>
  );
}

type RegisterFn = ReturnType<typeof useForm<CategoryFormValues>>["register"];

function ColorPicker({ name, register }: { name: "color"; register: RegisterFn }) {
  return (
    <fieldset className="flex flex-wrap items-center gap-1.5">
      <legend className="sr-only">Warna kategori</legend>
      {CATEGORY_COLORS.map((color) => (
        <label key={color} className="cursor-pointer" title={CATEGORY_LABEL[color]}>
          <input type="radio" value={color} className="peer sr-only" {...register(name)} />
          <span
            className="block h-6 w-6 rounded-full border-2 border-transparent ring-offset-canvas peer-checked:border-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
            style={{ backgroundColor: CATEGORY_COLOR_VAR[color] }}
          >
            <span className="sr-only">{CATEGORY_LABEL[color]}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
