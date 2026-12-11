"use client";

import Link from "next/link";
import { DocumentActions } from "@/components/app/document-actions";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useDocumentsList } from "@/lib/api/generated/endpoints/documents/documents";
import { formatDate, formatDateTime } from "@/lib/format";
import { documentStatus } from "@/lib/format/status";

/** Delapan kriteria pencarian dokumen BRD §29 (nama klien, produk, no. perjanjian, no. PO, no. batch, jenis, rentang tanggal, status). */
const FILTERS = [
  ["clientName", "Nama klien"], ["productName", "Nama produk"], ["agreementNo", "No. perjanjian"],
  ["poNo", "No. PO"], ["batchNo", "No. batch"], ["docType", "Jenis dokumen"],
] as const;

export default function DocumentsPage() {
  const [f, setF] = useQueryStates({
    q: parseAsString.withDefault(""), clientName: parseAsString.withDefault(""), productName: parseAsString.withDefault(""),
    agreementNo: parseAsString.withDefault(""), poNo: parseAsString.withDefault(""), batchNo: parseAsString.withDefault(""),
    docType: parseAsString.withDefault(""), dateFrom: parseAsString.withDefault(""), dateTo: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
  });
  const s = (v: string) => v || undefined;
  const q = useDocumentsList({
    page: f.page, pageSize: 20, q: s(f.q), clientName: s(f.clientName), productName: s(f.productName), agreementNo: s(f.agreementNo),
    poNo: s(f.poNo), batchNo: s(f.batchNo), docType: s(f.docType), dateFrom: s(f.dateFrom), dateTo: s(f.dateTo),
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;

  return (
    <>
      <PageHeader title="Dokumen" description="Cari dokumen berdasarkan klien, produk, perjanjian, PO, batch, jenis, atau tanggal." />
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input className="lg:col-span-2" placeholder="Kata kunci nama dokumen" aria-label="Kata kunci" value={f.q} onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        {FILTERS.map(([key, label]) => (
          <Input key={key} placeholder={label} aria-label={label} value={f[key]} onChange={(e) => setF({ [key]: e.target.value || null, page: 1 })} />
        ))}
        <Input type="date" aria-label="Dari tanggal" value={f.dateFrom} onChange={(e) => setF({ dateFrom: e.target.value || null, page: 1 })} />
        <Input type="date" aria-label="Sampai tanggal" value={f.dateTo} onChange={(e) => setF({ dateTo: e.target.value || null, page: 1 })} />
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Dokumen tidak ditemukan" description="Coba longgarkan kriteria pencarian." />
      ) : (
        <>
          <ul className="divide-y rounded-lg border">
            {rows.map((d) => (
              <li key={d.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/dokumen/${d.id}`} className="block truncate text-sm font-medium hover:underline">{d.name}</Link>
                  <p className="text-xs text-muted-foreground">{d.docType ?? "Dokumen"} · versi {d.currentVersion} · {d.docDate ? formatDate(d.docDate) : formatDateTime(d.createdAt)}</p>
                </div>
                <StatusBadge meta={documentStatus[d.status]} />
                <Button size="sm" variant="outline" render={<Link href={`/dokumen/${d.id}`} />}>Detail</Button>
                <DocumentActions id={d.id} version={d.currentVersion} name={d.name} />
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} dokumen · halaman {f.page} dari {pages}</span>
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
