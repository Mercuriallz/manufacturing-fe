"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ComplaintEditDialog } from "@/features/complaints/complaint-dialogs";
import { useComplaintsAvailableTransitions, useComplaintsGet, useComplaintsTransition } from "@/lib/api/generated/endpoints/complaints/complaints";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { complaintActionLabel, complaintStatus, complaintType } from "@/lib/format/status";
import { invalidateComplaints } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function ComplaintDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useComplaintsGet(id);
  const transitions = useComplaintsAvailableTransitions(id);
  const run = useComplaintsTransition();
  const [editing, setEditing] = useState(false);
  if (detail.isPending) return <PageSkeleton />;
  const c = detail.data?.data;
  if (detail.isError || !c) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  const visibleType = ["kurang_qty", "kemasan_rusak", "cacat_terlihat"].includes(c.type);
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{c.ticketNo} <StatusBadge meta={complaintStatus[c.status]} /></span>}
        description={`${complaintType[c.type]} · ${c.client.legalName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {c.isOpen && <Can I="update" a="Complaint"><Button size="sm" variant="outline" onClick={() => setEditing(true)}>Ubah / isi hasil</Button></Can>}
            <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={complaintActionLabel}
              onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateComplaints(qc); return x; }} />
          </div>
        }
      />
      {editing && <ComplaintEditDialog complaint={c} onClose={() => setEditing(false)} />}
      {visibleType && !c.withinClaimWindow && (
        <p role="status" className="mb-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          Dilaporkan setelah batas klaim{c.claimDueDate ? ` (${formatDate(c.claimDueDate)})` : ""}. Tiket tetap diproses, tetapi ditandai di luar batas waktu.
        </p>
      )}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="Klien"><Link className="underline-offset-2 hover:underline" href={`/klien/${c.client.id}`}>{c.client.legalName}</Link></Field>
        <Field label="PO">{c.po ? <Link className="underline-offset-2 hover:underline" href={`/po/${c.po.id}`}>{c.po.poNo}</Link> : "–"}</Field>
        <Field label="Batch">{c.batch ? <Link className="underline-offset-2 hover:underline" href={`/produksi/batch/${c.batch.id}`}>{c.batch.batchNo}</Link> : "–"}</Field>
        <Field label="Penyerahan">{c.delivery ? <Link className="underline-offset-2 hover:underline" href={`/penyerahan/${c.delivery.id}`}>#{c.delivery.id}</Link> : "–"}</Field>
        <Field label="Tanggal komplain">{formatDate(c.reportedDate)}</Field>
        <Field label="Batas klaim (DL-05)">{visibleType ? (c.claimDueDate ? formatDate(c.claimDueDate) : "–") : "Tidak berlaku"}</Field>
        <Field label="Selesai">{c.resolvedDate ? formatDate(c.resolvedDate) : "Belum"}</Field>
      </dl>
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Uraian keluhan</p>
          <p className="whitespace-pre-wrap text-sm">{c.description}</p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">{c.status === "ditolak" ? "Alasan penolakan" : "Hasil penanganan"}</p>
          <p className="whitespace-pre-wrap text-sm">{c.resolution || "Belum diisi."}</p>
        </div>
      </div>
      <Tabs defaultValue="bukti">
        <TabsList>
          <TabsTrigger value="bukti">Bukti</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="bukti" className="space-y-3 pt-4">
          {c.type === "cacat_tersembunyi" && <p className="text-sm text-muted-foreground">Cacat tersembunyi wajib dilengkapi bukti pendukung sebelum diinvestigasi.</p>}
          {c.isOpen && (
            <Can I="update" a="Complaint">
              <EvidenceUploader link={{ entityType: "complaints", entityId: id }} docType="bukti_komplain" docCategory="operasional" label="Unggah bukti" />
            </Can>
          )}
          <DocumentList entityType="complaints" entityId={id} />
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="complaints" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
