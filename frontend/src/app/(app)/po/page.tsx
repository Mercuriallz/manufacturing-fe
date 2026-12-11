"use client";

import Link from "next/link";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { Plus } from "lucide-react";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClientFilter } from "@/components/app/client-filter";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { PoCreateDialog } from "@/features/po/po-create-dialog";
import { usePurchaseOrdersList } from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { PurchaseOrdersListPoType, PurchaseOrdersListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatRupiah } from "@/lib/format";
import { poStatus, poType } from "@/lib/format/status";

const STATUSES = Object.keys(poStatus) as PurchaseOrdersListStatus[];
const TYPES = Object.keys(poType) as PurchaseOrdersListPoType[];
const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";

const GRID = "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_9rem_13rem_6.5rem]";

export default function PoListPage() {
  const [f, setF] = useQueryStates({ q: parseAsString.withDefault(""), status: parseAsString.withDefault(""), type: parseAsString.withDefault(""), clientId: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const [creating, setCreating] = useState(false);
  const q = usePurchaseOrdersList({
    page: f.page, pageSize: 20, clientId: f.clientId || undefined, q: f.q || undefined,
    status: (f.status || undefined) as PurchaseOrdersListStatus | undefined,
    poType: (f.type || undefined) as PurchaseOrdersListPoType | undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Purchase Order"
        description="PO produksi (sekaligus, induk, parsial) dan PO BPOM/desain/tambahan. PO Parsial selalu terhubung ke PO Induk."
        actions={<Can I="create" a="PurchaseOrder"><Button size="sm" onClick={() => setCreating(true)}><Plus /> PO baru</Button></Can>}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input className="flex-1" placeholder="Cari nomor PO" aria-label="Cari PO" value={f.q} onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        <ClientFilter value={f.clientId} onChange={(v) => setF({ clientId: v || null, page: 1 })} />
        <select aria-label="Filter jenis" className={SELECT} value={f.type} onChange={(e) => setF({ type: e.target.value || null, page: 1 })}>
          <option value="">Semua jenis</option>
          {TYPES.map((t) => <option key={t} value={t}>{poType[t]}</option>)}
        </select>
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{poStatus[s].label}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada PO" description="Buat PO draft, tambahkan item, lalu ajukan untuk verifikasi." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["PO", "Klien", "Nilai", "Status"]} />
          <ul className="space-y-2">
            {rows.map((p) => (
              <li key={p.id}>
                <Link href={`/po/${p.id}`} className={rowClass(GRID)}>
                <p className="font-medium">{p.poNo} <span className="block text-xs font-normal text-muted-foreground">{poType[p.poType]}{p.stageNo ? ` · tahap ${p.stageNo}` : ""}{p.frozen ? " · dibekukan" : ""}</span></p>
                <p className="min-w-0 text-sm">{p.client.legalName}</p>
                <p className="text-sm tabular-nums">{formatRupiah(p.totalValue)}</p>
                <StatusCell><StatusBadge meta={poStatus[p.status]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} PO · halaman {f.page} dari {pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={f.page <= 1} onClick={() => setF({ page: f.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={f.page >= pages} onClick={() => setF({ page: f.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        </>
      )}
      {creating && <PoCreateDialog onClose={() => setCreating(false)} />}
    </>
  );
}
