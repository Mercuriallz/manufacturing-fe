"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DocumentActions } from "@/components/app/document-actions";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import {
  usePaymentsAttachProof, usePaymentsAvailableTransitions, usePaymentsTransition,
} from "@/lib/api/generated/endpoints/finance/finance";
import type { PaymentDto } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate, formatRupiah } from "@/lib/format";
import { financeActionLabel, paymentStatus } from "@/lib/format/status";
import { invalidateFinance } from "@/lib/query-keys";

/**
 * Satu baris pembayaran: nilai, tanggal, bukti, dan aksi verifikasi/tolak dari `available-transitions`.
 * Verifikasi tanpa bukti ditolak backend dan alasannya muncul di popover tombol.
 */
export function PaymentRow({ payment, showInvoice }: { payment: PaymentDto; showInvoice?: boolean }) {
  const qc = useQueryClient();
  const pending = payment.status === "menunggu_verifikasi";
  const transitions = usePaymentsAvailableTransitions(payment.id, { query: { enabled: pending } });
  const run = usePaymentsTransition();
  const attach = usePaymentsAttachProof();

  async function onProof(doc: { id: string }) {
    try {
      await attach.mutateAsync({ id: payment.id, data: { proofDocId: doc.id } });
      await invalidateFinance(qc);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Bukti tidak dapat dilampirkan");
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{formatRupiah(payment.amount)} <span className="text-xs font-normal text-muted-foreground">· {formatDate(payment.paymentDate)}</span></p>
        <p className="text-xs text-muted-foreground">
          {showInvoice && <><Link className="underline-offset-2 hover:underline" href={`/keuangan/invoice/${payment.invoice.id}`}>{payment.invoice.invoiceNo}</Link> · </>}
          {payment.proofDocId ? "Bukti terlampir" : "Belum ada bukti"}
          {payment.verifiedAt ? ` · diputuskan ${formatDate(payment.verifiedAt)}` : ""}
        </p>
      </div>
      <StatusBadge meta={paymentStatus[payment.status]} />
      {payment.proofDocId && <div className="flex"><DocumentActions id={payment.proofDocId} version={1} name="bukti pembayaran" /></div>}
      {pending && !payment.proofDocId && (
        <Can I="update" a="Payment">
          <EvidenceUploader link={{ entityType: "payments", entityId: payment.id }} docType="bukti_transfer" docCategory="keuangan" label="Lampirkan bukti" onUploaded={onProof} />
        </Can>
      )}
      {pending && (
        <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={financeActionLabel}
          onRun={async (action, note) => { const r = await run.mutateAsync({ id: payment.id, data: { action, note: note || undefined } }); await invalidateFinance(qc); return r; }} />
      )}
    </li>
  );
}
