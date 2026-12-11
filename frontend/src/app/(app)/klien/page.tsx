"use client";

import Link from "next/link";
import { Eye, Plus, Search } from "lucide-react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useClientsList } from "@/lib/api/generated/endpoints/clients/clients";
import type { ClientsListRelationshipStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { clientStatus } from "@/lib/format/status";

const STATUSES = Object.keys(clientStatus) as ClientsListRelationshipStatus[];

export default function ClientsPage() {
  const [f, setF] = useQueryStates({
    q: parseAsString.withDefault(""),
    status: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
  });
  const q = useClientsList({
    page: f.page,
    pageSize: 20,
    q: f.q || undefined,
    relationshipStatus: (f.status || undefined) as ClientsListRelationshipStatus | undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;

  return (
    <>
      <PageHeader
        title="Klien"
        description="Daftar klien dan status hubungan kerja samanya."
        actions={
          <Can I="create" a="Client">
            <Button render={<Link href="/klien/baru" />}><Plus /> Klien baru</Button>
          </Can>
        }
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" aria-hidden />
          <Input className="pl-8" placeholder="Cari nama, merek, atau kode klien" aria-label="Cari klien"
            value={f.q} onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        </div>
        <select aria-label="Filter status" className="h-9 rounded-md border bg-background px-3 text-sm"
          value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{clientStatus[s].label}</option>)}
        </select>
      </div>

      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada klien" description="Ubah kata kunci/filter, atau buat klien baru." />
      ) : (
        <>
          {/* Tabel di md ke atas, kartu di ponsel (FE spec §12). */}
          <div className="hidden md:block rounded-lg border">
            <Table>
              <TableHeader><TableRow><TableHead>Kode</TableHead><TableHead>Nama</TableHead><TableHead>Merek</TableHead><TableHead>Kontak</TableHead><TableHead>Status</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
              <TableBody>
                {rows.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs">{c.clientCode}</TableCell>
                    <TableCell><Link className="font-medium hover:underline" href={`/klien/${c.id}`}>{c.legalName}</Link></TableCell>
                    <TableCell>{c.brandName ?? "–"}</TableCell>
                    <TableCell>{c.email ?? c.phone ?? "–"}</TableCell>
                    <TableCell><StatusBadge meta={clientStatus[c.relationshipStatus]} /></TableCell>
                    <TableCell><Link className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium hover:bg-muted" href={`/klien/${c.id}`}><Eye className="size-3.5" aria-hidden />Detail</Link></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-2 md:hidden">
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={`/klien/${c.id}`} className="block rounded-lg border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{c.legalName}</p>
                    <StatusBadge meta={clientStatus[c.relationshipStatus]} />
                  </div>
                  <p className="text-xs text-muted-foreground">{c.clientCode}{c.brandName ? ` · ${c.brandName}` : ""}</p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} klien · halaman {f.page} dari {pages}</span>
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
