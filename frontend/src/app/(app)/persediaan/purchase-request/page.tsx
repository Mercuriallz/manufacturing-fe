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
import { PurchaseRequestDialog } from "@/features/inventory/dialogs";
import { usePurchaseRequestsList } from "@/lib/api/generated/endpoints/inventory/inventory";
import type { PurchaseRequestsListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { purchaseRequestStatus } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const GRID = "md:grid-cols-[9rem_minmax(0,1fr)_8rem_7rem_11rem_5.5rem]";

export default function PurchaseRequestsPage() {
  const router = useRouter();
  const [f, setF] = useQueryStates({ status: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const [creating, setCreating] = useState(false);
  const q = usePurchaseRequestsList({ page: f.page, pageSize: 20, status: (f.status || undefined) as PurchaseRequestsListStatus | undefined });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Purchase Request"
        description="Usulan pembelian bahan baku dan kemasan. Kekurangan untuk PO dihitung di tab Item pada halaman PO, lalu dapat langsung diusulkan di sana. Persetujuan oleh Direktur."
        actions={<Can I="create" a="PurchaseRequest"><Button size="sm" onClick={() => setCreating(true)}>Buat Purchase Request</Button></Can>}
      />
      {creating && <PurchaseRequestDialog onClose={() => setCreating(false)} onCreated={(id) => router.push(`/persediaan/purchase-request/${id}`)} />}
      <div className="mb-4">
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {Object.entries(purchaseRequestStatus).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada Purchase Request" />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Nomor", "Item", "PO", "Dibuat", "Status"]} />
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/persediaan/purchase-request/${r.id}`} className={rowClass(GRID)}>
                  <p className="text-sm font-medium">{r.prNo}</p>
                  <p className="min-w-0 truncate text-sm">{r.items.map((i) => `${i.item.code} ×${i.qty}`).join(", ")}</p>
                  <p className="text-sm">{r.poNo ?? "–"}</p>
                  <p className="text-sm">{formatDate(r.createdAt)}</p>
                  <StatusCell><StatusBadge meta={purchaseRequestStatus[r.status]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} usulan · halaman {f.page} dari {pages}</span>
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
