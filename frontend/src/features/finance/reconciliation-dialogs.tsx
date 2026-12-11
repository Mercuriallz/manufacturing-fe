"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DecimalInput, decimalOrUndefined } from "@/features/po/decimal-input";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import {
  useDepositsList, useReconciliationsCreate, useReconciliationsSettlement, useReconciliationsUpdate,
} from "@/lib/api/generated/endpoints/finance/finance";
import { usePurchaseOrdersList } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { CreateReconciliationDtoReconType, ReconciliationDto } from "@/lib/api/generated/model";
import { formatRupiah } from "@/lib/format";
import { reconciliationType } from "@/lib/format/status";
import { invalidateFinance } from "@/lib/query-keys";

const TYPES = Object.keys(reconciliationType) as CreateReconciliationDtoReconType[];
const MONEY_TYPES = ["refund", "rebate", "biaya_tambahan"];

/**
 * Rekonsiliasi baru atau ubah draft (FR-FN-05). Selisih qty dihitung backend; aturan kelengkapan dan arah selisih
 * ditegakkan saat diajukan, dan alasannya tampil di dialog bila ditolak.
 */
export function ReconciliationDialog({ recon, presetPoId, onClose }: { recon?: ReconciliationDto; presetPoId?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useReconciliationsCreate();
  const update = useReconciliationsUpdate();
  const pos = usePurchaseOrdersList({ pageSize: 100 }, { query: { enabled: !recon } });
  const [poId, setPoId] = useState(recon?.poId ?? presetPoId ?? "");
  const [type, setType] = useState<string>(recon?.reconType ?? "kurang");
  const [basis, setBasis] = useState(recon?.calculationBasis ?? "");
  const [qtyInitial, setQtyInitial] = useState(recon?.qtyInitial ?? "");
  const [qtyActual, setQtyActual] = useState(recon?.qtyActual ?? "");
  const [value, setValue] = useState(recon?.adjustmentValue ?? "");
  const [depositId, setDepositId] = useState(recon?.depositId ?? "");
  const po = (pos.data?.data.data ?? []).find((p) => p.id === poId);
  const masterId = recon ? (recon.po.parentPoId ?? recon.po.id) : po ? (po.parentPoId ?? po.id) : undefined;
  const deposits = useDepositsList({ masterPoId: masterId, pageSize: 20 }, { query: { enabled: type === "deposit" && !!masterId } });
  const qtyType = type === "kurang" || type === "lebih";

  return (
    <FormDialog
      title={recon ? "Ubah rekonsiliasi" : "Rekonsiliasi baru"}
      description="Draft dapat diubah sampai diajukan ke Direktur. Selisih qty dihitung sistem dari qty awal dan qty aktual."
      submitLabel={recon ? "Simpan" : "Buat draft"}
      onClose={onClose}
      onSubmit={async () => {
        const body = {
          reconType: type as CreateReconciliationDtoReconType,
          calculationBasis: basis.trim() || undefined,
          qtyInitial: qtyType ? decimalOrUndefined(qtyInitial) ?? null : null,
          qtyActual: qtyType ? decimalOrUndefined(qtyActual) ?? null : null,
          adjustmentValue: decimalOrUndefined(value) ?? null,
          depositId: type === "deposit" ? depositId || null : null,
        };
        if (recon) await update.mutateAsync({ id: recon.id, data: body });
        else {
          if (!poId) throw new Error("PO wajib dipilih.");
          await create.mutateAsync({ data: { poId, ...body } });
        }
        await invalidateFinance(qc);
        toast.success(recon ? "Rekonsiliasi diperbarui" : "Draft rekonsiliasi dibuat");
      }}
    >
      {!recon && (
        <div className="space-y-1.5">
          <Label htmlFor="rc-po">Purchase Order</Label>
          <select id="rc-po" className={SELECT} value={poId} onChange={(e) => { setPoId(e.target.value); setDepositId(""); }} required>
            <option value="">Pilih PO…</option>
            {(pos.data?.data.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.poNo} · {p.client.legalName}</option>)}
          </select>
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="rc-type">Jenis</Label>
        <select id="rc-type" className={SELECT} value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((t) => <option key={t} value={t}>{reconciliationType[t]}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">
          Refund, rebate, dan biaya tambahan butuh transaksi berbukti saat diselesaikan. Jenis lain hanya penyesuaian.
        </p>
      </div>
      {qtyType && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="rc-qi">Qty awal</Label>
            <DecimalInput id="rc-qi" value={qtyInitial} onChange={setQtyInitial} maxFraction={3} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rc-qa">Qty aktual</Label>
            <DecimalInput id="rc-qa" value={qtyActual} onChange={setQtyActual} maxFraction={3} />
          </div>
        </div>
      )}
      {type === "deposit" && (
        <div className="space-y-1.5">
          <Label htmlFor="rc-dep">Deposit</Label>
          <select id="rc-dep" className={SELECT} value={depositId} onChange={(e) => setDepositId(e.target.value)}>
            <option value="">{masterId ? "Pilih Deposit…" : "Pilih PO dulu"}</option>
            {(deposits.data?.data.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.masterPo.poNo} · {formatRupiah(d.amount)}</option>)}
          </select>
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="rc-val">Nilai penyesuaian (Rp)</Label>
        <DecimalInput id="rc-val" value={value} onChange={setValue} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="rc-basis">Dasar perhitungan</Label>
        <Textarea id="rc-basis" value={basis} onChange={(e) => setBasis(e.target.value)} placeholder="Mis. Qty aktual 4.600 dari 5.000, selisih di luar toleransi" className="text-base md:text-sm" />
      </div>
    </FormDialog>
  );
}

/** Mencatat penyelesaian setelah Direktur menyetujui. Jenis berdampak uang wajib berbukti; setelah itu status "Tandai selesai". */
export function SettlementDialog({ recon, onClose }: { recon: ReconciliationDto; onClose: () => void }) {
  const qc = useQueryClient();
  const settle = useReconciliationsSettlement();
  const [date, setDate] = useState("");
  const [proofId, setProofId] = useState<string | null>(null);
  const money = MONEY_TYPES.includes(recon.reconType);
  return (
    <FormDialog
      title="Catat penyelesaian"
      description={money ? `Nilai ${formatRupiah(recon.adjustmentValue)} dicatat sebagai transaksi keuangan; bukti wajib.` : "Tanggal saat penyesuaian selesai dilaksanakan."}
      submitLabel="Catat"
      onClose={onClose}
      onSubmit={async () => {
        if (!date) throw new Error("Tanggal penyelesaian wajib diisi.");
        if (money && !proofId) throw new Error("Unggah bukti transaksi terlebih dulu.");
        await settle.mutateAsync({ id: recon.id, data: { settledDate: date, proofDocId: proofId ?? undefined } });
        await invalidateFinance(qc);
        toast.success("Penyelesaian dicatat.");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="rc-date">Tanggal penyelesaian</Label>
        <Input id="rc-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
      {money && (
        <div className="space-y-1.5">
          <Label>Bukti transaksi</Label>
          <div className="flex items-center gap-3">
            <EvidenceUploader link={{ entityType: "reconciliations", entityId: recon.id }} docType="bukti_transfer" docCategory="keuangan"
              label={proofId ? "Ganti bukti" : "Unggah bukti"} onUploaded={(d) => setProofId(d.id)} />
            <span className="text-xs text-muted-foreground">{proofId ? "Bukti terunggah." : "Belum ada bukti."}</span>
          </div>
        </div>
      )}
    </FormDialog>
  );
}
