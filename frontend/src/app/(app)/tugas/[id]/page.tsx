"use client";

import { use } from "react";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTaskDetail } from "@/features/tasks/hooks";
import { formatDate, formatDateTime } from "@/lib/format";
import { taskStatus } from "@/lib/format/status";

export default function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { detail, task, transitions, transitionsLoading, runTransition } = useTaskDetail(id);
  if (detail.isPending) return <PageSkeleton />;
  if (detail.isError || !task) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{task.title} <StatusBadge meta={taskStatus[task.status]} /></span>}
        description={[task.isOverdue ? "Terlambat" : null, task.startDate ? `Mulai ${formatDate(task.startDate)}` : null].filter(Boolean).join(" · ")}
        actions={<TransitionActions data={transitions} isLoading={transitionsLoading} onRun={runTransition} />}
      />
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
        <TabsContent value="rincian" className="pt-4">
          <dl className="grid gap-4 sm:grid-cols-2 text-sm">
            <div><dt className="text-xs text-muted-foreground">Kode aktivitas</dt><dd>{task.activityCode ?? "–"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Selesai pada</dt><dd>{task.completedAt ? formatDateTime(task.completedAt) : "–"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Alasan keterlambatan</dt><dd>{task.delayNote ?? "–"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Terkait</dt><dd>{task.entityType} #{task.entityId}</dd></div>
          </dl>
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="tasks" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
