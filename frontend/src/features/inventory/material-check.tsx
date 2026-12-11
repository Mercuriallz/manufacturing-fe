"use client";

import Link from "next/link";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SELECT } from "@/features/master/form-dialog";
import {
  useMaterialCheckCheck, usePackagingItemsList, useProductBomGet, useProductBomReplace, useRawMaterialsList,
} from "@/lib/api/generated/endpoints/inventory/inventory";
import type { ReceiveStockDtoItemType } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatQty } from "@/lib/format";
import { materialStatus } from "@/lib/format/status";
import { invalidateInventory } from "@/lib/query-keys";
import { PurchaseRequestDialog, QTY } from "./dialogs";
import { useRouter } from "next/navigation";

/** Kebutuhan bahan/kemasan vs stok untuk satu item PO (FR-IN-05). Semua angka dan status dihitung backend. */
export function MaterialCheckPanel({ poItemId }: { poItemId: string }) {
  const router = useRouter();
  const q = useMaterialCheckCheck(poItemId);
  const [pr, setPr] = useState(false);
  if (q.isPending) return <PageSkeleton rows={2} />;
  const m = q.data?.data;
  if (q.isError || !m) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">Kesiapan bahan <StatusBadge meta={materialStatus[m.status]} /></p>
        {m.suggestedPurchaseRequest && (
          <Can I="create" a="PurchaseRequest"><Button size="sm" onClick={() => setPr(true)}>Usulkan Purchase Request</Button></Can>
        )}
      </div>
      {pr && m.suggestedPurchaseRequest && (
        <PurchaseRequestDialog preset={m.suggestedPurchaseRequest} onClose={() => setPr(false)} onCreated={(id) => router.push(`/persediaan/purchase-request/${id}`)} />
      )}
      {m.status === "bom_belum_ada" ? (
        <p className="text-sm text-muted-foreground">Produk ini belum punya BOM, jadi kebutuhan belum dapat dihitung. Isi BOM di tab BOM pada halaman <Link className="underline" href={`/produk/${m.product.id}`}>produk</Link>.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-xs">
            <thead className="text-muted-foreground"><tr><th className="py-1 pr-3 font-medium">Bahan / kemasan</th><th className="pr-3 font-medium">Butuh</th><th className="pr-3 font-medium">Teralokasi</th><th className="pr-3 font-medium">Bebas</th><th className="pr-3 font-medium">Karantina</th><th className="pr-3 font-medium">Dipesan</th><th className="pr-3 font-medium">Kurang</th><th className="font-medium">Status</th></tr></thead>
            <tbody>
              {m.lines.map((l) => (
                <tr key={`${l.itemType}-${l.itemId}`} className="border-t">
                  <td className="py-1.5 pr-3 text-sm font-medium">{l.item.code} · {l.item.name}</td>
                  <td className="pr-3 tabular-nums">{formatQty(l.required, l.item.uom)}</td>
                  <td className="pr-3 tabular-nums">{formatQty(l.allocatedToItem, l.item.uom)}</td>
                  <td className="pr-3 tabular-nums">{formatQty(l.freeAvailable, l.item.uom)}</td>
                  <td className="pr-3 tabular-nums">{formatQty(l.quarantine, l.item.uom)}</td>
                  <td className="pr-3 tabular-nums">{formatQty(l.onOrder, l.item.uom)}</td>
                  <td className="pr-3 tabular-nums">{formatQty(l.shortage, l.item.uom)}</td>
                  <td><StatusBadge meta={materialStatus[l.status]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Tombol buka/tutup panel di baris item PO; data baru diminta saat dibuka. */
export function MaterialCheckToggle({ poItemId }: { poItemId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Can I="read" a="InventoryBatch">
      <div className="basis-full space-y-2">
        <Button size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "Tutup kesiapan bahan" : "Cek kesiapan bahan"}</Button>
        {open && <MaterialCheckPanel poItemId={poItemId} />}
      </div>
    </Can>
  );
}

interface BomRow { itemType: ReceiveStockDtoItemType; itemId: string; qtyPerUnit: string }

/** BOM produk: jumlah bahan/kemasan per 1 unit produk. Disimpan sebagai daftar lengkap. */
export function BomEditor({ productId }: { productId: string }) {
  const qc = useQueryClient();
  const bom = useProductBomGet(productId);
  const save = useProductBomReplace();
  const raw = useRawMaterialsList({ pageSize: 100 });
  const pack = usePackagingItemsList({ pageSize: 100 });
  const [rows, setRows] = useState<BomRow[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  if (bom.isPending) return <PageSkeleton rows={2} />;
  const lines = bom.data?.data.lines;
  if (bom.isError || !lines) return <ErrorState error={bom.error} onRetry={() => bom.refetch()} />;
  const rawItems = raw.data?.data.data ?? [];
  const packItems = pack.data?.data.data ?? [];
  const optionsOf = (t: ReceiveStockDtoItemType) => (t === "raw_material" ? rawItems : packItems);
  const uomOf = (r: BomRow) => (r.itemType === "packaging" ? "pcs" : rawItems.find((i) => i.id === r.itemId)?.uom ?? "");
  const set = (i: number, patch: Partial<BomRow>) => setRows((rs) => (rs ?? []).map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function submit() {
    setError(null);
    try {
      await save.mutateAsync({ id: productId, data: { lines: (rows ?? []).map((r) => ({ itemType: r.itemType, itemId: r.itemId, qtyPerUnit: r.qtyPerUnit.trim(), uom: uomOf(r) })) } });
      await invalidateInventory(qc);
      setRows(null);
      toast.success("BOM disimpan.");
    } catch (e) {
      setError(e);
    }
  }
  if (!rows)
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Jumlah bahan baku dan kemasan untuk 1 unit produk. Dipakai untuk menghitung kebutuhan tiap PO.</p>
        {lines.length === 0 ? <p className="text-sm">Belum ada BOM.</p> : (
          <ul className="space-y-2">
            {lines.map((l) => <li key={l.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm"><span className="font-medium">{l.item.code} · {l.item.name}</span><span className="tabular-nums">{formatQty(l.qtyPerUnit, l.uom)} / unit</span></li>)}
          </ul>
        )}
        <Can I="update" a="ProductBom">
          <Button size="sm" variant="outline" onClick={() => setRows(lines.map((l) => ({ itemType: l.itemType, itemId: l.itemId, qtyPerUnit: l.qtyPerUnit })))}>{lines.length ? "Ubah BOM" : "Isi BOM"}</Button>
        </Can>
      </div>
    );
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[7rem_1fr_7rem_auto] items-center gap-2">
          <select aria-label="Jenis" className={SELECT} value={r.itemType} onChange={(e) => set(i, { itemType: e.target.value as ReceiveStockDtoItemType, itemId: "" })}><option value="raw_material">Bahan</option><option value="packaging">Kemasan</option></select>
          <select aria-label="Item" className={SELECT} value={r.itemId} onChange={(e) => set(i, { itemId: e.target.value })}><option value="">Pilih item</option>{optionsOf(r.itemType).map((o) => <option key={o.id} value={o.id}>{o.code} · {o.name}</option>)}</select>
          <Input aria-label="Qty per unit" inputMode="decimal" pattern={QTY} placeholder={`qty/${uomOf(r) || "unit"}`} value={r.qtyPerUnit} onChange={(e) => set(i, { qtyPerUnit: e.target.value.replace(",", ".") })} />
          <button type="button" aria-label="Hapus baris" className="px-2 text-muted-foreground hover:text-foreground" onClick={() => setRows((rs) => (rs ?? []).filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" className="text-sm underline underline-offset-2" onClick={() => setRows((rs) => [...(rs ?? []), { itemType: "raw_material", itemId: "", qtyPerUnit: "" }])}>+ Tambah baris</button>
      {error != null && <BlockedReasons error={error} />}
      <div className="flex gap-2"><Button size="sm" disabled={save.isPending} onClick={submit}>{save.isPending ? "Menyimpan…" : "Simpan BOM"}</Button><Button size="sm" variant="outline" onClick={() => { setRows(null); setError(null); }}>Batal</Button></div>
    </div>
  );
}
