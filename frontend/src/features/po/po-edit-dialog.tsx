"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePurchaseOrdersUpdate } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { PoDetailDto } from "@/lib/api/generated/model";
import { invalidatePo } from "@/lib/query-keys";
import { DecimalInput, decimalOrUndefined } from "./decimal-input";

/** Ubah data PO. Tanggal TTD klien adalah tanggal peristiwa (bukan hari ini); status tidak diubah dari sini. */
export function PoEditDialog({ po, onClose }: { po: PoDetailDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = usePurchaseOrdersUpdate();
  const valueOnly = po.poType === "bpom" || po.poType === "desain";
  /** Setelah disetujui, backend hanya menerima tanggal TTD klien (PO_LOCKED); kolom lain dikunci dan tidak dikirim. */
  const locked = po.status === "menunggu_ttd_klien";
  const [terms, setTerms] = useState(po.paymentTerms ?? "");
  const [deposit, setDeposit] = useState(po.depositPct ?? "");
  const [dp, setDp] = useState(po.dpPct ?? "");
  const [total, setTotal] = useState(po.totalValue ?? "");
  const [signed, setSigned] = useState(po.clientSignedDate ?? "");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await update.mutateAsync({
        id: po.id,
        data: locked ? { clientSignedDate: signed || null } : {
          paymentTerms: terms.trim() || null,
          depositPct: po.poType === "induk" ? decimalOrUndefined(deposit) ?? null : undefined,
          dpPct: po.poType === "sekaligus" || po.poType === "parsial" ? decimalOrUndefined(dp) ?? null : undefined,
          totalValue: valueOnly ? decimalOrUndefined(total) : undefined,
          clientSignedDate: signed || null,
        },
      });
      await invalidatePo(qc);
      toast.success("PO diperbarui");
      onClose();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Ubah {po.poNo}</DialogTitle>
            <DialogDescription>{locked ? "PO sudah disetujui: hanya tanggal TTD klien yang dapat diisi." : "Status PO berubah lewat tombol aksi, bukan dari form ini."}</DialogDescription>
          </DialogHeader>
          {!locked && valueOnly && <div className="space-y-1.5"><Label htmlFor="e-total">Nilai total (Rp)</Label><DecimalInput id="e-total" value={total} onChange={setTotal} /></div>}
          {!locked && po.poType === "induk" && <div className="space-y-1.5"><Label htmlFor="e-dep">Deposit (%)</Label><DecimalInput id="e-dep" value={deposit} onChange={setDeposit} /></div>}
          {!locked && (po.poType === "sekaligus" || po.poType === "parsial") && <div className="space-y-1.5"><Label htmlFor="e-dp">Uang muka / DP (%)</Label><DecimalInput id="e-dp" value={dp} onChange={setDp} /></div>}
          {!locked && <div className="space-y-1.5"><Label htmlFor="e-terms">Termin pembayaran</Label><Textarea id="e-terms" rows={2} value={terms} onChange={(e) => setTerms(e.target.value)} /></div>}
          <div className="space-y-1.5">
            <Label htmlFor="e-signed">Tanggal TTD klien</Label>
            <Input id="e-signed" type="date" value={signed} onChange={(e) => setSigned(e.target.value)} />
            <p className="text-xs text-muted-foreground">Isi dengan tanggal klien menandatangani PO, bukan tanggal hari ini. Dokumen PO bertanda tangan diunggah di tab Dokumen.</p>
          </div>
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={update.isPending}>{update.isPending ? "Menyimpan…" : "Simpan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
