"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { InvoiceRequestDialog } from "@/features/finance/request-dialog";
import { useDepositsList, useInvoiceRequestsList, useInvoicesList } from "@/lib/api/generated/endpoints/finance/finance";
import { Can } from "@/lib/auth/session";
import { formatDate, formatRupiah } from "@/lib/format";
import { depositStatus, invoiceRequestStatus, invoiceStatus, invoiceType } from "@/lib/format/status";

/** Tab Tagihan di detail PO: permintaan invoice (CS) dan invoice (Finance) untuk PO ini. */
export function PoBilling({ poId, active, isMaster }: { poId: string; active: boolean; isMaster?: boolean }) {
  const [creating, setCreating] = useState(false);
  const requests = useInvoiceRequestsList({ poId, pageSize: 100 });
  const invoices = useInvoicesList({ poId, pageSize: 100 });
  const deposits = useDepositsList({ masterPoId: poId, pageSize: 1 }, { query: { enabled: !!isMaster } });
  const deposit = deposits.data?.data.data[0];
  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        {active && <Can I="submit" a="InvoiceRequest"><Button size="sm" onClick={() => setCreating(true)}><Plus /> Minta invoice</Button></Can>}
      </div>
      {creating && <InvoiceRequestDialog presetPoId={poId} onClose={() => setCreating(false)} />}
      {deposit && (
        <section className="space-y-2">
          <h3 className="text-sm font-medium">Deposit</h3>
          <Link href={`/keuangan/deposit/${deposit.id}`} className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted/50">
            <p className="text-sm font-medium">{formatRupiah(deposit.amount)} <span className="text-xs font-normal text-muted-foreground">{deposit.invoice ? `· ${deposit.invoice.invoiceNo}` : ""}{deposit.refundDueDate ? ` · batas kembali ${formatDate(deposit.refundDueDate)}` : ""}</span></p>
            <StatusBadge meta={depositStatus[deposit.status]} />
          </Link>
        </section>
      )}
      <section className="space-y-2">
        <h3 className="text-sm font-medium">Permintaan invoice</h3>
        {requests.isPending ? <PageSkeleton rows={2} /> : requests.isError ? <ErrorState error={requests.error} onRetry={() => requests.refetch()} /> : requests.data.data.data.length === 0 ? (
          <EmptyState title="Belum ada permintaan invoice" description={active ? undefined : "Permintaan dapat dibuat setelah PO aktif."} />
        ) : (
          <ul className="space-y-2">
            {requests.data.data.data.map((r) => (
              <li key={r.id}>
                <Link href={`/keuangan/permintaan/${r.id}`} className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted/50">
                  <p className="text-sm font-medium">{invoiceType[r.invoiceType]} <span className="text-xs font-normal text-muted-foreground">{formatRupiah(r.amount)}{r.invoice ? ` · ${r.invoice.invoiceNo}` : ""}</span></p>
                  <StatusBadge meta={invoiceRequestStatus[r.status]} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Can I="read" a="Invoice">
        <section className="space-y-2">
          <h3 className="text-sm font-medium">Invoice</h3>
          {invoices.isPending ? <PageSkeleton rows={2} /> : invoices.isError ? <ErrorState error={invoices.error} onRetry={() => invoices.refetch()} /> : invoices.data.data.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada invoice yang dapat Anda lihat untuk PO ini.</p>
          ) : (
            <ul className="space-y-2">
              {invoices.data.data.data.map((v) => (
                <li key={v.id}>
                  <Link href={`/keuangan/invoice/${v.id}`} className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted/50">
                    <p className="text-sm font-medium">{v.invoiceNo} <span className="text-xs font-normal text-muted-foreground">{invoiceType[v.invoiceType]} · {formatRupiah(v.amount)} · sisa {formatRupiah(v.outstanding)} · jatuh tempo {formatDate(v.dueDate)}</span></p>
                    <div className="flex items-center gap-1.5">
                      {v.isOverdue && <StatusBadge meta={{ label: "Terlambat", tone: "danger" }} />}
                      <StatusBadge meta={invoiceStatus[v.status]} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Can>
    </div>
  );
}
