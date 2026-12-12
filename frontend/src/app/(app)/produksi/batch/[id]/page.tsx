"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentActions } from "@/components/app/document-actions";
import { DocumentList } from "@/components/app/document-list";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DelayReasonDialog, EditBatchDialog, ExcessApprovalDialog, QcEditDialog, RetainedSampleDialog,
} from "@/features/production/batch-dialogs";
import {
  useBatchesAvailableTransitions, useBatchesGet, useBatchesTransition, useProductionGet,
} from "@/lib/api/generated/endpoints/production/production";
import { useQcAvailableTransitions, useQcTransition } from "@/lib/api/generated/endpoints/qc/qc";
import type { ProductionBatchDtoQcRecordsItem } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate, formatQty } from "@/lib/format";
import { batchActionLabel, batchStatus, complaintStatus, complaintType, qcActionLabel, qcStatus } from "@/lib/format/status";
import { invalidateProduction } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

/** Aksi satu percobaan QC; daftar aksi dan alasan penolakannya datang dari backend. */
function QcActions({ id }: { id: string }) {
  const qc = useQueryClient();
  const transitions = useQcAvailableTransitions(id);
  const run = useQcTransition();
  return (
    <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={qcActionLabel}
      onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateProduction(qc); return x; }} />
  );
}

export default function BatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useBatchesGet(id);
  const transitions = useBatchesAvailableTransitions(id);
  const run = useBatchesTransition();
  const record = useProductionGet(detail.data?.data.productionRecordId ?? "", { query: { enabled: !!detail.data } });
  const [dialog, setDialog] = useState<"plan" | "result" | "delay" | "excess" | "retained" | null>(null);
  const [qcEdit, setQcEdit] = useState<ProductionBatchDtoQcRecordsItem | null>(null);
  if (detail.isPending) return <PageSkeleton />;
  const b = detail.data?.data;
  if (detail.isError || !b) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  const q = record.data?.data.quantities;
  const inProgress = b.status === "produksi" || b.status === "tertunda";
  const showExcess = !!q && q.excess !== "0" && !q.excessApproved && ["selesai", "menunggu_qc", "lulus"].includes(b.status);
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">Batch {b.batchNo} <StatusBadge meta={batchStatus[b.status]} /></span>}
        description={`${b.product.name} · ${b.client.legalName}`}
        actions={
          <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={batchActionLabel}
            onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateProduction(qc); return x; }} />
        }
      />
      {dialog === "plan" && <EditBatchDialog batch={b} mode="plan" onClose={() => setDialog(null)} />}
      {dialog === "result" && <EditBatchDialog batch={b} mode="result" onClose={() => setDialog(null)} />}
      {dialog === "delay" && <DelayReasonDialog batch={b} onClose={() => setDialog(null)} />}
      {dialog === "excess" && <ExcessApprovalDialog batch={b} onClose={() => setDialog(null)} />}
      {dialog === "retained" && <RetainedSampleDialog batchId={b.id} onClose={() => setDialog(null)} />}
      {qcEdit && <QcEditDialog batchId={b.id} record={qcEdit} onClose={() => setQcEdit(null)} />}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="PO"><Link className="underline-offset-2 hover:underline" href={`/po/${b.po.id}`}>{b.po.poNo}</Link></Field>
        <Field label="Kesiapan produksi"><Link className="underline-offset-2 hover:underline" href={`/produksi/${b.productionRecordId}`}>Buka item PO</Link></Field>
        <Field label="Tanggal produksi">{b.productionDate ? formatDate(b.productionDate) : "Belum diisi"}</Field>
        <Field label="Qty rencana">{formatQty(b.qtyPlanned, "")}</Field>
        <Field label="Qty aktual">{b.qtyActual ? formatQty(b.qtyActual, "") : "–"}</Field>
        <Field label="Penyebab kendala">{b.delayReason ? `${b.delayReason.name}${b.delayNote ? ` · ${b.delayNote}` : ""}` : "–"}</Field>
        <Field label="Persetujuan kelebihan">{b.excessClientApproved ? "Disetujui klien" : "–"}</Field>
        <Field label="Catatan deviasi">{b.deviationNotes ?? "–"}</Field>
      </dl>
      <Can I="update" a="ProductionBatch">
        <div className="mb-4 flex flex-wrap gap-2">
          {b.status === "menunggu" && <Button size="sm" variant="outline" onClick={() => setDialog("plan")}>Ubah rencana</Button>}
          {inProgress && <Button size="sm" variant="outline" onClick={() => setDialog("result")}>Catat qty aktual</Button>}
          {inProgress && <Button size="sm" variant="outline" onClick={() => setDialog("delay")}>Penyebab kendala</Button>}
          {showExcess && <Button size="sm" variant="outline" onClick={() => setDialog("excess")}>Catat persetujuan kelebihan</Button>}
        </div>
      </Can>
      {q && q.excess !== "0" && (
        <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="status">
          Qty aktual item PO melebihi pesanan sebesar {q.excess} (toleransi ±{q.tolerancePct}%{q.outsideTolerance ? ", di luar toleransi" : ""}).
          {q.excessApproved ? " Persetujuan klien sudah dicatat." : " Kelebihan menunggu persetujuan klien."}
        </p>
      )}
      <Tabs defaultValue="qc">
        <TabsList>
          <TabsTrigger value="qc">QC ({b.qcRecords.length})</TabsTrigger>
          <TabsTrigger value="retained">Retained sample ({b.retainedSamples.length})</TabsTrigger>
          <TabsTrigger value="komplain">Komplain ({b.complaints.length})</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="qc" className="space-y-2 pt-4">
          {b.qcRecords.length === 0 && <p className="text-sm text-muted-foreground">Belum ada pemeriksaan. QC dibuka saat Batch diajukan ke QC.</p>}
          {b.qcRecords.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">Percobaan {r.attemptNo} <StatusBadge meta={qcStatus[r.status]} /></p>
                <p className="text-xs text-muted-foreground">{r.qcDate ? `Diperiksa ${formatDate(r.qcDate)}` : "Tanggal belum diisi"}{r.result ? ` · ${r.result}` : ""}</p>
              </div>
              {r.resultDocId && <DocumentActions id={r.resultDocId} version={1} name="hasil QC" />}
              {(r.status === "menunggu" || r.status === "pemeriksaan") && (
                <Can I="update" a="QcRecord"><Button size="sm" variant="outline" onClick={() => setQcEdit(r)}>Isi hasil</Button></Can>
              )}
              <QcActions id={r.id} />
            </div>
          ))}
        </TabsContent>
        <TabsContent value="retained" className="space-y-2 pt-4">
          <Can I="create" a="RetainedSample">
            <Button size="sm" variant="outline" onClick={() => setDialog("retained")}>Catat retained sample</Button>
          </Can>
          {b.retainedSamples.length === 0 && <p className="text-sm text-muted-foreground">Belum ada retained sample.</p>}
          {b.retainedSamples.map((s) => (
            <div key={s.id} className="rounded-lg border p-3 text-sm">
              Qty {formatQty(s.qty, "")} · disimpan sampai {s.retainUntil ? formatDate(s.retainUntil) : "–"}
            </div>
          ))}
        </TabsContent>
        <TabsContent value="komplain" className="space-y-2 pt-4">
          {b.complaints.length === 0 && <p className="text-sm text-muted-foreground">Belum ada komplain untuk Batch ini.</p>}
          {b.complaints.map((c) => (
            <Link key={c.id} href={`/komplain/${c.id}`} className="flex flex-wrap items-center gap-3 rounded-lg border p-3 hover:bg-muted/50">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{c.ticketNo}</p>
                <p className="text-xs text-muted-foreground">{complaintType[c.type]} · {formatDate(c.reportedDate)}</p>
              </div>
              <StatusBadge meta={complaintStatus[c.status]} />
            </Link>
          ))}
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4"><DocumentList entityType="production_batches" entityId={id} /></TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="production_batches" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
