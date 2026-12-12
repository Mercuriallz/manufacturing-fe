"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { CommunicationEditDialog, FollowUpDialog } from "@/features/communications/communication-dialogs";
import { useCommunicationsList } from "@/lib/api/generated/endpoints/communications/communications";
import type { CommunicationLogDto, CommunicationsListParams, TaskDtoStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { communicationChannel, communicationDirection, communicationTopic, taskStatus } from "@/lib/format/status";

/**
 * Linimasa catatan komunikasi. Dipakai di halaman /komunikasi dan tab Komunikasi pada detail klien.
 * Aksi (ubah, jadikan tindak lanjut) hanya tampil bagi yang boleh mengubah; backend tetap memeriksanya.
 */
export function CommunicationList({ params, showClient = true }: { params: CommunicationsListParams; showClient?: boolean }) {
  const query = useCommunicationsList(params);
  const [edit, setEdit] = useState<CommunicationLogDto | null>(null);
  const [follow, setFollow] = useState<CommunicationLogDto | null>(null);
  if (query.isPending) return <PageSkeleton />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  const rows = query.data.data.data;
  if (rows.length === 0) return <EmptyState title="Belum ada catatan komunikasi" description="Catat percakapan dengan klien agar riwayatnya bisa dilacak." />;
  return (
    <>
      <ul className="space-y-2">
        {rows.map((c) => (
          <li key={c.id} className="rounded-lg border bg-card p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-medium">{communicationChannel[c.channel.kind] ?? c.channel.kind}</span>
              <span className="text-muted-foreground">{communicationDirection[c.direction]}</span>
              <span className="rounded bg-muted px-1.5 py-0.5 text-xs">{communicationTopic[c.topic]}</span>
              <span className="text-muted-foreground">{formatDateTime(c.occurredAt)}</span>
              {showClient && c.client && <Link href={`/klien/${c.client.id}`} className="underline-offset-2 hover:underline">{c.client.legalName}</Link>}
              {c.contact && <span className="text-muted-foreground">· {c.contact.name}</span>}
            </div>
            {c.subject && <p className="mt-2 font-medium">{c.subject}</p>}
            <p className="mt-1 whitespace-pre-wrap text-sm">{c.summary}</p>
            {c.attachments.length > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">Lampiran: {c.attachments.map((a) => a.name).join(", ")}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Dicatat oleh {c.user?.name ?? "–"}</span>
              {c.followUpTask && (
                <span className="flex items-center gap-1">
                  · Tugas: {c.followUpTask.title}
                  <StatusBadge meta={taskStatus[c.followUpTask.status as TaskDtoStatus]} />
                  {c.followUpTask.dueDate && <span>batas {formatDate(c.followUpTask.dueDate)}</span>}
                </span>
              )}
              <span className="ml-auto flex gap-1">
                <Can I="update" a="CommunicationLog">
                  <Button size="sm" variant="ghost" onClick={() => setEdit(c)}>Ubah</Button>
                  {!c.followUpTask && <Button size="sm" variant="outline" onClick={() => setFollow(c)}>Jadikan tindak lanjut</Button>}
                </Can>
              </span>
            </div>
          </li>
        ))}
      </ul>
      {edit && <CommunicationEditDialog log={edit} onClose={() => setEdit(null)} />}
      {follow && <FollowUpDialog log={follow} onClose={() => setFollow(null)} />}
    </>
  );
}
