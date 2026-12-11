"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { EntityTasks } from "@/features/tasks/entity-tasks";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { ProjectAddProductDialog, ProjectEditDialog } from "@/features/master/project-dialogs";
import { useUsersDirectory } from "@/lib/api/generated/endpoints/users/users";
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
  const dirQ = useUsersDirectory({});
  const names = new Map((dirQ.data?.data.data ?? []).map((u) => [u.id, u.name]));
  const nameOf = (uid?: string | null) => (uid ? (names.get(uid) ?? `Pengguna #${uid}`) : "–");
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  if (detail.isPending) return <PageSkeleton />;
  const p = detail.data?.data;
  if (detail.isError || !p) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{p.name} <StatusBadge meta={projectStatus[p.status]} /> <StatusBadge meta={intakeStatus[p.intakeStatus]} /></span>}
        description={`${p.projectCode}${p.startDate ? ` · mulai ${formatDate(p.startDate)}` : ""}`}
        actions={<div className="flex flex-wrap gap-2"><Can I="update" a="Project"><Button variant="outline" size="sm" onClick={() => setEditing(true)}>Ubah data</Button></Can><TransitionActions data={transitions.data?.data} isLoading={transitions.isPending}
          onRun={async (action, note) => { const r = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateResource(qc, "projects"); await invalidateResource(qc, "tasks"); return r; }} /></div>}
      />
      <Tabs defaultValue="ringkasan">
        <TabsList>
          <TabsTrigger value="ringkasan">Ringkasan</TabsTrigger><TabsTrigger value="produk">Produk</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger><TabsTrigger value="tugas">Tugas</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="ringkasan" className="pt-4">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-muted-foreground">PIC CS</dt><dd>{nameOf(p.picCsId)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">PIC Legal</dt><dd>{nameOf(p.picLegalId)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">PIC Operasional</dt><dd>{nameOf(p.picOpsId)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Catatan</dt><dd>{p.notes ?? "–"}</dd></div>
          </dl>
        </TabsContent>
        <TabsContent value="produk" className="pt-4">
          <Can I="update" a="Project"><div className="mb-3 flex justify-end"><Button size="sm" variant="outline" onClick={() => setAdding(true)}>Tambah produk</Button></div></Can>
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
      {editing && <ProjectEditDialog project={p} onClose={() => setEditing(false)} />}
      {adding && <ProjectAddProductDialog project={p} onClose={() => setAdding(false)} />}
    </>
  );
}
