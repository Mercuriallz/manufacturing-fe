"use client";

import Link from "next/link";
import { use } from "react";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentActions } from "@/components/app/document-actions";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDocumentsGet } from "@/lib/api/generated/endpoints/documents/documents";
import { formatDate, formatDateTime } from "@/lib/format";
import { documentStatus } from "@/lib/format/status";

/** Tabel entitas → label dan halaman detailnya (bila ada). */
const ENTITY: Record<string, { label: string; href?: (id: string) => string }> = {
  clients: { label: "Klien", href: (id) => `/klien/${id}` },
  products: { label: "Produk", href: (id) => `/produk/${id}` },
  projects: { label: "Proyek", href: (id) => `/proyek/${id}` },
  agreements: { label: "Perjanjian", href: (id) => `/perjanjian/${id}` },
  purchase_orders: { label: "Purchase Order", href: (id) => `/po/${id}` },
  bpom_notifications: { label: "Notifikasi BPOM", href: (id) => `/bpom/${id}` },
  tasks: { label: "Tugas", href: (id) => `/tugas/${id}` },
  invoices: { label: "Invoice", href: (id) => `/keuangan/invoice/${id}` },
  invoice_requests: { label: "Permintaan invoice", href: (id) => `/keuangan/permintaan/${id}` },
  payments: { label: "Pembayaran", href: () => `/keuangan/pembayaran` },
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function DocumentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useDocumentsGet(id);
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data.data;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{d.name} <StatusBadge meta={documentStatus[d.status]} /></span>}
        description={`${d.docType ?? "Dokumen"} · versi terbaru ${d.currentVersion}`}
        actions={<DocumentActions id={d.id} version={d.currentVersion} name={d.name} />}
      />
      <Tabs defaultValue="info">
        <TabsList>
          <TabsTrigger value="info">Informasi</TabsTrigger>
          <TabsTrigger value="versi">Versi ({d.documentVersionsByDocument.length})</TabsTrigger>
          <TabsTrigger value="tautan">Tertaut ke ({d.documentLinksByDocument.length})</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="mt-4">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Jenis dokumen">{d.docType ?? "–"}</Field>
            <Field label="Kategori">{d.docCategory ?? "–"}</Field>
            <Field label="Nomor dokumen">{d.docNumber ?? "–"}</Field>
            <Field label="Tanggal dokumen">{d.docDate ? formatDate(d.docDate) : "–"}</Field>
            <Field label="Penerbit">{d.issuer ?? "–"}</Field>
            <Field label="Tingkat akses">{d.accessLevel === "legal_confidential" ? "Rahasia (Legal)" : "Internal"}</Field>
            <Field label="Diunggah">{formatDateTime(d.createdAt)}</Field>
          </dl>
        </TabsContent>

        <TabsContent value="versi" className="mt-4">
          <ul className="divide-y rounded-lg border">
            {d.documentVersionsByDocument.map((v) => (
              <li key={v.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Versi {v.versionNo}{v.versionNo === d.currentVersion && " (terbaru)"}</p>
                  <p className="text-xs text-muted-foreground">
                    {v.mimeType ?? "tipe tidak diketahui"} · {formatDateTime(v.uploadedAt)}{v.notes ? ` · ${v.notes}` : ""}
                  </p>
                </div>
                <DocumentActions id={d.id} version={v.versionNo} name={`${d.name} versi ${v.versionNo}`} />
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="tautan" className="mt-4">
          {d.documentLinksByDocument.length === 0 ? (
            <EmptyState title="Belum tertaut" description="Dokumen ini belum ditautkan ke data apa pun." />
          ) : (
            <ul className="divide-y rounded-lg border">
              {d.documentLinksByDocument.map((l) => {
                const e = ENTITY[l.entityType];
                return (
                  <li key={l.id} className="flex items-center gap-3 p-3 text-sm">
                    <span className="flex-1">{e?.label ?? l.entityType} #{l.entityId}</span>
                    {e?.href && <Link className="text-sm underline-offset-2 hover:underline" href={e.href(l.entityId)}>Buka detail</Link>}
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="riwayat" className="mt-4">
          <ActivityTimeline entityType="documents" entityId={d.id} />
        </TabsContent>
      </Tabs>
    </>
  );
}
