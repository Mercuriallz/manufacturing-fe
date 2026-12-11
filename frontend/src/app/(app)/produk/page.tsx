"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useClientsList } from "@/lib/api/generated/endpoints/clients/clients";
import { useProductsList } from "@/lib/api/generated/endpoints/products/products";
import type { ProductsListSampleStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { sampleStatus } from "@/lib/format/status";

const STATUSES = Object.keys(sampleStatus) as ProductsListSampleStatus[];

export default function ProductsPage() {
  const [f, setF] = useQueryStates({ q: parseAsString.withDefault(""), status: parseAsString.withDefault(""), clientId: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const clients = useClientsList({ pageSize: 100 });
  const clientList = clients.data?.data.data ?? [];
  const clientName = new Map(clientList.map((c) => [c.id, c.legalName]));
  const q = useProductsList({ page: f.page, clientId: f.clientId || undefined, pageSize: 20, q: f.q || undefined, sampleStatus: (f.status || undefined) as ProductsListSampleStatus | undefined });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Produk" description="Produk klien, status sampel, dan Notifikasi BPOM aktif."
        actions={<Can I="create" a="Product"><Button render={<Link href="/produk/baru" />}><Plus /> Produk baru</Button></Can>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input className="flex-1" placeholder="Cari nama atau kode produk" aria-label="Cari produk" value={f.q} onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        <select aria-label="Filter klien" className="h-9 rounded-md border bg-background px-3 text-sm sm:max-w-64" value={f.clientId} onChange={(e) => setF({ clientId: e.target.value || null, page: 1 })}>
          <option value="">Semua klien</option>
          {clientList.map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
        </select>
        <select aria-label="Filter status sampel" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status sampel</option>
          {STATUSES.map((s) => <option key={s} value={s}>{sampleStatus[s].label}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada produk" />
      ) : (
        <>
          <ul className="space-y-2">
            {rows.map((p) => (
              <li key={p.id}>
                <Link href={`/produk/${p.id}`} className="flex items-start justify-between gap-3 rounded-lg border p-3 hover:bg-muted/50">
                  <div className="min-w-0">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.productCode}{p.category ? ` · ${p.category}` : ""}{clientName.get(p.clientId) ? ` · ${clientName.get(p.clientId)}` : ""}</p>
                  </div>
                  <StatusBadge meta={sampleStatus[p.sampleStatus]} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} produk · halaman {f.page} dari {pages}</span>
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
