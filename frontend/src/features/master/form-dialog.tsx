"use client";

import { useState } from "react";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const SELECT = "h-9 w-full rounded-md border bg-background px-3 text-sm";

/** Ambil nilai teks dari FormData; kosong menjadi undefined (backend tidak menerima null untuk kolom ini). */
export const opt = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim() || undefined;

/**
 * Kerangka dialog form: menangani submit, status menyimpan, dan menampilkan alasan penolakan backend (BlockedReasons).
 * `onSubmit` melempar error bila gagal; dialog baru ditutup bila sukses.
 */
export function FormDialog({ title, description, submitLabel = "Simpan", onClose, onSubmit, children, disabled, wide }: {
  title: string; wide?: boolean; description?: string; submitLabel?: string; onClose: () => void; disabled?: boolean;
  onSubmit: (fd: FormData) => Promise<void>; children: React.ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    setPending(true);
    try {
      await onSubmit(fd);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={wide ? "sm:max-w-2xl" : undefined}>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={pending || disabled}>{pending ? "Menyimpan…" : submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
