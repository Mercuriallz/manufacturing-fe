"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog } from "@/features/master/form-dialog";
import { useDepositsRecordTransfer, useDepositsSetCommitment } from "@/lib/api/generated/endpoints/finance/finance";
import { formatRupiah } from "@/lib/format";
import { invalidateFinance } from "@/lib/query-keys";

/** Mgr Ops mencatat tanggal komitmen selesai (tanggal peristiwa, bukan tanggal input). Backend menolak tanggal masa depan. */
export function CommitmentDialog({ depositId, onClose }: { depositId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const set = useDepositsSetCommitment();
  const [date, setDate] = useState("");
  return (
    <FormDialog
      title="Catat komitmen selesai"
      description="Tanggal saat seluruh komitmen produksi PO Induk selesai. Tanggal ini ikut menentukan batas pengembalian Deposit (7 Hari Kerja)."
      onClose={onClose}
      onSubmit={async () => {
        if (!date) throw new Error("Tanggal komitmen selesai wajib diisi.");
        await set.mutateAsync({ id: depositId, data: { completedDate: date } });
        await invalidateFinance(qc);
        toast.success("Penyelesaian komitmen dicatat.");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="dep-commit">Tanggal komitmen selesai</Label>
        <Input id="dep-commit" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
    </FormDialog>
  );
}

/** Finance mencatat transfer pengembalian. Nilainya selalu sebesar Deposit; bukti wajib diunggah lebih dulu. */
export function TransferDialog({ depositId, amount, onClose }: { depositId: string; amount: string; onClose: () => void }) {
  const qc = useQueryClient();
  const record = useDepositsRecordTransfer();
  const [date, setDate] = useState("");
  const [proofId, setProofId] = useState<string | null>(null);
  return (
    <FormDialog
      title="Catat transfer pengembalian"
      description={`Nilai pengembalian ${formatRupiah(amount)} (sebesar Deposit). Setelah dicatat, tandai Deposit sudah dikembalikan.`}
      submitLabel="Catat transfer"
      onClose={onClose}
      onSubmit={async () => {
        if (!date) throw new Error("Tanggal transfer wajib diisi.");
        if (!proofId) throw new Error("Unggah bukti transfer terlebih dulu.");
        await record.mutateAsync({ id: depositId, data: { txnDate: date, proofDocId: proofId } });
        await invalidateFinance(qc);
        toast.success("Transfer pengembalian dicatat.");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="dep-txn">Tanggal transfer</Label>
        <Input id="dep-txn" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
      <div className="space-y-1.5">
        <Label>Bukti transfer</Label>
        <div className="flex items-center gap-3">
          <EvidenceUploader link={{ entityType: "deposits", entityId: depositId }} docType="bukti_transfer" docCategory="keuangan"
            label={proofId ? "Ganti bukti" : "Unggah bukti"} onUploaded={(d) => setProofId(d.id)} />
          <span className="text-xs text-muted-foreground">{proofId ? "Bukti terunggah." : "Belum ada bukti."}</span>
        </div>
      </div>
    </FormDialog>
  );
}
