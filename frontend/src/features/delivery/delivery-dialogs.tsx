"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import { DecimalInput } from "@/features/po/decimal-input";
import { useDeliveryCreate, useDeliveryHandover, useDeliveryUpdate } from "@/lib/api/generated/endpoints/delivery/delivery";
import { useBatchesList } from "@/lib/api/generated/endpoints/production/production";
import { usePurchaseOrdersList } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { CreateDeliveryDtoMethod, DeliveryDto } from "@/lib/api/generated/model";
import { formatQty } from "@/lib/format";
import { deliveryMethod } from "@/lib/format/status";
import { invalidateDelivery } from "@/lib/query-keys";

const METHODS = Object.keys(deliveryMethod) as CreateDeliveryDtoMethod[];

/**
 * Penyerahan baru atau ubah (hanya saat disiapkan), FR-DL-01. Yang ditawarkan hanya Batch yang sudah lulus QC; aturan
 * pelunasan, qty aktual, dan batas qty ditegakkan backend dan alasannya tampil di dialog bila ditolak.
 */
export function DeliveryDialog({ delivery, presetPoId, onClose }: { delivery?: DeliveryDto; presetPoId?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useDeliveryCreate();
  const update = useDeliveryUpdate();
  const [poId, setPoId] = useState(delivery?.poId ?? presetPoId ?? "");
  const [method, setMethod] = useState<string>(delivery?.method ?? "diambil_klien");
  const [plannedDate, setPlannedDate] = useState(delivery?.plannedDate?.slice(0, 10) ?? "");
  const [location, setLocation] = useState(delivery?.location ?? "");
  // batchId → qty; Batch yang tidak ada di peta tidak ikut diserahkan.
  const [qtys, setQtys] = useState<Record<string, string>>(Object.fromEntries((delivery?.items ?? []).map((i) => [i.batchId, i.qty])));
  const pos = usePurchaseOrdersList({ status: "aktif", pageSize: 100 }, { query: { enabled: !delivery } });
  const batches = useBatchesList({ poId, status: "lulus", pageSize: 100 }, { query: { enabled: !!poId } });
  const rows = batches.data?.data.data ?? [];

  return (
    <FormDialog
      wide
      title={delivery ? "Ubah penyerahan" : "Penyerahan baru"}
      description="Pilih Batch yang sudah lulus QC dan qty yang diserahkan. Pelunasan harus sudah terverifikasi."
      submitLabel={delivery ? "Simpan" : "Buat penyerahan"}
      onClose={onClose}
      onSubmit={async () => {
        const items = Object.entries(qtys).filter(([, q]) => q).map(([batchId, qty]) => ({ batchId, qty }));
        if (!poId) throw new Error("PO wajib dipilih.");
        if (items.length === 0) throw new Error("Pilih minimal satu Batch dan isi qty.");
        const body = {
          method: method as CreateDeliveryDtoMethod,
          plannedDate: plannedDate || undefined,
          location: location.trim() || undefined,
          items,
        };
        if (delivery) await update.mutateAsync({ id: delivery.id, data: { ...body, plannedDate: plannedDate || null, location: location.trim() || null } });
        else await create.mutateAsync({ data: { poId, ...body } });
        await invalidateDelivery(qc);
        toast.success(delivery ? "Penyerahan diperbarui" : "Penyerahan dibuat");
      }}
    >
      {!delivery && (
        <div className="space-y-1.5">
          <Label htmlFor="dl-po">Purchase Order</Label>
          <select id="dl-po" className={SELECT} value={poId} onChange={(e) => { setPoId(e.target.value); setQtys({}); }} required>
            <option value="">Pilih PO aktif…</option>
            {(pos.data?.data.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.poNo} · {p.client.legalName}</option>)}
          </select>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="dl-method">Metode</Label>
          <select id="dl-method" className={SELECT} value={method} onChange={(e) => setMethod(e.target.value)}>
            {METHODS.map((m) => <option key={m} value={m}>{deliveryMethod[m]}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dl-date">Rencana tanggal</Label>
          <Input id="dl-date" type="date" value={plannedDate} onChange={(e) => setPlannedDate(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="dl-loc">Lokasi penyerahan</Label>
        <Input id="dl-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Mis. Gudang A / alamat klien" />
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Batch yang diserahkan</legend>
        {!poId ? (
          <p className="text-sm text-muted-foreground">Pilih PO dulu.</p>
        ) : batches.isPending ? (
          <p className="text-sm text-muted-foreground">Memuat Batch…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada Batch lulus QC untuk PO ini.</p>
        ) : (
          <ul className="space-y-2">
            {rows.map((b) => {
              const on = b.id in qtys;
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-md border p-2">
                  <input
                    type="checkbox" id={`dl-b-${b.id}`} checked={on} className="size-4"
                    onChange={(e) => setQtys((s) => {
                      const next = { ...s };
                      if (e.target.checked) next[b.id] = b.qtyActual ?? "";
                      else delete next[b.id];
                      return next;
                    })}
                  />
                  <label htmlFor={`dl-b-${b.id}`} className="min-w-0 flex-1 text-sm">
                    <span className="font-medium">{b.batchNo}</span>{" "}
                    <span className="text-muted-foreground">· {b.product.name} · aktual {formatQty(b.qtyActual)}</span>
                  </label>
                  {on && <div className="w-32"><DecimalInput ariaLabel={`Qty ${b.batchNo}`} value={qtys[b.id] ?? ""} maxFraction={3} onChange={(v) => setQtys((s) => ({ ...s, [b.id]: v }))} /></div>}
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>
    </FormDialog>
  );
}

/**
 * Berita Acara Serah Terima (FR-DL-02). Tanggal terima menjadi dasar batas klaim 7 Hari Kalender (DL-05), jadi yang
 * diisi adalah tanggal kejadian di BA, bukan hari ini. Dokumen BA wajib.
 */
export function HandoverDialog({ delivery, onClose }: { delivery: DeliveryDto; onClose: () => void }) {
  const qc = useQueryClient();
  const handover = useDeliveryHandover();
  const [date, setDate] = useState(delivery.handover?.receivedDate?.slice(0, 10) ?? "");
  const [receiver, setReceiver] = useState(delivery.handover?.receiverName ?? "");
  const [baId, setBaId] = useState<string | null>(delivery.handover?.baDocId ?? null);
  return (
    <FormDialog
      title="Catat BA Serah Terima"
      description="Setelah dicatat, tandai penyerahan sebagai diterima klien."
      submitLabel="Simpan BA"
      onClose={onClose}
      onSubmit={async () => {
        if (!date) throw new Error("Tanggal terima wajib diisi.");
        if (!receiver.trim()) throw new Error("Nama penerima wajib diisi.");
        if (!baId) throw new Error("Unggah dokumen BA Serah Terima terlebih dulu.");
        await handover.mutateAsync({ id: delivery.id, data: { receivedDate: date, receiverName: receiver.trim(), baDocId: baId } });
        await invalidateDelivery(qc);
        toast.success("BA Serah Terima dicatat.");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="ho-date">Tanggal terima</Label>
        <Input id="ho-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <p className="text-xs text-muted-foreground">Isi tanggal kejadian sesuai BA, bukan hari ini. Batas klaim 7 hari kalender dihitung dari tanggal ini.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ho-rcv">Nama penerima</Label>
        <Input id="ho-rcv" value={receiver} onChange={(e) => setReceiver(e.target.value)} required />
      </div>
      <div className="space-y-1.5">
        <Label>Dokumen BA Serah Terima</Label>
        <div className="flex items-center gap-3">
          <EvidenceUploader link={{ entityType: "deliveries", entityId: delivery.id }} docType="ba_serah_terima" docCategory="operasional"
            label={baId ? "Ganti dokumen BA" : "Unggah BA"} onUploaded={(d) => setBaId(d.id)} />
          <span className="text-xs text-muted-foreground">{baId ? "BA terunggah." : "Belum ada BA."}</span>
        </div>
      </div>
    </FormDialog>
  );
}
