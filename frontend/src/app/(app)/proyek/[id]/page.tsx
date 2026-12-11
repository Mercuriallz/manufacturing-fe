"use client";

import Link from "next/link";
import { use } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { EntityTasks } from "@/features/tasks/entity-tasks";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProjectsAvailableTransitions, useProjectsGet, useProjectsTransition } from "@/lib/api/generated/endpoints/projects/projects";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { intakeStatus, projectStatus } from "@/lib/format/status";
import { invalidateResource } from "@/lib/query-keys";

export default function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useProjectsGet(id);
  const transitions = useProjectsAvailableTransitions(id);
  const run = useProjectsTransition();
  if (detail.isPending) return <PageSkeleton />;
  const p = detail.data?.data;
  if (detail.isError || !p) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{p.name} <StatusBadge meta={projectStatus[p.status]} /> <StatusBadge meta={intakeStatus[p.intakeStatus]} /></span>}
        description={`${p.projectCode}${p.startDate ? ` · mulai ${formatDate(p.startDate)}` : ""}`}
        actions={<TransitionActions data={transitions.data?.data} isLoading={transitions.isPending}
          onRun={async (action, note) => { const r = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateResource(qc, "projects"); await invalidateResource(qc, "tasks"); return r; }} />}
      />
      <Tabs defaultValue="ringkasan">
        <TabsList>
          <TabsTrigger value="ringkasan">Ringkasan</TabsTrigger><TabsTrigger value="produk">Produk</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger><TabsTrigger value="tugas">Tugas</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="ringkasan" className="pt-4">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-muted-foreground">PIC CS</dt><dd>{p.picCsId ? `Pengguna #${p.picCsId}` : "–"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">PIC Legal</dt><dd>{p.picLegalId ? `Pengguna #${p.picLegalId}` : "–"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">PIC Operasional</dt><dd>{p.picOpsId ? `Pengguna #${p.picOpsId}` : "–"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Catatan</dt><dd>{p.notes ?? "–"}</dd></div>
          </dl>
        </TabsContent>
        <TabsContent value="produk" className="pt-4">
          {p.projectProductsByProject.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada produk.</p> : (
            <ul className="divide-y rounded-lg border">
              {p.projectProductsByProject.map((pp) => (
                <li key={pp.productId} className="p-3 text-sm">
                  <Link className="font-medium hover:underline" href={`/produk/${pp.productId}`}>{pp.product.name}</Link>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4">
          <DocumentList entityType="projects" entityId={id}
            actions={<Can I="create" a="Document"><EvidenceUploader link={{ entityType: "projects", entityId: id }} docType="dokumen_proyek" docCategory="kerja_sama" label="Unggah dokumen" /></Can>} />
        </TabsContent>
        <TabsContent value="tugas" className="pt-4"><EntityTasks entity={{ type: "projects", id, label: p.name }} /></TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="projects" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
