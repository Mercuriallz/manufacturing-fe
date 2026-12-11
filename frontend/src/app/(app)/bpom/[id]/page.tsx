"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BpomEditDialog } from "@/features/bpom/bpom-edit-dialog";
import { EntityTasks } from "@/features/tasks/entity-tasks";
import { useUserDirectory } from "@/features/users/use-user-directory";
import { useBpomAvailableTransitions, useBpomGet, useBpomTransition } from "@/lib/api/generated/endpoints/bpom/bpom";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { bpomStatus, deadlineStatus, sampleStatus } from "@/lib/format/status";
import { invalidateBpom } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function BpomDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useBpomGet(id);
  const transitions = useBpomAvailableTransitions(id);
  const run = useBpomTransition();
  const directory = useUserDirectory();
  const [editing, setEditing] = useState(false);
  if (detail.isPending) return <PageSkeleton />;
  const b = detail.data?.data;
  if (detail.isError || !b) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  const dl = b.firstProductionDeadline;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">Notifikasi BPOM · {b.product.name} <StatusBadge meta={bpomStatus[b.status]} /></span>}
        description={b.notificationNo ? `No. ${b.notificationNo}` : "Belum bernomor"}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Can I="update" a="BpomNotification">
              {b.status !== "tidak_lanjut" && <Button size="sm" variant="outline" onClick={() => setEditing(true)}><Pencil /> Ubah data</Button>}
            </Can>
            <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending}
              onRun={async (action, note) => { const r = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateBpom(qc); return r; }} />
          </div>
        }
      />

      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <dl className="grid grid-cols-2 gap-3 rounded-lg border p-4">
          <Field label="Produk"><Link className="underline-offset-2 hover:underline" href={`/produk/${b.product.id}`}>{b.product.name}</Link></Field>
          <Field label="Status sampel produk">{sampleStatus[b.product.sampleStatus]?.label}</Field>
          <Field label="PIC">{b.picUser?.name ?? directory.nameOf(b.picUserId)}</Field>
          <Field label="Pengajuan aktif">{b.isActive ? "Ya" : "Tidak"}</Field>
          <Field label="Tanggal pengajuan">{formatDate(b.submittedDate)}</Field>
          <Field label="Tanggal pemberitahuan">{formatDate(b.noticeDate)}</Field>
          <Field label="Tanggal terbit (dokumen)">{formatDate(b.issuedDate)}</Field>
          <Field label="Masa berlaku s.d.">{formatDate(b.expiryDate)}</Field>
        </dl>
        <div className="rounded-lg border p-4">
          <p className="text-sm font-medium">Deadline produksi pertama (DL-01)</p>
          {dl ? (
            <div className="mt-2 space-y-1 text-sm">
              <p>Jatuh tempo <span className="font-medium">{formatDate(dl.dueDate)}</span> <StatusBadge meta={deadlineStatus[dl.status]} /></p>
              {dl.daysLeft !== null && <p className="text-muted-foreground">{dl.daysLeft >= 0 ? `${dl.daysLeft} hari lagi` : `terlambat ${-dl.daysLeft} hari`}</p>}
              <Link href={`/deadline/${dl.id}`} className="text-xs underline-offset-2 hover:underline">Lihat deadline</Link>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Belum ada. Deadline dibuat sistem saat Notifikasi BPOM diterbitkan, dihitung 6 bulan dari tanggal pemberitahuan.</p>
          )}
        </div>
      </div>

      <Tabs defaultValue="tugas">
        <TabsList>
          <TabsTrigger value="tugas">Tugas</TabsTrigger><TabsTrigger value="dokumen">Dokumen</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="tugas" className="pt-4"><EntityTasks entity={{ type: "bpom_notifications", id, label: b.product.name }} /></TabsContent>
        <TabsContent value="dokumen" className="pt-4">
          <DocumentList entityType="bpom_notifications" entityId={id}
            actions={<Can I="create" a="Document"><EvidenceUploader link={{ entityType: "bpom_notifications", entityId: id }} docType="dokumen_bpom" docCategory="produk" label="Unggah dokumen BPOM" /></Can>} />
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="bpom_notifications" entityId={id} /></TabsContent>
      </Tabs>
      {editing && <BpomEditDialog bpom={b} onClose={() => setEditing(false)} />}
    </>
  );
}
