"use client";

import Link from "next/link";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { parseAsBoolean, parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { ClientFilter } from "@/components/app/client-filter";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useInvoicesList } from "@/lib/api/generated/endpoints/finance/finance";
import type { InvoicesListInvoiceType, InvoicesListStatus } from "@/lib/api/generated/model";
import { formatDate, formatRupiah } from "@/lib/format";
import { invoiceStatus, invoiceType } from "@/lib/format/status";

const STATUSES = Object.keys(invoiceStatus).filter((s) => s !== "draft" && s !== "terlambat") as InvoicesListStatus[];
const TYPES = Object.keys(invoiceType) as InvoicesListInvoiceType[];
const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";

const GRID = "md:grid-cols-[minmax(10rem,1fr)_minmax(0,1.2fr)_7.5rem_7.5rem_6rem_10.5rem_5.5rem]";

export default function InvoicesPage() {
  const [f, setF] = useQueryStates({
    status: parseAsString.withDefault(""), type: parseAsString.withDefault(""), clientId: parseAsString.withDefault(""),
    overdue: parseAsBoolean.withDefault(false), page: parseAsInteger.withDefault(1),
  });
  const q = useInvoicesList({
    page: f.page, pageSize: 20, clientId: f.clientId || undefined,
    status: (f.status || undefined) as InvoicesListStatus | undefined,
    invoiceType: (f.type || undefined) as InvoicesListInvoiceType | undefined,
    overdue: f.overdue ? "true" : undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Invoice" description="Invoice yang diterbitkan Finance. Status pembayaran dihitung sistem dari pembayaran yang sudah diverifikasi." />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <ClientFilter value={f.clientId} onChange={(v) => setF({ clientId: v || null, page: 1 })} />
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{invoiceStatus[s].label}</option>)}
        </select>
        <select aria-label="Filter jenis" className={SELECT} value={f.type} onChange={(e) => setF({ type: e.target.value || null, page: 1 })}>
          <option value="">Semua jenis</option>
          {TYPES.map((t) => <option key={t} value={t}>{invoiceType[t]}</option>)}
        </select>
        <label className="flex h-9 items-center gap-2 text-sm">
          <input type="checkbox" checked={f.overdue} onChange={(e) => setF({ overdue: e.target.checked || null, page: 1 })} /> Hanya yang terlambat
        </label>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada invoice" />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Invoice", "Klien", "Nilai", "Sisa", "Jatuh tempo", "Status"]} />
          <ul className="space-y-2">
            {rows.map((v) => (
              <li key={v.id}>
                <Link href={`/keuangan/invoice/${v.id}`} className={rowClass(GRID)}>
                <p className="font-medium">{v.invoiceNo} <span className="block whitespace-nowrap text-xs font-normal text-muted-foreground">{invoiceType[v.invoiceType]} · {v.po.poNo}</span></p>
                <p className="min-w-0 text-sm">{v.client.legalName}</p>
                <p className="text-xs tabular-nums">{formatRupiah(v.amount)}</p>
                <p className="text-xs tabular-nums">{formatRupiah(v.outstanding)}</p>
                <p className="text-sm">{formatDate(v.dueDate)}</p>
                <StatusCell>
                  <StatusBadge meta={invoiceStatus[v.status]} />
                  {v.isOverdue && <StatusBadge meta={{ label: "Terlambat", tone: "danger" }} />}
                </StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} invoice · halaman {f.page} dari {pages}</span>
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
