"use client";

import Link from "next/link";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { ReconciliationDialog } from "@/features/finance/reconciliation-dialogs";
import { useReconciliationsList } from "@/lib/api/generated/endpoints/finance/finance";
import type { ReconciliationsListReconType, ReconciliationsListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate, formatRupiah } from "@/lib/format";
import { reconciliationStatus, reconciliationType } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const GRID = "md:grid-cols-[minmax(8rem,1fr)_minmax(0,1.2fr)_10rem_8.5rem_7rem_11rem_5.5rem]";

export default function ReconciliationsPage() {
  const [f, setF] = useQueryStates({
    status: parseAsString.withDefault(""), reconType: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1),
  });
  const [creating, setCreating] = useState(false);
  const q = useReconciliationsList({
    page: f.page, pageSize: 20,
    status: (f.status || undefined) as ReconciliationsListStatus | undefined,
    reconType: (f.reconType || undefined) as ReconciliationsListReconType | undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Rekonsiliasi"
        description="Penyesuaian selisih produksi, biaya tambahan, refund, rebate, dan Deposit. Tanpa persetujuan Direktur tidak bisa selesai."
        actions={<Can I="create" a="Reconciliation"><Button size="sm" onClick={() => setCreating(true)}>Rekonsiliasi baru</Button></Can>}
      />
      {creating && <ReconciliationDialog onClose={() => setCreating(false)} />}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {Object.entries(reconciliationStatus).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select aria-label="Filter jenis" className={SELECT} value={f.reconType} onChange={(e) => setF({ reconType: e.target.value || null, page: 1 })}>
          <option value="">Semua jenis</option>
          {Object.entries(reconciliationType).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada rekonsiliasi" description="Buat rekonsiliasi saat ada selisih produksi, biaya tambahan, refund, rebate, atau penyelesaian Deposit." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["PO", "Klien", "Jenis", "Nilai", "Selesai", "Status"]} />
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/keuangan/rekonsiliasi/${r.id}`} className={rowClass(GRID)}>
                  <p className="font-medium">{r.po.poNo}</p>
                  <p className="min-w-0 text-sm">{r.client.legalName}</p>
                  <p className="text-sm">{reconciliationType[r.reconType]}</p>
                  <p className="text-xs tabular-nums">{r.adjustmentValue ? formatRupiah(r.adjustmentValue) : "–"}</p>
                  <p className="text-sm">{r.settledDate ? formatDate(r.settledDate) : "–"}</p>
                  <StatusCell><StatusBadge meta={reconciliationStatus[r.status]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} rekonsiliasi · halaman {f.page} dari {pages}</span>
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
