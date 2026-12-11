"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog, SELECT, opt } from "@/features/master/form-dialog";
import {
  useAllocationsCreate, useMaterialCheckTargets, useLocationsCreate, useLocationsList, useLotsReceive, usePackagingItemsCreate,
  usePurchaseRequestsCreate, useRawMaterialsCreate, useRawMaterialsList, usePackagingItemsList,
  useStockOpnamesCreate, useSuppliersCreate, useSuppliersList, useTransactionsCreate,
} from "@/lib/api/generated/endpoints/inventory/inventory";
import { useClientsList } from "@/lib/api/generated/endpoints/clients/clients";
import { useProductsList } from "@/lib/api/generated/endpoints/products/products";
import type { CreateTransactionDtoTxnType, InventoryLotDto, ReceiveStockDtoItemType } from "@/lib/api/generated/model";
import { txnTypeLabel } from "@/lib/format/status";
import { invalidateInventory } from "@/lib/query-keys";

export const QTY = "^\\d{1,15}(\\.\\d{1,3})?$";
const QTY_TITLE = "Angka, maksimal 3 desimal";
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

export function useItemOptions(type: ReceiveStockDtoItemType) {
  const raw = useRawMaterialsList({ pageSize: 100 }, { query: { enabled: type === "raw_material" } });
  const pack = usePackagingItemsList({ pageSize: 100 }, { query: { enabled: type === "packaging" } });
  return (type === "raw_material" ? raw.data?.data.data : pack.data?.data.data) ?? [];
}

export function SupplierDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const create = useSuppliersCreate();
  return (
    <FormDialog title="Tambah pemasok" onClose={onClose} onSubmit={async (fd) => {
      await create.mutateAsync({ data: { name: String(fd.get("name")).trim(), contact: opt(fd, "contact") } });
      await invalidateInventory(qc);
      toast.success("Pemasok ditambahkan.");
    }}>
      <div className="space-y-1.5"><Label htmlFor="sp-name">Nama pemasok</Label><Input id="sp-name" name="name" required maxLength={200} /></div>
      <div className="space-y-1.5"><Label htmlFor="sp-contact">Kontak</Label><Input id="sp-contact" name="contact" maxLength={500} /></div>
    </FormDialog>
  );
}

export function LocationDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const create = useLocationsCreate();
  return (
    <FormDialog title="Tambah lokasi penyimpanan" onClose={onClose} onSubmit={async (fd) => {
      await create.mutateAsync({ data: { code: String(fd.get("code")).trim(), name: String(fd.get("name")).trim() } });
      await invalidateInventory(qc);
      toast.success("Lokasi ditambahkan.");
    }}>
      <div className="space-y-1.5"><Label htmlFor="lc-code">Kode</Label><Input id="lc-code" name="code" required maxLength={32} /></div>
      <div className="space-y-1.5"><Label htmlFor="lc-name">Nama</Label><Input id="lc-name" name="name" required maxLength={200} /></div>
    </FormDialog>
  );
}

/** Master bahan baku atau kemasan. Kemasan khusus klien wajib klien + produk (dijaga backend). */
export function ItemDialog({ kind, onClose }: { kind: "raw_material" | "packaging"; onClose: () => void }) {
  const qc = useQueryClient();
  const createRaw = useRawMaterialsCreate();
  const createPack = usePackagingItemsCreate();
  const suppliers = useSuppliersList({ pageSize: 100 });
  const clients = useClientsList({ pageSize: 100 });
  const [special, setSpecial] = useState(false);
  const [clientId, setClientId] = useState("");
  const products = useProductsList({ clientId: clientId || undefined, pageSize: 100 }, { query: { enabled: special && !!clientId } });
  return (
    <FormDialog title={kind === "raw_material" ? "Tambah bahan baku" : "Tambah kemasan"} onClose={onClose} onSubmit={async (fd) => {
      const base = { code: String(fd.get("code")).trim(), name: String(fd.get("name")).trim(), minStock: opt(fd, "minStock") };
      if (kind === "raw_material") {
        await createRaw.mutateAsync({ data: { ...base, uom: String(fd.get("uom")).trim(), category: opt(fd, "category"), defaultSupplierId: opt(fd, "supplierId") } });
      } else {
        await createPack.mutateAsync({ data: { ...base, packagingType: opt(fd, "type"), size: opt(fd, "size"), supplierId: opt(fd, "supplierId"), isClientSpecific: special, clientId: special ? clientId || undefined : undefined, productId: special ? opt(fd, "productId") : undefined } });
      }
      await invalidateInventory(qc);
      toast.success("Item ditambahkan.");
    }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="it-code">Kode</Label><Input id="it-code" name="code" required maxLength={64} /></div>
        <div className="space-y-1.5"><Label htmlFor="it-name">Nama</Label><Input id="it-name" name="name" required maxLength={200} /></div>
        {kind === "raw_material" ? (
          <>
            <div className="space-y-1.5"><Label htmlFor="it-uom">Satuan</Label><Input id="it-uom" name="uom" required maxLength={32} placeholder="kg" /></div>
            <div className="space-y-1.5"><Label htmlFor="it-cat">Kategori</Label><Input id="it-cat" name="category" maxLength={100} /></div>
          </>
        ) : (
          <>
            <div className="space-y-1.5"><Label htmlFor="it-type">Jenis kemasan</Label><Input id="it-type" name="type" maxLength={100} placeholder="botol, dus, …" /></div>
            <div className="space-y-1.5"><Label htmlFor="it-size">Ukuran</Label><Input id="it-size" name="size" maxLength={100} /></div>
          </>
        )}
        <div className="space-y-1.5"><Label htmlFor="it-sup">Pemasok</Label>
          <select id="it-sup" name="supplierId" className={SELECT} defaultValue=""><option value="">–</option>{(suppliers.data?.data.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        </div>
        <div className="space-y-1.5"><Label htmlFor="it-min">Stok minimum</Label><Input id="it-min" name="minStock" inputMode="decimal" pattern={QTY} title={QTY_TITLE} /></div>
      </div>
      {kind === "packaging" && (
        <div className="space-y-3 rounded-lg border p-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={special} onChange={(e) => setSpecial(e.target.checked)} /> Kemasan khusus klien</label>
          {special && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="it-client">Klien</Label>
                <select id="it-client" className={SELECT} value={clientId} onChange={(e) => setClientId(e.target.value)} required><option value="">Pilih klien</option>{(clients.data?.data.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}</select>
              </div>
              <div className="space-y-1.5"><Label htmlFor="it-prod">Produk</Label>
                <select id="it-prod" name="productId" className={SELECT} required defaultValue=""><option value="">Pilih produk</option>{(products.data?.data.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              </div>
            </div>
          )}
        </div>
      )}
    </FormDialog>
  );
}

/** Penerimaan barang: lot baru berstatus karantina sampai dinyatakan lulus mutu. */
export function ReceiveLotDialog({ onClose, onCreated, presetType, presetItemId }: { onClose: () => void; onCreated?: (id: string) => void; presetType?: ReceiveStockDtoItemType; presetItemId?: string }) {
  const qc = useQueryClient();
  const receive = useLotsReceive();
  const [type, setType] = useState<ReceiveStockDtoItemType>(presetType ?? "raw_material");
  const items = useItemOptions(type);
  const locations = useLocationsList({ pageSize: 100 });
  return (
    <FormDialog title="Terima barang" description="Lot baru masuk berstatus karantina. Luluskan mutu dulu sebelum dipakai atau dialokasikan." submitLabel="Catat penerimaan" onClose={onClose}
      onSubmit={async (fd) => {
        const res = await receive.mutateAsync({ data: {
          itemType: type, itemId: String(fd.get("itemId")), supplierLotNo: opt(fd, "lotNo"), receivedDate: String(fd.get("received")),
          expiryDate: opt(fd, "expiry"), locationId: opt(fd, "locationId"), qty: String(fd.get("qty")).trim(), notes: opt(fd, "notes"),
        } });
        await invalidateInventory(qc);
        toast.success("Penerimaan dicatat.");
        onCreated?.(res.data.id);
      }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="rc-type">Jenis</Label>
          <select id="rc-type" className={SELECT} value={type} disabled={!!presetType} onChange={(e) => setType(e.target.value as ReceiveStockDtoItemType)}><option value="raw_material">Bahan baku</option><option value="packaging">Kemasan</option></select>
        </div>
        <div className="space-y-1.5"><Label htmlFor="rc-item">Item</Label>
          <select id="rc-item" name="itemId" className={SELECT} required defaultValue={presetItemId ?? ""}><option value="">Pilih item</option>{items.map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}</select>
        </div>
        <div className="space-y-1.5"><Label htmlFor="rc-lot">Nomor lot pemasok</Label><Input id="rc-lot" name="lotNo" maxLength={100} /></div>
        <div className="space-y-1.5"><Label htmlFor="rc-qty">Qty diterima</Label><Input id="rc-qty" name="qty" required inputMode="decimal" pattern={QTY} title={QTY_TITLE} /></div>
        <div className="space-y-1.5"><Label htmlFor="rc-date">Tanggal terima</Label><Input id="rc-date" name="received" type="date" required defaultValue={today()} max={today()} /></div>
        <div className="space-y-1.5"><Label htmlFor="rc-exp">Tanggal kedaluwarsa</Label><Input id="rc-exp" name="expiry" type="date" /></div>
        <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="rc-loc">Lokasi</Label>
          <select id="rc-loc" name="locationId" className={SELECT} defaultValue=""><option value="">–</option>{(locations.data?.data.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}</select>
        </div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="rc-notes">Catatan</Label><Textarea id="rc-notes" name="notes" rows={2} /></div>
    </FormDialog>
  );
}

const TXN_TYPES: CreateTransactionDtoTxnType[] = ["keluar", "pakai", "rusak", "retur", "penyesuaian", "pindah", "masuk", "kedaluwarsa"];

/** Transaksi stok: satu-satunya jalur mengubah saldo (BR-17). Aturan per jenis ditegakkan backend. */
export function TransactionDialog({ lot, onClose }: { lot: InventoryLotDto; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useTransactionsCreate();
  const locations = useLocationsList({ pageSize: 100 });
  const [type, setType] = useState<CreateTransactionDtoTxnType>("keluar");
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  return (
    <FormDialog title={`Transaksi stok · ${lot.item.code}`} description={`Saldo fisik ${lot.qtyOnHand} ${lot.item.uom}, tersedia ${lot.qtyAvailable}.`} submitLabel="Catat transaksi" onClose={onClose}
      onSubmit={async (fd) => {
        const raw = String(fd.get("qty")).trim();
        await create.mutateAsync({ data: {
          inventoryBatchId: lot.id, txnType: type, qty: type === "pindah" ? "1" : raw, // pindah tidak mengubah saldo; backend hanya menolak qty 0
          poId: type === "pakai" ? opt(fd, "poId") : undefined, productionBatchId: type === "pakai" ? opt(fd, "batchId") : undefined,
          toLocationId: type === "pindah" ? opt(fd, "toLocationId") : undefined, evidenceDocId: evidenceId ?? undefined, notes: opt(fd, "notes"),
        } });
        await invalidateInventory(qc);
        toast.success("Transaksi dicatat.");
      }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="tx-type">Jenis transaksi</Label>
          <select id="tx-type" className={SELECT} value={type} onChange={(e) => setType(e.target.value as CreateTransactionDtoTxnType)}>
            {TXN_TYPES.map((t) => <option key={t} value={t}>{txnTypeLabel[t]}</option>)}
          </select>
        </div>
        {type !== "pindah" && (
          <div className="space-y-1.5"><Label htmlFor="tx-qty">Qty ({lot.item.uom}){type === "penyesuaian" ? " — boleh negatif" : ""}</Label>
            <Input id="tx-qty" name="qty" required inputMode="decimal" pattern={type === "penyesuaian" ? "^-?\\d{1,15}(\\.\\d{1,3})?$" : QTY} title={QTY_TITLE} />
          </div>
        )}
        {type === "pakai" && (
          <>
            <div className="space-y-1.5"><Label htmlFor="tx-batch">ID Batch produksi</Label><Input id="tx-batch" name="batchId" inputMode="numeric" pattern="^\d+$" /></div>
            <div className="space-y-1.5"><Label htmlFor="tx-po">ID PO (bila tanpa Batch)</Label><Input id="tx-po" name="poId" inputMode="numeric" pattern="^\d+$" /></div>
          </>
        )}
        {type === "pindah" && (
          <div className="space-y-1.5"><Label htmlFor="tx-loc">Lokasi tujuan</Label>
            <select id="tx-loc" name="toLocationId" className={SELECT} required defaultValue=""><option value="">Pilih lokasi</option>{(locations.data?.data.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}</select>
          </div>
        )}
      </div>
      <div className="space-y-1.5"><Label htmlFor="tx-notes">Catatan{type === "penyesuaian" ? " (alasan, wajib)" : ""}</Label><Textarea id="tx-notes" name="notes" rows={2} required={type === "penyesuaian"} /></div>
      {type === "penyesuaian" && (
        <div className="flex items-center gap-3">
          <EvidenceUploader link={{ entityType: "inventory_batches", entityId: lot.id }} docType="bukti_penyesuaian_stok" docCategory="operasional" label={evidenceId ? "Ganti bukti" : "Unggah bukti"} onUploaded={(d) => setEvidenceId(d.id)} />
          <span className="text-xs text-muted-foreground">{evidenceId ? "Bukti terunggah." : "Bukti wajib untuk penyesuaian."}</span>
        </div>
      )}
    </FormDialog>
  );
}

/** Alokasi lot ke item PO. Hanya lot lulus mutu dan belum kedaluwarsa (dijaga backend). */
export function AllocationDialog({ lot, onClose }: { lot: InventoryLotDto; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useAllocationsCreate();
  const targets = useMaterialCheckTargets({ inventoryBatchId: lot.id });
  const items = targets.data?.data.items ?? [];
  const [poItemId, setPoItemId] = useState("");
  const [qty, setQty] = useState("");
  const pick = (id: string) => {
    setPoItemId(id);
    const t = items.find((i) => i.poItemId === id);
    if (!t) return;
    // Isi awal: sisa kebutuhan, dibatasi stok tersedia lot. Boleh diubah.
    const rem = Number(t.remaining);
    const avail = Number(lot.qtyAvailable);
    setQty(String(Math.max(0, Math.min(rem, avail))));
  };
  return (
    <FormDialog title="Alokasikan ke PO" description={`Tersedia ${lot.qtyAvailable} ${lot.item.uom}. Alokasi mengurangi stok tersedia, bukan stok fisik.`} submitLabel="Alokasikan" onClose={onClose}
      onSubmit={async () => {
        await create.mutateAsync({ data: { inventoryBatchId: lot.id, poItemId, qty: qty.trim() } });
        await invalidateInventory(qc);
        toast.success("Alokasi dibuat.");
      }}>
      <div className="space-y-1.5">
        <Label htmlFor="al-item">Item PO</Label>
        <select id="al-item" className={SELECT} required value={poItemId} onChange={(e) => pick(e.target.value)}>
          <option value="">{targets.isLoading ? "Memuat…" : "Pilih item PO"}</option>
          {items.map((i) => (
            <option key={i.poItemId} value={i.poItemId}>
              {i.po.poNo} · {i.product.name} · butuh {i.required} {lot.item.uom}, sisa {i.remaining}
            </option>
          ))}
        </select>
        {!targets.isLoading && items.length === 0 && (
          <p className="text-xs text-muted-foreground">Belum ada PO aktif yang BOM produknya memuat {lot.item.name}. Isi BOM produk dan pastikan PO berstatus aktif.</p>
        )}
      </div>
      <div className="space-y-1.5"><Label htmlFor="al-qty">Qty</Label><Input id="al-qty" name="qty" required value={qty} onChange={(e) => setQty(e.target.value.replace(",", "."))} inputMode="decimal" pattern={QTY} title={QTY_TITLE} /></div>
    </FormDialog>
  );
}

interface PrLine { itemType: ReceiveStockDtoItemType; itemId: string; qty: string }

/** Purchase Request manual atau dari usulan material-check (`preset`). */
export function PurchaseRequestDialog({ onClose, onCreated, preset }: { onClose: () => void; onCreated: (id: string) => void; preset?: { poItemId?: string; items: PrLine[] } }) {
  const qc = useQueryClient();
  const create = usePurchaseRequestsCreate();
  const [lines, setLines] = useState<PrLine[]>(preset?.items ?? [{ itemType: "raw_material", itemId: "", qty: "" }]);
  const raw = useRawMaterialsList({ pageSize: 100 });
  const pack = usePackagingItemsList({ pageSize: 100 });
  const options = (t: ReceiveStockDtoItemType) => (t === "raw_material" ? raw.data?.data.data : pack.data?.data.data) ?? [];
  const set = (i: number, patch: Partial<PrLine>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <FormDialog title="Purchase Request" description={preset?.poItemId ? `Untuk item PO #${preset.poItemId}. Isi dari kekurangan yang dihitung sistem; boleh diubah.` : "Usulan pembelian bahan baku atau kemasan."} submitLabel="Buat draft" wide onClose={onClose}
      onSubmit={async () => {
        const res = await create.mutateAsync({ data: { poItemId: preset?.poItemId, items: lines.map((l) => ({ itemType: l.itemType, itemId: l.itemId, qty: l.qty.trim() })) } });
        await invalidateInventory(qc);
        toast.success("Purchase Request dibuat sebagai draft.");
        onCreated(res.data.id);
      }}>
      <div className="space-y-2">
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[6.5rem_minmax(0,1fr)_6rem_auto] items-end gap-2">
            <select aria-label="Jenis" className={SELECT} value={l.itemType} onChange={(e) => set(i, { itemType: e.target.value as ReceiveStockDtoItemType, itemId: "" })}><option value="raw_material">Bahan</option><option value="packaging">Kemasan</option></select>
            <select aria-label="Item" className={SELECT} value={l.itemId} required onChange={(e) => set(i, { itemId: e.target.value })}><option value="">Pilih item</option>{options(l.itemType).map((o) => <option key={o.id} value={o.id}>{o.code} · {o.name}</option>)}</select>
            <Input aria-label="Qty" value={l.qty} required inputMode="decimal" pattern={QTY} title={QTY_TITLE} onChange={(e) => set(i, { qty: e.target.value.replace(",", ".") })} />
            <button type="button" className="h-9 px-2 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label="Hapus baris">✕</button>
          </div>
        ))}
        <button type="button" className="text-sm underline underline-offset-2" onClick={() => setLines((ls) => [...ls, { itemType: "raw_material", itemId: "", qty: "" }])}>+ Tambah baris</button>
      </div>
    </FormDialog>
  );
}

export function OpnameCreateDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const qc = useQueryClient();
  const create = useStockOpnamesCreate();
  const locations = useLocationsList({ pageSize: 100 });
  return (
    <FormDialog title="Mulai stock opname" description="Sistem mengambil saldo semua lot bersaldo (pada lokasi terpilih) sebagai acuan hitung. Selisih dihitung sistem." submitLabel="Mulai opname" onClose={onClose}
      onSubmit={async (fd) => {
        const res = await create.mutateAsync({ data: { opnameDate: String(fd.get("date")), locationId: opt(fd, "locationId") } });
        await invalidateInventory(qc);
        toast.success("Opname dibuat. Isi hasil hitung fisik.");
        onCreated(res.data.id);
      }}>
      <div className="space-y-1.5"><Label htmlFor="op-date">Tanggal hitung</Label><Input id="op-date" name="date" type="date" required defaultValue={today()} max={today()} /></div>
      <div className="space-y-1.5"><Label htmlFor="op-loc">Lokasi</Label>
        <select id="op-loc" name="locationId" className={SELECT} defaultValue=""><option value="">Semua lokasi</option>{(locations.data?.data.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}</select>
      </div>
    </FormDialog>
  );
}
