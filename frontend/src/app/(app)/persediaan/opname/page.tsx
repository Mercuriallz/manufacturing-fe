"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { OpnameCreateDialog } from "@/features/inventory/dialogs";
import { useStockOpnamesList } from "@/lib/api/generated/endpoints/inventory/inventory";
import type { StockOpnamesListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { opnameStatus } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const GRID = "md:grid-cols-[6rem_8rem_minmax(0,1fr)_7rem_11rem_5.5rem]";

export default function OpnamesPage() {
  const router = useRouter();
  const [f, setF] = useQueryStates({ status: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const [creating, setCreating] = useState(false);
  const q = useStockOpnamesList({ page: f.page, pageSize: 20, status: (f.status || undefined) as StockOpnamesListStatus | undefined });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Stock Opname"
        description="Hitung fisik lot, selisih dihitung sistem, lalu diajukan untuk persetujuan. Saldo baru berubah setelah disetujui."
        actions={<Can I="create" a="StockOpname"><Button size="sm" onClick={() => setCreating(true)}>Mulai opname</Button></Can>}
      />
      {creating && <OpnameCreateDialog onClose={() => setCreating(false)} onCreated={(id) => router.push(`/persediaan/opname/${id}`)} />}
      <div className="mb-4">
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {Object.entries(opnameStatus).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada stock opname" />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Nomor", "Tanggal", "Lokasi", "Lot", "Status"]} />
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/persediaan/opname/${r.id}`} className={rowClass(GRID)}>
                  <p className="text-sm font-medium">#{r.id}</p>
                  <p className="text-sm">{formatDate(r.opnameDate)}</p>
                  <p className="text-sm">{r.location?.name ?? "Semua lokasi"}</p>
                  <p className="text-sm tabular-nums">{r.lines.length} lot</p>
                  <StatusCell><StatusBadge meta={opnameStatus[r.status]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} opname · halaman {f.page} dari {pages}</span>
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
