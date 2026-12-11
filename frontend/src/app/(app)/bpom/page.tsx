"use client";

import Link from "next/link";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { Plus } from "lucide-react";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClientFilter, useClientNames } from "@/components/app/client-filter";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { BpomCreateDialog } from "@/features/bpom/bpom-create-dialog";
import { useBpomList } from "@/lib/api/generated/endpoints/bpom/bpom";
import type { BpomListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { bpomStatus } from "@/lib/format/status";

const STATUSES = Object.keys(bpomStatus) as BpomListStatus[];

const GRID = "md:grid-cols-[minmax(0,1fr)_12rem_6.5rem]";

export default function BpomPage() {
  const [f, setF] = useQueryStates({ q: parseAsString.withDefault(""), status: parseAsString.withDefault(""), clientId: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const [creating, setCreating] = useState(false);
  const q = useBpomList({ page: f.page, clientId: f.clientId || undefined, pageSize: 20, q: f.q || undefined, status: (f.status || undefined) as BpomListStatus | undefined });
  const clientName = useClientNames();
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Notifikasi BPOM"
        description="Pengajuan Notifikasi BPOM per produk. Tanggal pemberitahuan menjadi dasar deadline produksi pertama."
        actions={<Can I="create" a="BpomNotification"><Button size="sm" onClick={() => setCreating(true)}><Plus /> Pengajuan baru</Button></Can>}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input className="flex-1" placeholder="Cari produk atau nomor notifikasi" aria-label="Cari BPOM" value={f.q} onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        <ClientFilter value={f.clientId} onChange={(v) => setF({ clientId: v || null, page: 1 })} />
        <select aria-label="Filter status" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{bpomStatus[s].label}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada pengajuan BPOM" description="Pengajuan dibuat per produk." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Notifikasi BPOM", "Status"]} />
          <ul className="space-y-2">
            {rows.map((b) => (
              <li key={b.id}>
                <Link href={`/bpom/${b.id}`} className={rowClass(GRID)}>
                <div className="min-w-0">
                  <p className="font-medium">{b.product.name} <span className="text-xs font-normal text-muted-foreground">{b.product.productCode}</span></p>
                  <p className="text-xs text-muted-foreground">
                    {clientName.get(b.product.clientId) ? `${clientName.get(b.product.clientId)} · ` : ""}{b.notificationNo ? `No. ${b.notificationNo}` : "Belum bernomor"} · pengajuan {formatDate(b.submittedDate)} · pemberitahuan {formatDate(b.noticeDate)}
                    {b.isActive ? " · aktif" : ""}
                  </p>
                </div>
                <StatusCell><StatusBadge meta={bpomStatus[b.status]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} pengajuan · halaman {f.page} dari {pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={f.page <= 1} onClick={() => setF({ page: f.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={f.page >= pages} onClick={() => setF({ page: f.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        </>
      )}
      {creating && <BpomCreateDialog onClose={() => setCreating(false)} />}
    </>
  );
}
