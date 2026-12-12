"use client";

import Link from "next/link";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { DeliveryDialog } from "@/features/delivery/delivery-dialogs";
import { useDeliveryList } from "@/lib/api/generated/endpoints/delivery/delivery";
import type { DeliveryListMethod, DeliveryListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate, formatQty } from "@/lib/format";
import { deliveryMethod, deliveryStatus } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const GRID = "md:grid-cols-[minmax(8rem,1fr)_minmax(0,1.2fr)_10rem_7rem_7rem_9rem_5.5rem]";

export default function DeliveriesPage() {
  const [f, setF] = useQueryStates({
    status: parseAsString.withDefault(""), method: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1),
  });
  const [creating, setCreating] = useState(false);
  const q = useDeliveryList({
    page: f.page, pageSize: 20,
    status: (f.status || undefined) as DeliveryListStatus | undefined,
    method: (f.method || undefined) as DeliveryListMethod | undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Penyerahan"
        description="Penyerahan produk per Batch dan Berita Acara Serah Terima. Butuh QC lulus dan pelunasan terverifikasi."
        actions={<Can I="create" a="Delivery"><Button size="sm" onClick={() => setCreating(true)}>Penyerahan baru</Button></Can>}
      />
      {creating && <DeliveryDialog onClose={() => setCreating(false)} />}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {Object.entries(deliveryStatus).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select aria-label="Filter metode" className={SELECT} value={f.method} onChange={(e) => setF({ method: e.target.value || null, page: 1 })}>
          <option value="">Semua metode</option>
          {Object.entries(deliveryMethod).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada penyerahan" description="Buat penyerahan setelah Batch lulus QC dan pelunasan terverifikasi." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["PO", "Klien", "Metode", "Qty", "Rencana", "Status"]} />
          <ul className="space-y-2">
            {rows.map((d) => (
              <li key={d.id}>
                <Link href={`/penyerahan/${d.id}`} className={rowClass(GRID)}>
                  <p className="font-medium">{d.po.poNo}</p>
                  <p className="min-w-0 text-sm">{d.po.client.legalName}</p>
                  <p className="text-sm">{deliveryMethod[d.method]}</p>
                  <p className="text-xs tabular-nums">{formatQty(d.items.reduce((a, i) => a + Number(i.qty), 0).toString())}</p>
                  <p className="text-sm">{d.plannedDate ? formatDate(d.plannedDate) : "–"}</p>
                  <StatusCell><StatusBadge meta={deliveryStatus[d.status]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} penyerahan · halaman {f.page} dari {pages}</span>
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
