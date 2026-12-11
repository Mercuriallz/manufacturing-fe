"use client";

import Link from "next/link";
import { use, useState } from "react";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssignDialog } from "@/features/tasks/assign-dialog";
import { DelayReasonCard } from "@/features/tasks/delay-reason-card";
import { useTaskDetail } from "@/features/tasks/hooks";
import { ENTITY_HREF } from "@/features/tasks/task-form-dialog";
import { useUserDirectory } from "@/features/users/use-user-directory";
import { Button } from "@/components/ui/button";
import { useCan } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { taskStatus } from "@/lib/format/status";

export default function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { detail, task, transitions, transitionsLoading, runTransition } = useTaskDetail(id);
  const directory = useUserDirectory();
  const canDelegate = useCan()("delegate", "Task");
  const canUpdate = useCan()("update", "Task");
  const [assigning, setAssigning] = useState(false);
  if (detail.isPending) return <PageSkeleton />;
  if (detail.isError || !task) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{task.title} <StatusBadge meta={taskStatus[task.status]} /></span>}
        description={[task.isOverdue ? "Terlambat" : null, task.startDate ? `Mulai ${formatDate(task.startDate)}` : null].filter(Boolean).join(" · ")}
        actions={<>{canDelegate && task.status !== "selesai" && task.status !== "batal" && <Button variant="outline" onClick={() => setAssigning(true)}>Ubah PIC</Button>}<TransitionActions data={transitions} isLoading={transitionsLoading} onRun={runTransition} /></>}
      />
      {task.status !== "selesai" && task.status !== "batal" && (
        <DelayReasonCard key={`${task.delayReasonId}-${task.delayNote}`} task={task} canEdit={canUpdate} />
      )}
      <Tabs defaultValue="bukti">
        <TabsList>
          <TabsTrigger value="bukti">Bukti ({task.evidenceCount})</TabsTrigger>
          <TabsTrigger value="rincian">Rincian</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="bukti" className="pt-4">
          {task.evidenceRequired && task.evidenceCount === 0 && (
            <p className="mb-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              Tugas ini wajib bukti sebelum dapat diselesaikan.
            </p>
          )}
          <DocumentList entityType="tasks" entityId={id}
            actions={<EvidenceUploader link={{ entityType: "tasks", entityId: id }} docType="bukti_tugas" docCategory="operasional" />} />
        </TabsContent>
        <TabsContent value="rincian" className="space-y-4 pt-4">
          <dl className="grid gap-4 sm:grid-cols-2 text-sm">
            <div><dt className="text-xs text-muted-foreground">PIC</dt><dd>{directory.nameOf(task.picUserId)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Tanggal mulai</dt><dd>{task.startDate ? formatDate(task.startDate) : "–"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Selesai pada</dt><dd>{task.completedAt ? formatDateTime(task.completedAt) : "–"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Wajib bukti</dt><dd>{task.evidenceRequired ? "Ya" : "Tidak"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Catatan penyebab tertunda</dt><dd>{task.delayNote ?? "–"}</dd></div>
            <div>
              <dt className="text-xs text-muted-foreground">Terkait</dt>
              <dd>{ENTITY_HREF[task.entityType] ? <Link className="hover:underline" href={`${ENTITY_HREF[task.entityType]}/${task.entityId}`}>{task.entityType} #{task.entityId}</Link> : `${task.entityType} #${task.entityId}`}</dd>
            </div>
          </dl>
          <div>
            <h3 className="mb-2 text-sm font-medium">Riwayat penunjukan PIC</h3>
            <ul className="divide-y rounded-lg border text-sm">
              {task.taskAssignmentsByTask.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <span className="font-medium">{directory.nameOf(a.assigneeId)}</span>
                  <span className="text-xs text-muted-foreground">
                    ditunjuk {formatDateTime(a.assignedAt)}{a.assignedBy ? ` oleh ${directory.nameOf(a.assignedBy)}` : ""}{a.endedAt ? ` · berakhir ${formatDateTime(a.endedAt)}` : " · aktif"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="tasks" entityId={id} /></TabsContent>
      </Tabs>
          {assigning && <AssignDialog taskId={id} currentPicId={task.picUserId} onClose={() => setAssigning(false)} />}
    </>
  );
}
