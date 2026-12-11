"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePurchaseOrdersAddStage } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import { invalidatePo } from "@/lib/query-keys";
import { DecimalInput } from "./decimal-input";

/** Rencana tahap produksi pada PO Induk (FR-PO-04). Satu nomor tahap per PO Induk. */
export function PoStageDialog({ poId, nextNo, onClose }: { poId: string; nextNo: number; onClose: () => void }) {
  const qc = useQueryClient();
  const add = usePurchaseOrdersAddStage();
  const [no, setNo] = useState(String(nextNo));
  const [qty, setQty] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await add.mutateAsync({ id: poId, data: { stageNo: Number(no), plannedQty: qty, plannedDate: date || undefined } });
      await invalidatePo(qc);
      toast.success("Tahap ditambahkan");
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
            <DialogTitle>Tambah tahap produksi</DialogTitle>
            <DialogDescription>Setiap tahap nantinya dibuatkan PO Parsial. Total qty PO Parsial tidak boleh melebihi komitmen PO Induk.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="s-no">Nomor tahap *</Label><Input id="s-no" required inputMode="numeric" value={no} onChange={(e) => setNo(e.target.value.replace(/\D/g, ""))} /></div>
            <div className="space-y-1.5"><Label htmlFor="s-qty">Rencana qty *</Label><DecimalInput id="s-qty" required maxFraction={3} value={qty} onChange={setQty} /></div>
            <div className="col-span-2 space-y-1.5"><Label htmlFor="s-date">Rencana tanggal</Label><Input id="s-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          </div>
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={add.isPending || !no || !qty}>{add.isPending ? "Menyimpan…" : "Tambah tahap"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
