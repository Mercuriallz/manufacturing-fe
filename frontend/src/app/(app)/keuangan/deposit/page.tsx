"use client";

import Link from "next/link";
import { parseAsBoolean, parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { DeadlineChip } from "@/components/app/deadline-chip";
import { ClientFilter } from "@/components/app/client-filter";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { useDepositsList } from "@/lib/api/generated/endpoints/finance/finance";
import type { DepositsListStatus } from "@/lib/api/generated/model";
import { formatDate, formatRupiah } from "@/lib/format";
import { depositStatus } from "@/lib/format/status";

const STATUSES = Object.keys(depositStatus).filter((s) => s !== "ditagih") as DepositsListStatus[];
const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const GRID = "md:grid-cols-[minmax(8rem,1fr)_minmax(0,1.3fr)_8.5rem_7rem_7rem_11rem_5.5rem]";

export default function DepositsPage() {
  const [f, setF] = useQueryStates({
    status: parseAsString.withDefault(""), clientId: parseAsString.withDefault(""),
    overdue: parseAsBoolean.withDefault(false), page: parseAsInteger.withDefault(1),
  });
  const q = useDepositsList({
    page: f.page, pageSize: 20, clientId: f.clientId || undefined,
    status: (f.status || undefined) as DepositsListStatus | undefined,
    refundOverdue: f.overdue ? "true" : undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Deposit" description="Deposit PO Induk dicatat terpisah dari pembayaran tahap. Pengembalian butuh komitmen selesai, semua invoice lunas, persetujuan Direktur, dan bukti transfer." />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <ClientFilter value={f.clientId} onChange={(v) => setF({ clientId: v || null, page: 1 })} />
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{depositStatus[s].label}</option>)}
        </select>
        <label className="flex h-9 items-center gap-2 text-sm">
          <input type="checkbox" checked={f.overdue} onChange={(e) => setF({ overdue: e.target.checked || null, page: 1 })} /> Lewat batas pengembalian
        </label>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada Deposit" description="Deposit muncul setelah invoice Deposit PO Induk terbit." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["PO Induk", "Klien", "Nilai", "Diterima", "Batas kembali", "Status"]} />
          <ul className="space-y-2">
            {rows.map((d) => (
              <li key={d.id}>
                <Link href={`/keuangan/deposit/${d.id}`} className={rowClass(GRID)}>
                  <p className="font-medium">{d.masterPo.poNo}{d.invoice && <span className="block text-xs font-normal text-muted-foreground">{d.invoice.invoiceNo}</span>}</p>
                  <p className="min-w-0 text-sm">{d.client.legalName}</p>
                  <p className="text-xs tabular-nums">{formatRupiah(d.amount)}</p>
                  <p className="text-sm">{d.receivedDate ? formatDate(d.receivedDate) : "–"}</p>
                  <div className="text-sm">{d.refundDueDate ? formatDate(d.refundDueDate) : "–"}{d.status === "siap_kembali" && d.refundDueDate && <div className="mt-0.5"><DeadlineChip due={d.refundDueDate} /></div>}</div>
                  <StatusCell>
                    <StatusBadge meta={depositStatus[d.status]} />
                    {d.isRefundOverdue && <StatusBadge meta={{ label: "Lewat batas", tone: "danger" }} />}
                  </StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} Deposit · halaman {f.page} dari {pages}</span>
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
