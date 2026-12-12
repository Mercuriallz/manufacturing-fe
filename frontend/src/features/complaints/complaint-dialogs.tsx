"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import { useClientsList } from "@/lib/api/generated/endpoints/clients/clients";
import { useComplaintsCreate, useComplaintsUpdate } from "@/lib/api/generated/endpoints/complaints/complaints";
import { useDeliveryGet, useDeliveryList } from "@/lib/api/generated/endpoints/delivery/delivery";
import { usePurchaseOrdersList } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { ComplaintDto, CreateComplaintDtoType } from "@/lib/api/generated/model";
import { complaintType } from "@/lib/format/status";
import { invalidateComplaints } from "@/lib/query-keys";

const TYPES = Object.keys(complaintType) as CreateComplaintDtoType[];
const VISIBLE = ["kurang_qty", "kemasan_rusak", "cacat_terlihat"];

/**
 * Tiket komplain baru (FR-CP-01). Klien dan PO diturunkan backend dari penyerahan/Batch. Jenis terlihat wajib menunjuk
 * penyerahan yang sudah diterima; bila dilaporkan setelah batas klaim, tiket tetap dibuat dan ditandai di luar batas.
 */
export function ComplaintDialog({ presetDeliveryId, onClose }: { presetDeliveryId?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useComplaintsCreate();
  const preset = useDeliveryGet(presetDeliveryId ?? "", { query: { enabled: !!presetDeliveryId } });
  const [type, setType] = useState<string>("kurang_qty");
  const [reportedDate, setReportedDate] = useState("");
  const [description, setDescription] = useState("");
  const [poId, setPoId] = useState(preset.data?.data.poId ?? "");
  const [deliveryId, setDeliveryId] = useState(presetDeliveryId ?? "");
  const [batchId, setBatchId] = useState("");
  const [clientId, setClientId] = useState("");
  const pos = usePurchaseOrdersList({ pageSize: 100 });
  const deliveries = useDeliveryList({ poId, status: "diterima", pageSize: 50 }, { query: { enabled: !!poId } });
  const clients = useClientsList({ pageSize: 100 }, { query: { enabled: type === "lainnya" && !poId } });
  const effectivePo = poId || preset.data?.data.poId || "";
  const delivery = (deliveries.data?.data.data ?? []).find((d) => d.id === deliveryId) ?? (preset.data?.data.id === deliveryId ? preset.data.data : undefined);
  const visible = VISIBLE.includes(type);

  return (
    <FormDialog
      wide
      title="Komplain baru"
      description="Catat keluhan klien. Klien dan PO diambil dari PO atau penyerahan yang dipilih."
      submitLabel="Buat tiket"
      onClose={onClose}
      onSubmit={async () => {
        if (!reportedDate) throw new Error("Tanggal komplain wajib diisi.");
        if (!description.trim()) throw new Error("Uraian komplain wajib diisi.");
        await create.mutateAsync({
          data: {
            type: type as CreateComplaintDtoType,
            reportedDate,
            description: description.trim(),
            poId: effectivePo || undefined,
            deliveryId: deliveryId || undefined,
            batchId: batchId || undefined,
            clientId: !effectivePo && clientId ? clientId : undefined,
          },
        });
        await invalidateComplaints(qc);
        toast.success("Tiket komplain dibuat");
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="cp-type">Jenis</Label>
          <select id="cp-type" className={SELECT} value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map((t) => <option key={t} value={t}>{complaintType[t]}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cp-date">Tanggal komplain</Label>
          <Input id="cp-date" type="date" value={reportedDate} onChange={(e) => setReportedDate(e.target.value)} required />
          <p className="text-xs text-muted-foreground">Isi tanggal klien menyampaikan keluhan, bukan hari ini.</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cp-po">Purchase Order</Label>
        <select id="cp-po" className={SELECT} value={effectivePo} disabled={!!presetDeliveryId}
          onChange={(e) => { setPoId(e.target.value); setDeliveryId(""); setBatchId(""); }}>
          <option value="">{type === "lainnya" ? "Tanpa PO" : "Pilih PO…"}</option>
          {(pos.data?.data.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.poNo} · {p.client.legalName}</option>)}
        </select>
      </div>
      {effectivePo ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cp-del">Penyerahan (diterima klien){visible ? "" : " — opsional"}</Label>
            <select id="cp-del" className={SELECT} value={deliveryId} disabled={!!presetDeliveryId}
              onChange={(e) => { setDeliveryId(e.target.value); setBatchId(""); }}>
              <option value="">{visible ? "Pilih penyerahan…" : "Tanpa penyerahan"}</option>
              {(deliveries.data?.data.data ?? []).map((d) => (
                <option key={d.id} value={d.id}>Penyerahan #{d.id}{d.handover ? ` · diterima ${d.handover.receivedDate.slice(0, 10)}` : ""}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-batch">Batch (opsional)</Label>
            <select id="cp-batch" className={SELECT} value={batchId} onChange={(e) => setBatchId(e.target.value)} disabled={!delivery}>
              <option value="">{delivery ? "Semua / tidak spesifik" : "Pilih penyerahan dulu"}</option>
              {(delivery?.items ?? []).map((i) => <option key={i.batchId} value={i.batchId}>{i.batchNo}</option>)}
            </select>
          </div>
        </div>
      ) : type === "lainnya" ? (
        <div className="space-y-1.5">
          <Label htmlFor="cp-client">Klien</Label>
          <select id="cp-client" className={SELECT} value={clientId} onChange={(e) => setClientId(e.target.value)} required>
            <option value="">Pilih klien…</option>
            {(clients.data?.data.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
          </select>
        </div>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="cp-desc">Uraian keluhan</Label>
        <Textarea id="cp-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="text-base md:text-sm"
          placeholder="Mis. Isi karton kurang 4 pcs saat diperiksa di gudang klien" />
      </div>
    </FormDialog>
  );
}

/** Ubah uraian dan hasil penanganan selama tiket belum selesai atau ditolak. */
export function ComplaintEditDialog({ complaint, onClose }: { complaint: ComplaintDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useComplaintsUpdate();
  const [description, setDescription] = useState(complaint.description);
  const [resolution, setResolution] = useState(complaint.resolution ?? "");
  return (
    <FormDialog
      title="Ubah komplain"
      description="Hasil penanganan wajib diisi sebelum tiket bisa ditandai selesai."
      onClose={onClose}
      onSubmit={async () => {
        if (!description.trim()) throw new Error("Uraian komplain wajib diisi.");
        await update.mutateAsync({ id: complaint.id, data: { description: description.trim(), resolution: resolution.trim() || null } });
        await invalidateComplaints(qc);
        toast.success("Komplain diperbarui");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="ce-desc">Uraian keluhan</Label>
        <Textarea id="ce-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="text-base md:text-sm" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ce-res">Hasil penanganan</Label>
        <Textarea id="ce-res" value={resolution} onChange={(e) => setResolution(e.target.value)} className="text-base md:text-sm"
          placeholder="Mis. Kekurangan 4 pcs dikirim ulang tanggal …" />
      </div>
    </FormDialog>
  );
}
