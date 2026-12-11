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
  useBatchesApproveExcess, useBatchesCreate, useBatchesSetDelayReason, useBatchesUpdate,
} from "@/lib/api/generated/endpoints/production/production";
import { useQcUpdate, useRetainedSamplesCreate } from "@/lib/api/generated/endpoints/qc/qc";
import { useDelayReasonsList } from "@/lib/api/generated/endpoints/tasks/tasks";
import type { ProductionBatchDto, ProductionBatchDtoQcRecordsItem } from "@/lib/api/generated/model";
import { invalidateProduction } from "@/lib/query-keys";

const QTY = "^\\d{1,15}(\\.\\d{1,3})?$";

export function CreateBatchDialog({ recordId, onClose, onCreated }: { recordId: string; onClose: () => void; onCreated: (id: string) => void }) {
  const qc = useQueryClient();
  const create = useBatchesCreate();
  return (
    <FormDialog title="Tambah Batch" description="Nomor Batch harus unik. Tanggal produksi boleh diisi sekarang atau sebelum Batch dimulai." submitLabel="Buat Batch" onClose={onClose}
      onSubmit={async (fd) => {
        const res = await create.mutateAsync({ data: { productionRecordId: recordId, batchNo: String(fd.get("batchNo")).trim(), qtyPlanned: String(fd.get("qty")).trim(), productionDate: opt(fd, "date") } });
        await invalidateProduction(qc);
        toast.success("Batch dibuat.");
        onCreated(res.data.id);
      }}>
      <div className="space-y-1.5"><Label htmlFor="bt-no">Nomor Batch</Label><Input id="bt-no" name="batchNo" required maxLength={64} /></div>
      <div className="space-y-1.5"><Label htmlFor="bt-qty">Qty rencana</Label><Input id="bt-qty" name="qty" required inputMode="decimal" pattern={QTY} title="Angka, maksimal 3 desimal" /></div>
      <div className="space-y-1.5"><Label htmlFor="bt-date">Tanggal produksi</Label><Input id="bt-date" name="date" type="date" /></div>
    </FormDialog>
  );
}

/** `plan` = rencana (hanya sebelum dimulai); `result` = qty aktual dan catatan deviasi (saat produksi/tertunda). */
export function EditBatchDialog({ batch, mode, onClose }: { batch: ProductionBatchDto; mode: "plan" | "result"; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useBatchesUpdate();
  return (
    <FormDialog title={mode === "plan" ? "Ubah rencana Batch" : "Catat hasil produksi"} onClose={onClose}
      onSubmit={async (fd) => {
        const data = mode === "plan"
          ? { batchNo: String(fd.get("batchNo")).trim(), qtyPlanned: String(fd.get("qty")).trim(), productionDate: opt(fd, "date") ?? null }
          : { qtyActual: String(fd.get("qty")).trim(), deviationNotes: opt(fd, "notes") ?? null };
        await update.mutateAsync({ id: batch.id, data });
        await invalidateProduction(qc);
        toast.success("Batch diperbarui.");
      }}>
      {mode === "plan" ? (
        <>
          <div className="space-y-1.5"><Label htmlFor="eb-no">Nomor Batch</Label><Input id="eb-no" name="batchNo" defaultValue={batch.batchNo} required /></div>
          <div className="space-y-1.5"><Label htmlFor="eb-qty">Qty rencana</Label><Input id="eb-qty" name="qty" defaultValue={batch.qtyPlanned} required pattern={QTY} inputMode="decimal" /></div>
          <div className="space-y-1.5"><Label htmlFor="eb-date">Tanggal produksi</Label><Input id="eb-date" name="date" type="date" defaultValue={batch.productionDate?.slice(0, 10) ?? ""} /></div>
        </>
      ) : (
        <>
          <div className="space-y-1.5"><Label htmlFor="eb-qty">Qty aktual</Label><Input id="eb-qty" name="qty" defaultValue={batch.qtyActual ?? ""} required pattern={QTY} inputMode="decimal" /></div>
          <div className="space-y-1.5"><Label htmlFor="eb-notes">Catatan deviasi</Label><Textarea id="eb-notes" name="notes" defaultValue={batch.deviationNotes ?? ""} rows={3} /></div>
        </>
      )}
    </FormDialog>
  );
}

/** Penyebab kendala dicatat sebelum Batch ditandai tertunda (BRD §23); "Lainnya" wajib catatan, dijaga backend. */
export function DelayReasonDialog({ batch, onClose }: { batch: ProductionBatchDto; onClose: () => void }) {
  const qc = useQueryClient();
  const reasons = useDelayReasonsList();
  const save = useBatchesSetDelayReason();
  const list = reasons.data?.data.data ?? [];
  const [reasonId, setReasonId] = useState(batch.delayReasonId ?? "");
  const needsNote = list.find((r) => r.id === reasonId)?.requiresNote;
  return (
    <FormDialog title="Penyebab kendala" description="Catat penyebab sebelum menandai Batch tertunda." onClose={onClose}
      onSubmit={async (fd) => {
        await save.mutateAsync({ id: batch.id, data: { delayReasonId: reasonId || null, note: opt(fd, "note") } });
        await invalidateProduction(qc);
        toast.success(reasonId ? "Penyebab tercatat." : "Penyebab dihapus.");
      }}>
      <div className="space-y-1.5">
        <Label htmlFor="dr-reason">Penyebab</Label>
        <select id="dr-reason" className={SELECT} value={reasonId} onChange={(e) => setReasonId(e.target.value)}>
          <option value="">Tanpa penyebab</option>
          {list.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>
      <div className="space-y-1.5"><Label htmlFor="dr-note">Catatan{needsNote ? " (wajib)" : ""}</Label><Textarea id="dr-note" name="note" defaultValue={batch.delayNote ?? ""} rows={3} /></div>
    </FormDialog>
  );
}

/** Persetujuan klien atas kelebihan qty (BR-08): bukti wajib. */
export function ExcessApprovalDialog({ batch, onClose }: { batch: ProductionBatchDto; onClose: () => void }) {
  const qc = useQueryClient();
  const approve = useBatchesApproveExcess();
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  return (
    <FormDialog title="Persetujuan klien atas kelebihan qty" description="Unggah bukti persetujuan klien (mis. email atau berita acara)." submitLabel="Catat persetujuan" onClose={onClose}
      onSubmit={async () => {
        if (!evidenceId) throw new Error("Unggah bukti persetujuan terlebih dulu.");
        await approve.mutateAsync({ id: batch.id, data: { evidenceDocId: evidenceId } });
        await invalidateProduction(qc);
        toast.success("Persetujuan klien dicatat.");
      }}>
      <div className="flex items-center gap-3">
        <EvidenceUploader link={{ entityType: "production_batches", entityId: batch.id }} docType="persetujuan_kelebihan_qty" docCategory="operasional"
          label={evidenceId ? "Ganti bukti" : "Unggah bukti"} onUploaded={(d) => setEvidenceId(d.id)} />
        <span className="text-xs text-muted-foreground">{evidenceId ? "Bukti terunggah." : "Belum ada bukti."}</span>
      </div>
    </FormDialog>
  );
}

/** Tanggal, hasil, dan dokumen hasil QC; ketiganya syarat "Lulus" (state machine di backend). */
export function QcEditDialog({ batchId, record, onClose }: { batchId: string; record: ProductionBatchDtoQcRecordsItem; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useQcUpdate();
  const [docId, setDocId] = useState<string | null>(record.resultDocId);
  return (
    <FormDialog title={`Hasil QC, percobaan ${record.attemptNo}`} onClose={onClose}
      onSubmit={async (fd) => {
        await update.mutateAsync({ id: record.id, data: { qcDate: opt(fd, "date") ?? null, result: opt(fd, "result") ?? null, resultDocId: docId } });
        await invalidateProduction(qc);
        toast.success("Hasil QC disimpan.");
      }}>
      <div className="space-y-1.5"><Label htmlFor="qc-date">Tanggal pemeriksaan</Label><Input id="qc-date" name="date" type="date" defaultValue={record.qcDate?.slice(0, 10) ?? ""} /></div>
      <div className="space-y-1.5"><Label htmlFor="qc-result">Hasil pemeriksaan</Label><Textarea id="qc-result" name="result" defaultValue={record.result ?? ""} rows={4} /></div>
      <div className="space-y-1.5">
        <Label>Dokumen hasil QC (wajib untuk Lulus)</Label>
        <div className="flex items-center gap-3">
          <EvidenceUploader link={{ entityType: "production_batches", entityId: batchId }} docType="hasil_qc" docCategory="operasional"
            label={docId ? "Ganti dokumen" : "Unggah dokumen"} onUploaded={(d) => setDocId(d.id)} />
          <span className="text-xs text-muted-foreground">{docId ? "Dokumen terunggah." : "Belum ada dokumen."}</span>
        </div>
      </div>
    </FormDialog>
  );
}

export function RetainedSampleDialog({ batchId, onClose }: { batchId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useRetainedSamplesCreate();
  return (
    <FormDialog title="Catat retained sample" description="Sampel pertinggal Batch dan batas masa simpannya." onClose={onClose}
      onSubmit={async (fd) => {
        await create.mutateAsync({ data: { batchId, qty: String(fd.get("qty")).trim(), retainUntil: String(fd.get("until")) } });
        await invalidateProduction(qc);
        toast.success("Retained sample dicatat.");
      }}>
      <div className="space-y-1.5"><Label htmlFor="rs-qty">Qty</Label><Input id="rs-qty" name="qty" required pattern={QTY} inputMode="decimal" /></div>
      <div className="space-y-1.5"><Label htmlFor="rs-until">Disimpan sampai</Label><Input id="rs-until" name="until" type="date" required /></div>
    </FormDialog>
  );
}
