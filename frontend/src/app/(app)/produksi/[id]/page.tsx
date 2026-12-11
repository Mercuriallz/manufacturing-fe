"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { DeadlineChip } from "@/components/app/deadline-chip";
import { DocumentActions } from "@/components/app/document-actions";
import { DocumentList } from "@/components/app/document-list";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreateBatchDialog } from "@/features/production/batch-dialogs";
import { ReadinessCheckDialog } from "@/features/production/readiness-dialogs";
import {
  useProductionAvailableTransitions, useProductionGet, useProductionRefresh, useProductionSetReadiness, useProductionTransition,
} from "@/lib/api/generated/endpoints/production/production";
import type { ProductionRecordDtoChecksItem } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { useRouter } from "next/navigation";
import { formatDate, formatQty } from "@/lib/format";
import { batchStatus, poType, productionActionLabel, productionStatus } from "@/lib/format/status";
import { invalidateProduction } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function ProductionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useProductionGet(id);
  const transitions = useProductionAvailableTransitions(id);
  const run = useProductionTransition();
  const refresh = useProductionRefresh();
  const setReadiness = useProductionSetReadiness();
  const [dialog, setDialog] = useState<ProductionRecordDtoChecksItem | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [newBatch, setNewBatch] = useState(false);
  const router = useRouter();
  if (detail.isPending) return <PageSkeleton />;
  const r = detail.data?.data;
  if (detail.isError || !r) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  const editable = r.status === "menunggu";
  async function unset(c: ProductionRecordDtoChecksItem) {
    setError(null);
    try {
      await setReadiness.mutateAsync({ id, checkId: c.id, data: { met: false } });
      await invalidateProduction(qc);
      toast.success("Centang dibatalkan.");
    } catch (e) { setError(e); }
  }
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">Kesiapan {r.po.poNo} · {r.product.name} <StatusBadge meta={productionStatus[r.status]} />{r.deadline && r.deadline.status !== "terpenuhi" && <DeadlineChip due={r.deadline.dueDate} daysLeft={r.deadline.daysLeft} />}</span>}
        description={r.client.legalName}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {editable && (
              <Can I="update" a="ProductionRecord">
                <Button size="sm" variant="outline" disabled={refresh.isPending} onClick={async () => { await refresh.mutateAsync({ id }); await invalidateProduction(qc); toast.success("Prasyarat otomatis diperbarui."); }}>Perbarui prasyarat otomatis</Button>
              </Can>
            )}
            <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={productionActionLabel}
              onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateProduction(qc); return x; }} />
          </div>
        }
      />
      {newBatch && <CreateBatchDialog recordId={id} onClose={() => setNewBatch(false)} onCreated={(bid) => router.push(`/produksi/batch/${bid}`)} />}
      {dialog && <ReadinessCheckDialog recordId={id} check={dialog} onClose={() => setDialog(null)} />}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="PO"><Link className="underline-offset-2 hover:underline" href={`/po/${r.po.id}`}>{r.po.poNo}</Link> <span className="text-xs font-normal text-muted-foreground">{poType[r.po.poType as keyof typeof poType] ?? r.po.poType}</span></Field>
        <Field label="Produk"><Link className="underline-offset-2 hover:underline" href={`/produk/${r.product.id}`}>{r.product.name}</Link></Field>
        <Field label="Qty PO">{formatQty(r.poItem.qtyOrdered, r.poItem.uom)}</Field>
        <Field label="Prasyarat wajib">{r.summary.met} dari {r.summary.required} terpenuhi</Field>
        <Field label="Siap sejak">{r.readyAt ? formatDate(r.readyAt) : "Belum"}</Field>
        <Field label={`Batas selesai${r.deadline ? ` (${r.deadline.ruleCode}, 30 HK)` : ""}`}>{r.targetFinish ? formatDate(r.targetFinish) : "–"}</Field>
      </dl>
      {r.packagingIssue && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{r.packagingIssue} Kemasan khusus wajib disetujui (desain dan biaya) sebelum Siap Produksi.</p>
        </div>
      )}
      {error != null && <div className="mb-4"><BlockedReasons error={error} /></div>}
      <Tabs defaultValue="checklist">
        <TabsList>
          <TabsTrigger value="checklist">Checklist ({r.summary.met}/{r.summary.required})</TabsTrigger>
          <TabsTrigger value="batch">Batch ({r.batches.length})</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="checklist" className="pt-4">
          <ul className="space-y-2">
            {r.checks.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                {c.isMet ? <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-label="Terpenuhi" /> : <Circle className="size-5 shrink-0 text-muted-foreground" aria-label="Belum terpenuhi" />}
                <div className="min-w-0 flex-1">
                  <p className={c.isMet ? "text-sm font-medium" : "text-sm"}>{c.label}{!c.isRequired && <span className="ml-2 text-xs text-muted-foreground">(opsional)</span>}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.isMet ? `Terpenuhi ${c.metAt ? formatDate(c.metAt) : ""}` : "Belum terpenuhi"}
                    {c.evidenceRequired && !c.isMet && c.canSetManually ? " · butuh bukti" : ""}
                  </p>
                </div>
                <Badge variant="secondary" className="font-normal">{c.canSetManually ? (c.autoEvent ? "Manual (modul stok belum ada)" : "Manual") : "Dihitung sistem"}</Badge>
                {c.evidenceDocId && <DocumentActions id={c.evidenceDocId} version={1} name="bukti kesiapan" />}
                {editable && c.canSetManually && (
                  <Can I="update" a="ProductionRecord">
                    {c.isMet
                      ? <Button size="sm" variant="ghost" disabled={setReadiness.isPending} onClick={() => unset(c)}>Batalkan centang</Button>
                      : <Button size="sm" variant="outline" onClick={() => { setError(null); setDialog(c); }}>Catat terpenuhi</Button>}
                  </Can>
                )}
              </li>
            ))}
          </ul>
        </TabsContent>
        <TabsContent value="batch" className="space-y-3 pt-4">
          <dl className="grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
            <Field label="Qty PO">{formatQty(r.quantities.ordered, r.poItem.uom)}</Field>
            <Field label="Qty direncanakan">{formatQty(r.quantities.planned, r.poItem.uom)}</Field>
            <Field label="Qty aktual (selesai)">{formatQty(r.quantities.actual, r.poItem.uom)}</Field>
            <Field label="Selisih">{r.quantities.shortage !== "0" ? `Kurang ${r.quantities.shortage}` : r.quantities.excess !== "0" ? `Lebih ${r.quantities.excess}` : "Sesuai"}</Field>
          </dl>
          {(r.status === "siap" || r.status === "produksi") && (
            <Can I="create" a="ProductionBatch"><Button size="sm" onClick={() => setNewBatch(true)}>Tambah Batch</Button></Can>
          )}
          {r.batches.length === 0 && <p className="text-sm text-muted-foreground">Belum ada Batch. Batch dapat dibuat setelah item siap produksi.</p>}
          <ul className="space-y-2">
            {r.batches.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                <Link className="font-medium underline-offset-2 hover:underline" href={`/produksi/batch/${b.id}`}>{b.batchNo}</Link>
                <StatusBadge meta={batchStatus[b.status]} />
                <span className="text-xs text-muted-foreground">Rencana {formatQty(b.qtyPlanned, r.poItem.uom)}{b.qtyActual ? ` · aktual ${formatQty(b.qtyActual, r.poItem.uom)}` : ""}{b.productionDate ? ` · ${formatDate(b.productionDate)}` : ""}</span>
              </li>
            ))}
          </ul>
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4"><DocumentList entityType="production_records" entityId={id} /></TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="production_records" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
