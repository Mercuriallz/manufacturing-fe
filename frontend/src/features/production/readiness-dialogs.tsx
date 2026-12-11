"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import { useProductionCreate, useProductionSetReadiness } from "@/lib/api/generated/endpoints/production/production";
import { usePurchaseOrdersList } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { ProductionRecordDtoChecksItem } from "@/lib/api/generated/model";
import { poType } from "@/lib/format/status";
import { invalidateProduction } from "@/lib/query-keys";

/**
 * Membuka catatan kesiapan untuk semua item sebuah PO aktif (Sekaligus/Parsial). Backend menolak PO Induk,
 * PO yang belum aktif, dan item yang sudah punya catatan; alasannya tampil di dialog.
 */
export function OpenReadinessDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (firstId: string) => void }) {
  const qc = useQueryClient();
  const create = useProductionCreate();
  const pos = usePurchaseOrdersList({ status: "aktif", pageSize: 100 });
  const [poId, setPoId] = useState("");
  const options = (pos.data?.data.data ?? []).filter((p) => p.poType !== "induk");
  return (
    <FormDialog
      title="Buka kesiapan produksi"
      description="Membuat checklist kesiapan untuk setiap item PO yang belum punya catatan. Prasyarat yang bisa dicek sistem terisi otomatis."
      submitLabel="Buka kesiapan"
      onClose={onClose}
      onSubmit={async () => {
        if (!poId) throw new Error("PO wajib dipilih.");
        const res = await create.mutateAsync({ data: { poId } });
        await invalidateProduction(qc);
        toast.success(`Kesiapan dibuka untuk ${res.data.length} item.`);
        if (res.data[0]) onCreated(res.data[0].id);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="pr-po">Purchase Order (aktif)</Label>
        <select id="pr-po" className={SELECT} value={poId} onChange={(e) => setPoId(e.target.value)} required>
          <option value="">Pilih PO…</option>
          {options.map((p) => <option key={p.id} value={p.id}>{p.poNo} · {poType[p.poType]} · {p.client.legalName}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">PO Induk tidak diproduksi langsung; pilih PO Parsial atau PO Sekaligus.</p>
      </div>
    </FormDialog>
  );
}

/** Mencatat prasyarat manual terpenuhi: tanggal peristiwa (bukan tanggal input) dan bukti bila prasyarat mewajibkannya. */
export function ReadinessCheckDialog({ recordId, check, onClose }: { recordId: string; check: ProductionRecordDtoChecksItem; onClose: () => void }) {
  const qc = useQueryClient();
  const set = useProductionSetReadiness();
  const [date, setDate] = useState("");
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  return (
    <FormDialog
      title="Catat prasyarat terpenuhi"
      description={check.label}
      submitLabel="Catat terpenuhi"
      onClose={onClose}
      onSubmit={async () => {
        if (!date) throw new Error("Tanggal terpenuhi wajib diisi.");
        if (check.evidenceRequired && !evidenceId) throw new Error("Unggah bukti terlebih dulu.");
        await set.mutateAsync({ id: recordId, checkId: check.id, data: { met: true, metDate: date, evidenceDocId: evidenceId ?? undefined } });
        await invalidateProduction(qc);
        toast.success("Prasyarat dicatat terpenuhi.");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="rd-date">Tanggal terpenuhi</Label>
        <Input id="rd-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <p className="text-xs text-muted-foreground">Tanggal prasyarat terakhir terpenuhi menjadi titik mulai 30 Hari Kerja.</p>
      </div>
      {(check.evidenceRequired || evidenceId) && (
        <div className="space-y-1.5">
          <Label>Bukti{check.evidenceRequired ? " (wajib)" : ""}</Label>
          <div className="flex items-center gap-3">
            <EvidenceUploader link={{ entityType: "production_records", entityId: recordId }} docType="bukti_kesiapan" docCategory="operasional"
              label={evidenceId ? "Ganti bukti" : "Unggah bukti"} onUploaded={(d) => setEvidenceId(d.id)} />
            <span className="text-xs text-muted-foreground">{evidenceId ? "Bukti terunggah." : "Belum ada bukti."}</span>
          </div>
        </div>
      )}
    </FormDialog>
  );
}
