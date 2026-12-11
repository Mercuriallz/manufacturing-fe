"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { FormDialog } from "@/features/master/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useInvoicesCreate } from "@/lib/api/generated/endpoints/finance/finance";
import type { InvoiceRequestDto } from "@/lib/api/generated/model";
import { formatRupiah } from "@/lib/format";
import { invoiceType } from "@/lib/format/status";
import { invalidateFinance } from "@/lib/query-keys";

/** Finance menerbitkan invoice dari permintaan (FR-FN-02). Nomor dibuat sistem; nilai mengikuti permintaan. */
export function IssueInvoiceDialog({ request, onClose }: { request: InvoiceRequestDto; onClose: () => void }) {
  const qc = useQueryClient();
  const router = useRouter();
  const create = useInvoicesCreate();
  const [issue, setIssue] = useState("");
  const [due, setDue] = useState("");
  const [basis, setBasis] = useState(request.billingBasis ?? "");

  return (
    <FormDialog
      title="Terbitkan invoice"
      description={`${invoiceType[request.invoiceType]} untuk ${request.po.poNo} · ${formatRupiah(request.amount)}. Nomor invoice dibuat otomatis.`}
      submitLabel="Terbitkan"
      onClose={onClose}
      onSubmit={async () => {
        if (!due) throw new Error("Tanggal jatuh tempo wajib diisi.");
        const res = await create.mutateAsync({ data: { invoiceRequestId: request.id, issueDate: issue || undefined, dueDate: due, billingBasis: basis.trim() || undefined } });
        await invalidateFinance(qc);
        toast.success(`Invoice ${res.data.invoiceNo} diterbitkan`);
        router.push(`/keuangan/invoice/${res.data.id}`);
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="is-issue">Tanggal terbit</Label>
          <Input id="is-issue" type="date" value={issue} onChange={(e) => setIssue(e.target.value)} />
          <p className="text-xs text-muted-foreground">Kosong = hari ini.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="is-due">Jatuh tempo</Label>
          <Input id="is-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} required />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="is-basis">Dasar tagihan</Label>
        <Textarea id="is-basis" value={basis} onChange={(e) => setBasis(e.target.value)} className="text-base md:text-sm" />
        <p className="text-xs text-muted-foreground">Wajib terisi sebelum invoice terbit.</p>
      </div>
    </FormDialog>
  );
}
