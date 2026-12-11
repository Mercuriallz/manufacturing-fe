"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/fetcher";
import type { AvailableTransitionsDto } from "@/lib/api/generated/model";
import { labelAction } from "@/lib/format/status";
import { BlockedReasons, ReasonList } from "./blocked-reasons";

interface Props {
  /** Hasil `GET /:id/available-transitions` (tidak pernah dihitung di UI: aturan emas #1). */
  data?: AvailableTransitionsDto;
  isLoading?: boolean;
  /** Menjalankan `POST /:id/transitions`. Melempar ApiError bila ditolak. */
  onRun: (action: string, note?: string) => Promise<unknown>;
  /** Teks tombol khusus untuk layar ini (mis. `reject` = "Tolak" pada pembayaran). */
  labels?: Record<string, string>;
}

/**
 * Tombol aksi dari backend. Yang diblokir guard tetap tampil, bertanda nonaktif, dengan alasannya di popover.
 * Aksi dikonfirmasi lewat AlertDialog dengan catatan opsional; 422 setelah submit ditampilkan dengan BlockedReasons.
 * Tanpa optimistic update: menunggu respons server.
 */
export function TransitionActions({ data, isLoading, onRun, labels }: Props) {
  const label = (a: string) => labels?.[a] ?? labelAction(a);
  const [pending, setPending] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (isLoading) return <Skeleton className="h-8 w-40" />;
  const items = data?.transitions ?? [];
  if (!items.length) return null;

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      await onRun(pending, note.trim() || undefined);
      toast.success(`${label(pending)}: berhasil`);
      setPending(null);
      setNote("");
    } catch (e) {
      setError(e);
      if (!(e instanceof ApiError && e.status === 422)) toast.error(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Aksi status">
        {items.map((t) =>
          t.allowed ? (
            <Button key={t.action} size="sm" variant={t.action === "cancel" || t.action === "reject" ? "outline" : "default"}
              onClick={() => { setError(null); setPending(t.action); }}>
              {label(t.action)}
            </Button>
          ) : (
            <Popover key={t.action}>
              <PopoverTrigger render={<Button size="sm" variant="outline" aria-disabled className="opacity-60" />}>
                {label(t.action)}
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <p className="mb-2 text-sm font-medium">Belum dapat dilakukan</p>
                <ReasonList reasons={t.reasons} />
              </PopoverContent>
            </Popover>
          ),
        )}
      </div>

      <AlertDialog open={pending !== null} onOpenChange={(o) => !o && !busy && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending ? label(pending) : ""}?</AlertDialogTitle>
            <AlertDialogDescription>Perubahan status tercatat di riwayat dan tidak dapat dibatalkan dari layar ini.</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea placeholder="Catatan (opsional)" value={note} onChange={(e) => setNote(e.target.value)} className="text-base md:text-sm" />
          {error ? <BlockedReasons error={error} /> : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <Button onClick={confirm} disabled={busy}>{busy ? "Memproses…" : "Ya, lanjutkan"}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
