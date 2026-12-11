"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useInvoiceRequestsCreate, useInvoiceRequestsUpdate } from "@/lib/api/generated/endpoints/finance/finance";
import { usePurchaseOrdersList } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { CreateInvoiceRequestDtoInvoiceType, InvoiceRequestDto } from "@/lib/api/generated/model";
import { formatRupiah } from "@/lib/format";
import { invoiceType, poType } from "@/lib/format/status";
import { invalidateFinance } from "@/lib/query-keys";
import { DecimalInput, decimalOrUndefined } from "@/features/po/decimal-input";

const TYPES = Object.keys(invoiceType) as CreateInvoiceRequestDtoInvoiceType[];

/**
 * Permintaan invoice dari CS (FR-FN-01). PO dipilih dari PO yang aktif; aturan jenis dan nilai (Deposit hanya PO Induk,
 * total tidak melebihi PO, dst.) ditegakkan backend dan alasannya ditampilkan bila ditolak.
 * Mode ubah (`request`): PO tidak dapat diganti.
 */
export function InvoiceRequestDialog({ request, presetPoId, onClose }: { request?: InvoiceRequestDto; presetPoId?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useInvoiceRequestsCreate();
  const update = useInvoiceRequestsUpdate();
  const pos = usePurchaseOrdersList({ status: "aktif", pageSize: 100 }, { query: { enabled: !request } });
  const [poId, setPoId] = useState(presetPoId ?? "");
  const [type, setType] = useState<string>(request?.invoiceType ?? "uang_muka");
  const [amount, setAmount] = useState(request?.amount ?? "");
  const [basis, setBasis] = useState(request?.billingBasis ?? "");

  return (
    <FormDialog
      title={request ? "Ubah permintaan invoice" : "Permintaan invoice baru"}
      description="Finance akan memeriksa dan menerbitkan invoice. Nilai dan dasar tagihan dapat diperbaiki selama belum diperiksa."
      submitLabel={request ? "Simpan" : "Kirim ke Finance"}
      onClose={onClose}
      onSubmit={async () => {
        const value = decimalOrUndefined(amount);
        if (!value) throw new Error("Nilai tagihan wajib diisi.");
        if (request) {
          await update.mutateAsync({ id: request.id, data: { invoiceType: type as CreateInvoiceRequestDtoInvoiceType, amount: value, billingBasis: basis.trim() || undefined } });
        } else {
          if (!poId) throw new Error("PO wajib dipilih.");
          await create.mutateAsync({ data: { poId, invoiceType: type as CreateInvoiceRequestDtoInvoiceType, amount: value, billingBasis: basis.trim() || undefined } });
        }
        await invalidateFinance(qc);
        toast.success(request ? "Permintaan diperbarui" : "Permintaan dikirim ke Finance");
      }}
    >
      {!request && (
        <div className="space-y-1.5">
          <Label htmlFor="ir-po">Purchase Order (aktif)</Label>
          <select id="ir-po" className={SELECT} value={poId} onChange={(e) => setPoId(e.target.value)} required>
            <option value="">Pilih PO…</option>
            {(pos.data?.data.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>{p.poNo} · {poType[p.poType]} · {p.client.legalName} · {formatRupiah(p.totalValue)}</option>
            ))}
          </select>
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="ir-type">Jenis invoice</Label>
        <select id="ir-type" className={SELECT} value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((t) => <option key={t} value={t}>{invoiceType[t]}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">Deposit hanya untuk PO Induk; uang muka dan pelunasan untuk PO Sekaligus atau Parsial.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ir-amount">Nilai tagihan (Rp)</Label>
        <DecimalInput id="ir-amount" value={amount} onChange={setAmount} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ir-basis">Dasar tagihan</Label>
        <Textarea id="ir-basis" value={basis} onChange={(e) => setBasis(e.target.value)} placeholder="Mis. PO aktif, uang muka 50% sesuai termin" className="text-base md:text-sm" />
      </div>
    </FormDialog>
  );
}
