"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { ClientFilter } from "@/components/app/client-filter";
import { DeadlineChip } from "@/components/app/deadline-chip";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { OpenReadinessDialog } from "@/features/production/readiness-dialogs";
import { useProductionList } from "@/lib/api/generated/endpoints/production/production";
import type { ProductionListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatQty } from "@/lib/format";
import { productionStatus } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const GRID = "md:grid-cols-[minmax(8rem,1fr)_minmax(0,1.3fr)_7rem_8rem_11rem_5.5rem]";

export default function ProductionPage() {
  const router = useRouter();
  const [f, setF] = useQueryStates({ status: parseAsString.withDefault(""), clientId: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const [opening, setOpening] = useState(false);
  const q = useProductionList({
    page: f.page, pageSize: 20, clientId: f.clientId || undefined,
    status: (f.status || undefined) as ProductionListStatus | undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Kesiapan Produksi"
        description="Checklist prasyarat per item PO. “Siap Produksi” hanya bila semua prasyarat wajib terpenuhi, lalu batas 30 Hari Kerja berjalan dari tanggal prasyarat terakhir terpenuhi."
        actions={<Can I="create" a="ProductionRecord"><Button size="sm" onClick={() => setOpening(true)}>Buka kesiapan</Button></Can>}
      />
      {opening && <OpenReadinessDialog onClose={() => setOpening(false)} onCreated={(id) => router.push(`/produksi/${id}`)} />}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <ClientFilter value={f.clientId} onChange={(v) => setF({ clientId: v || null, page: 1 })} />
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {Object.entries(productionStatus).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada catatan kesiapan" description="Buka kesiapan dari PO Sekaligus atau PO Parsial yang sudah aktif." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["PO", "Produk & klien", "Qty", "Prasyarat", "Status"]} />
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/produksi/${r.id}`} className={rowClass(GRID)}>
                  <p className="font-medium">{r.po.poNo}</p>
                  <div className="min-w-0 text-sm">
                    <p>{r.product.name}</p>
                    <p className="text-xs text-muted-foreground">{r.client.legalName}</p>
                  </div>
                  <p className="text-sm tabular-nums">{formatQty(r.poItem.qtyOrdered, r.poItem.uom)}</p>
                  <p className="text-sm tabular-nums">{r.summary.met} dari {r.summary.required}</p>
                  <StatusCell>
                    <StatusBadge meta={productionStatus[r.status]} />
                    {r.deadline && r.status === "siap" && r.deadline.status !== "terpenuhi" && <DeadlineChip due={r.deadline.dueDate} daysLeft={r.deadline.daysLeft} />}
                  </StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} catatan · halaman {f.page} dari {pages}</span>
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
