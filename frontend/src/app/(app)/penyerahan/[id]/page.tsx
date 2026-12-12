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
import { ComplaintDialog } from "@/features/complaints/complaint-dialogs";
import { DeliveryDialog, HandoverDialog } from "@/features/delivery/delivery-dialogs";
import { useDeliveryAvailableTransitions, useDeliveryGet, useDeliveryTransition } from "@/lib/api/generated/endpoints/delivery/delivery";
import { Can } from "@/lib/auth/session";
import { formatDate, formatQty } from "@/lib/format";
import { batchStatus, deliveryActionLabel, deliveryMethod, deliveryStatus } from "@/lib/format/status";
import { invalidateDelivery } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function DeliveryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useDeliveryGet(id);
  const transitions = useDeliveryAvailableTransitions(id);
  const run = useDeliveryTransition();
  const [dialog, setDialog] = useState<"edit" | "handover" | "complaint" | null>(null);
  if (detail.isPending) return <PageSkeleton />;
  const d = detail.data?.data;
  if (detail.isError || !d) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  const open = d.status !== "diterima";
  // Penyerahan dikirim baru bisa dicatat BA setelah dikirim; kelayakan selebihnya ditentukan backend.
  const canRecord = open && (d.method === "diambil_klien" || d.status === "dikirim");
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">Penyerahan {d.po.poNo} <StatusBadge meta={deliveryStatus[d.status]} /></span>}
        description={`${deliveryMethod[d.method]} · ${d.po.client.legalName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {d.status === "disiapkan" && <Can I="update" a="Delivery"><Button size="sm" variant="outline" onClick={() => setDialog("edit")}>Ubah</Button></Can>}
            {canRecord && <Can I="update" a="Delivery"><Button size="sm" variant="outline" onClick={() => setDialog("handover")}>{d.handover ? "Ubah BA Serah Terima" : "Catat BA Serah Terima"}</Button></Can>}
            {d.status === "diterima" && <Can I="create" a="Complaint"><Button size="sm" variant="outline" onClick={() => setDialog("complaint")}>Catat komplain</Button></Can>}
            <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={deliveryActionLabel}
              onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateDelivery(qc); return x; }} />
          </div>
        }
      />
      {dialog === "edit" && <DeliveryDialog delivery={d} onClose={() => setDialog(null)} />}
      {dialog === "complaint" && <ComplaintDialog presetDeliveryId={d.id} onClose={() => setDialog(null)} />}
      {dialog === "handover" && <HandoverDialog delivery={d} onClose={() => setDialog(null)} />}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="PO"><Link className="underline-offset-2 hover:underline" href={`/po/${d.po.id}`}>{d.po.poNo}</Link></Field>
        <Field label="Klien"><Link className="underline-offset-2 hover:underline" href={`/klien/${d.po.client.id}`}>{d.po.client.legalName}</Link></Field>
        <Field label="Metode">{deliveryMethod[d.method]}</Field>
        <Field label="Lokasi">{d.location || "–"}</Field>
        <Field label="Rencana">{d.plannedDate ? formatDate(d.plannedDate) : "–"}</Field>
        <Field label="Tanggal terima">{d.handover ? formatDate(d.handover.receivedDate) : "Belum"}</Field>
        <Field label="Penerima">{d.handover?.receiverName || "–"}</Field>
        <Field label="Batas klaim (DL-05)">{d.claimDeadline ? formatDate(d.claimDeadline.dueDate) : "Mulai setelah diterima"}</Field>
      </dl>
      <Tabs defaultValue="item">
        <TabsList>
          <TabsTrigger value="item">Item ({d.items.length})</TabsTrigger>
          <TabsTrigger value="ba">BA Serah Terima</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="item" className="pt-4">
          <ul className="space-y-2">
            {d.items.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                <div className="min-w-0 flex-1">
                  <Link className="font-medium underline-offset-2 hover:underline" href={`/produksi/batch/${i.batchId}`}>{i.batchNo}</Link>
                  <p className="text-xs text-muted-foreground">
                    Diserahkan {formatQty(i.qty)} {i.uom} · aktual Batch {formatQty(i.batchQtyActual)} · qty PO {formatQty(i.qtyOrdered)}
                  </p>
                </div>
                <StatusBadge meta={batchStatus[i.batchStatus as keyof typeof batchStatus]} />
              </li>
            ))}
          </ul>
        </TabsContent>
        <TabsContent value="ba" className="pt-4">
          {d.handover ? (
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">Diterima {formatDate(d.handover.receivedDate)} oleh {d.handover.receiverName}</p>
                <p className="text-xs text-muted-foreground">{d.handover.baDocId ? "BA terlampir" : "Tanpa BA"}</p>
              </div>
              {d.handover.baDocId && <DocumentActions id={d.handover.baDocId} version={1} name="BA Serah Terima" />}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">BA Serah Terima belum dicatat.</p>
          )}
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4"><DocumentList entityType="deliveries" entityId={id} /></TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="deliveries" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
