"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useClientNames } from "@/components/app/client-filter";
import { InvoiceRequestDialog } from "@/features/finance/request-dialog";
import { useInvoiceRequestsList } from "@/lib/api/generated/endpoints/finance/finance";
import type { InvoiceRequestsListInvoiceType, InvoiceRequestsListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatRupiah } from "@/lib/format";
import { invoiceRequestStatus, invoiceType } from "@/lib/format/status";

const STATUSES = Object.keys(invoiceRequestStatus) as InvoiceRequestsListStatus[];
const TYPES = Object.keys(invoiceType) as InvoiceRequestsListInvoiceType[];
const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";

export default function InvoiceRequestsPage() {
  const [f, setF] = useQueryStates({ status: parseAsString.withDefault(""), type: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const [creating, setCreating] = useState(false);
  const clientName = useClientNames();
  const q = useInvoiceRequestsList({
    page: f.page, pageSize: 20,
    status: (f.status || undefined) as InvoiceRequestsListStatus | undefined,
    invoiceType: (f.type || undefined) as InvoiceRequestsListInvoiceType | undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Permintaan Invoice" description="Permintaan tagihan dari CS ke Finance. Finance memeriksa lalu menerbitkan invoice."
        actions={<Can I="submit" a="InvoiceRequest"><Button size="sm" onClick={() => setCreating(true)}><Plus /> Permintaan baru</Button></Can>} />
      {creating && <InvoiceRequestDialog onClose={() => setCreating(false)} />}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{invoiceRequestStatus[s].label}</option>)}
        </select>
        <select aria-label="Filter jenis" className={SELECT} value={f.type} onChange={(e) => setF({ type: e.target.value || null, page: 1 })}>
          <option value="">Semua jenis</option>
          {TYPES.map((t) => <option key={t} value={t}>{invoiceType[t]}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada permintaan invoice" description="Permintaan dibuat dari PO yang sudah aktif." />
      ) : (
        <>
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/keuangan/permintaan/${r.id}`} className="flex items-start justify-between gap-3 rounded-lg border p-3 hover:bg-muted/50">
                  <div className="min-w-0">
                    <p className="font-medium">{invoiceType[r.invoiceType]} · {r.po.poNo} <span className="text-xs font-normal text-muted-foreground">{formatRupiah(r.amount)}</span></p>
                    <p className="text-xs text-muted-foreground">
                      {clientName.get(r.po.clientId) ? `${clientName.get(r.po.clientId)} · ` : ""}
                      {r.invoice ? `Invoice ${r.invoice.invoiceNo}` : "Belum diterbitkan"}
                    </p>
                  </div>
                  <StatusBadge meta={invoiceRequestStatus[r.status]} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} permintaan · halaman {f.page} dari {pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={f.page <= 1} onClick={() => setF({ page: f.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={f.page >= pages} onClick={() => setF({ page: f.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
