"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { FormDialog } from "@/features/master/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DecimalInput, decimalOrUndefined } from "@/features/po/decimal-input";
import { usePaymentsCreate } from "@/lib/api/generated/endpoints/finance/finance";
import { formatRupiah } from "@/lib/format";
import { invalidateFinance } from "@/lib/query-keys";

/** Finance mencatat pembayaran dari klien (FR-FN-03). Bukti dilampirkan sesudahnya dari baris pembayaran; verifikasi butuh bukti. */
export function PaymentDialog({ invoiceId, outstanding, onClose }: { invoiceId: string; outstanding: string; onClose: () => void }) {
  const qc = useQueryClient();
  const create = usePaymentsCreate();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");

  return (
    <FormDialog
      title="Catat pembayaran"
      description={`Sisa tagihan ${formatRupiah(outstanding)}. Status invoice berubah setelah pembayaran diverifikasi, bukan saat dicatat.`}
      submitLabel="Catat pembayaran"
      onClose={onClose}
      onSubmit={async () => {
        const value = decimalOrUndefined(amount);
        if (!value) throw new Error("Nilai pembayaran wajib diisi.");
        if (!date) throw new Error("Tanggal pembayaran wajib diisi.");
        await create.mutateAsync({ data: { invoiceId, amount: value, paymentDate: date } });
        await invalidateFinance(qc);
        toast.success("Pembayaran dicatat. Lampirkan bukti lalu verifikasi.");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="pay-amount">Nilai (Rp)</Label>
        <DecimalInput id="pay-amount" value={amount} onChange={setAmount} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pay-date">Tanggal pembayaran</Label>
        <Input id="pay-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
    </FormDialog>
  );
}
