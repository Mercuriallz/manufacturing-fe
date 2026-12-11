"use client";

import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { BpomCreateDialog } from "@/features/bpom/bpom-create-dialog";
import { useBpomList } from "@/lib/api/generated/endpoints/bpom/bpom";
import Link from "next/link";
import { bpomStatus } from "@/lib/format/status";
import { EntityTasks } from "@/features/tasks/entity-tasks";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { ProductEditDialog } from "@/features/master/product-edit-dialog";
import { useDocumentsList } from "@/lib/api/generated/endpoints/documents/documents";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BomEditor } from "@/features/inventory/material-check";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  useProductsAvailableTransitions, useProductsGet, useProductsSampleResponse, useProductsSamples, useProductsTransition,
} from "@/lib/api/generated/endpoints/products/products";
import type { SampleResponseDtoResult } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { sampleResult, sampleStatus } from "@/lib/format/status";
import { invalidateResource } from "@/lib/query-keys";

function SampleResponseForm({ productId }: { productId: string }) {
  const qc = useQueryClient();
  const m = useProductsSampleResponse();
  const [result, setResult] = useState<SampleResponseDtoResult>("disetujui");
  const [docId, setDocId] = useState("");
  const docs = useDocumentsList({ entityType: "products", entityId: productId, pageSize: 100 });
  const [error, setError] = useState<unknown>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    try {
      await m.mutateAsync({ id: productId, data: {
        result, clientResponseDate: String(fd.get("date")), revisionNotes: String(fd.get("notes") ?? "").trim() || undefined,
        approvalDocId: result === "disetujui" ? docId || undefined : undefined,
      } });
      await invalidateResource(qc, "products");
      toast.success("Tanggapan klien dicatat");
    } catch (err) { setError(err); }
  }
  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-3 rounded-lg border p-4">
      <p className="text-sm font-medium">Catat tanggapan klien</p>
      <div className="space-y-1.5">
        <Label htmlFor="result">Hasil</Label>
        <select id="result" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={result} onChange={(e) => setResult(e.target.value as SampleResponseDtoResult)}>
          <option value="disetujui">Disetujui</option><option value="revisi">Revisi</option><option value="ditolak">Ditolak</option>
        </select>
      </div>
      {result === "disetujui" && (
        <div className="space-y-1.5">
          <Label htmlFor="ba-doc">Berita Acara Persetujuan Sampel *</Label>
          <select id="ba-doc" required className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={docId} onChange={(e) => setDocId(e.target.value)}>
            <option value="">{(docs.data?.data.data ?? []).length ? "Pilih dokumen" : "Belum ada dokumen: unggah dulu di tab Dokumen"}</option>
            {(docs.data?.data.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <p className="text-xs text-muted-foreground">Unggah Berita Acara di tab Dokumen produk, lalu pilih di sini.</p>
        </div>
      )}
      <div className="space-y-1.5"><Label htmlFor="date">Tanggal tanggapan *</Label><Input id="date" name="date" type="date" required /></div>
      <div className="space-y-1.5"><Label htmlFor="notes">Catatan revisi</Label><Textarea id="notes" name="notes" maxLength={2000} /></div>
      {error != null && <BlockedReasons error={error} />}
      <Button type="submit" size="sm" disabled={m.isPending}>{m.isPending ? "Menyimpan…" : "Simpan tanggapan"}</Button>
    </form>
  );
}

function ProductBpom({ productId, productName }: { productId: string; productName: string }) {
  const q = useBpomList({ productId, pageSize: 50 });
  const [creating, setCreating] = useState(false);
  const rows = q.data?.data.data ?? [];
  return (
    <div className="space-y-3">
      <Can I="create" a="BpomNotification"><div className="flex justify-end"><Button size="sm" variant="outline" onClick={() => setCreating(true)}>Pengajuan BPOM baru</Button></div></Can>
      {q.isPending ? <PageSkeleton rows={2} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada pengajuan BPOM" description="Setiap produk punya data BPOM dan riwayatnya sendiri." />
      ) : (
        <ul className="space-y-2">
          {rows.map((b) => (
            <li key={b.id}>
              <Link href={`/bpom/${b.id}`} className="flex items-start justify-between gap-3 rounded-lg border p-3 hover:bg-muted/50">
                <div>
                  <p className="text-sm font-medium">{b.notificationNo ? `No. ${b.notificationNo}` : "Belum bernomor"}{b.isActive ? " · aktif" : ""}</p>
                  <p className="text-xs text-muted-foreground">Pengajuan {formatDate(b.submittedDate)} · pemberitahuan {formatDate(b.noticeDate)}</p>
                </div>
                <StatusBadge meta={bpomStatus[b.status]} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {creating && <BpomCreateDialog fixedProduct={{ id: productId, name: productName }} onClose={() => setCreating(false)} />}
    </div>
  );
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useProductsGet(id);
  const transitions = useProductsAvailableTransitions(id);
  const samples = useProductsSamples(id);
  const run = useProductsTransition();
  const [editing, setEditing] = useState(false);
  if (detail.isPending) return <PageSkeleton />;
  const p = detail.data?.data;
  if (detail.isError || !p) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{p.name} <StatusBadge meta={sampleStatus[p.sampleStatus]} /></span>}
        description={`${p.productCode}${p.category ? ` · ${p.category}` : ""}`}
        actions={<div className="flex flex-wrap gap-2"><Can I="update" a="Product"><Button variant="outline" size="sm" onClick={() => setEditing(true)}>Ubah data</Button></Can><TransitionActions data={transitions.data?.data} isLoading={transitions.isPending}
          onRun={async (action, note) => { const r = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateResource(qc, "products"); return r; }} /></div>}
      />
      <Tabs defaultValue="sampel">
        <TabsList>
          <TabsTrigger value="sampel">Sampel</TabsTrigger><TabsTrigger value="rincian">Rincian</TabsTrigger><TabsTrigger value="bom">BOM</TabsTrigger>
          <TabsTrigger value="bpom">BPOM</TabsTrigger><TabsTrigger value="dokumen">Dokumen</TabsTrigger><TabsTrigger value="tugas">Tugas</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="sampel" className="space-y-4 pt-4">
          {samples.isPending ? <PageSkeleton rows={2} /> : samples.isError ? <ErrorState error={samples.error} /> : samples.data.data.length === 0 ? (
            <EmptyState title="Belum ada iterasi sampel" description="Iterasi dibuat saat sampel dikirim ke klien." />
          ) : (
            <ol className="space-y-2">
              {samples.data.data.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-3 rounded-lg border p-3 text-sm">
                  <div>
                    <p className="font-medium">Iterasi {s.iterationNo}</p>
                    <p className="text-xs text-muted-foreground">
                      Dikirim {s.sentDate ? formatDate(s.sentDate) : "–"} · Tanggapan {s.clientResponseDate ? formatDate(s.clientResponseDate) : "–"}
                    </p>
                    {s.revisionNotes && <p className="mt-1">{s.revisionNotes}</p>}
                  </div>
                  <StatusBadge meta={s.result ? sampleResult[s.result] : undefined} />
                </li>
              ))}
            </ol>
          )}
          {p.sampleStatus === "menunggu" && (
            <Can I="update" a="Product"><SampleResponseForm productId={id} /></Can>
          )}
        </TabsContent>
        <TabsContent value="rincian" className="pt-4">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-muted-foreground">Referensi formula</dt><dd>{p.formulaRef ?? "–"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Masa simpan</dt><dd>{p.shelfLifeMonths ? `${p.shelfLifeMonths} bulan` : "–"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Spesifikasi</dt><dd>{p.specification ?? "–"}</dd></div>
          </dl>
        </TabsContent>
        <TabsContent value="bom" className="pt-4"><BomEditor productId={id} /></TabsContent>
        <TabsContent value="bpom" className="pt-4"><ProductBpom productId={id} productName={p.name} /></TabsContent>
        <TabsContent value="dokumen" className="pt-4">
          <DocumentList entityType="products" entityId={id}
            actions={<Can I="create" a="Document"><EvidenceUploader link={{ entityType: "products", entityId: id }} docType="dokumen_produk" docCategory="produk" label="Unggah dokumen" /></Can>} />
        </TabsContent>
        <TabsContent value="tugas" className="pt-4"><EntityTasks entity={{ type: "products", id, label: p.name }} /></TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="products" entityId={id} /></TabsContent>
      </Tabs>
      {editing && <ProductEditDialog product={p} onClose={() => setEditing(false)} />}
    </>
  );
}
