"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProductsList } from "@/lib/api/generated/endpoints/products/products";
import { usePurchaseOrdersAddItem, usePurchaseOrdersUpdateItem } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { PoDetailDtoPurchaseOrderItemsByPoItem } from "@/lib/api/generated/model";
import { invalidatePo } from "@/lib/query-keys";
import { DecimalInput, decimalOrUndefined } from "./decimal-input";

const SELECT = "h-9 w-full rounded-md border bg-background px-3 text-sm";

/** Tambah atau ubah item PO. Subtotal dan total PO dihitung backend; toleransi kosong = default konfigurasi. */
export function PoItemDialog({ poId, item, onClose }: { poId: string; item?: PoDetailDtoPurchaseOrderItemsByPoItem; onClose: () => void }) {
  const qc = useQueryClient();
  const add = usePurchaseOrdersAddItem();
  const edit = usePurchaseOrdersUpdateItem();
  const products = useProductsList({ pageSize: 100 }, { query: { enabled: !item } });
  const [productId, setProductId] = useState(item?.productId ?? "");
  const [qty, setQty] = useState(item?.qtyOrdered ?? "");
  const [uom, setUom] = useState(item?.uom ?? "pcs");
  const [price, setPrice] = useState(item?.unitPrice ?? "");
  const [tol, setTol] = useState("");
  const [prodDate, setProdDate] = useState(item?.plannedProductionDate ?? "");
  const [delDate, setDelDate] = useState(item?.plannedDeliveryDate ?? "");
  const [error, setError] = useState<unknown>(null);
  const busy = add.isPending || edit.isPending;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const body = {
      qtyOrdered: qty,
      uom: uom.trim(),
      unitPrice: decimalOrUndefined(price),
      tolerancePct: decimalOrUndefined(tol),
      plannedProductionDate: prodDate || undefined,
      plannedDeliveryDate: delDate || undefined,
    };
    try {
      if (item) await edit.mutateAsync({ id: poId, itemId: item.id, data: body });
      else await add.mutateAsync({ id: poId, data: { productId, ...body } });
      await invalidatePo(qc);
      toast.success(item ? "Item diperbarui" : "Item ditambahkan");
      onClose();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{item ? `Ubah item · ${item.product.name}` : "Tambah item produk"}</DialogTitle>
            <DialogDescription>Subtotal dihitung sistem dari qty × harga satuan.</DialogDescription>
          </DialogHeader>
          {!item && (
            <div className="space-y-1.5">
              <Label htmlFor="i-prod">Produk *</Label>
              <select id="i-prod" required className={SELECT} value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">{products.isPending ? "Memuat…" : "Pilih produk"}</option>
                {(products.data?.data.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="i-qty">Qty *</Label><DecimalInput id="i-qty" required maxFraction={3} value={qty} onChange={setQty} /></div>
            <div className="space-y-1.5"><Label htmlFor="i-uom">Satuan *</Label><Input id="i-uom" required value={uom} onChange={(e) => setUom(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="i-price">Harga satuan (Rp)</Label><DecimalInput id="i-price" value={price} onChange={setPrice} /></div>
            <div className="space-y-1.5"><Label htmlFor="i-tol">Toleransi qty (%)</Label><DecimalInput id="i-tol" value={tol} onChange={setTol} placeholder="Default sistem" /></div>
            <div className="space-y-1.5"><Label htmlFor="i-pd">Rencana produksi</Label><Input id="i-pd" type="date" value={prodDate} onChange={(e) => setProdDate(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="i-dd">Rencana serah</Label><Input id="i-dd" type="date" value={delDate} onChange={(e) => setDelDate(e.target.value)} /></div>
          </div>
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={busy || !qty || (!item && !productId)}>{busy ? "Menyimpan…" : "Simpan item"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
