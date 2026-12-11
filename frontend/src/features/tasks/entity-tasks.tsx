"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { useUserDirectory } from "@/features/users/use-user-directory";
import { useTasksList } from "@/lib/api/generated/endpoints/tasks/tasks";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { taskStatus } from "@/lib/format/status";
import { TaskFormDialog, type TaskEntity } from "./task-form-dialog";

/** Tab Tugas pada detail klien/produk/proyek: pekerjaan yang menempel pada entitas itu + tombol tugas baru. */
export function EntityTasks({ entity }: { entity: TaskEntity }) {
  const q = useTasksList({ entityType: entity.type, entityId: entity.id, pageSize: 50 });
  const directory = useUserDirectory();
  const [open, setOpen] = useState(false);
  const rows = q.data?.data.data ?? [];
  return (
    <div className="space-y-3">
      <Can I="create" a="Task">
        <div className="flex justify-end"><Button size="sm" variant="outline" onClick={() => setOpen(true)}><Plus /> Tugas baru</Button></div>
      </Can>
      {q.isPending ? <PageSkeleton rows={2} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada tugas" description="Tugas yang menempel pada data ini akan muncul di sini." />
      ) : (
        <ul className="space-y-2">
          {rows.map((t) => (
            <li key={t.id}>
              <Link href={`/tugas/${t.id}`} className="flex items-start justify-between gap-3 rounded-lg border p-3 hover:bg-muted/50">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">PIC {directory.nameOf(t.picUserId)}{t.startDate ? ` · mulai ${formatDate(t.startDate)}` : ""}</p>
                </div>
                <StatusBadge meta={taskStatus[t.status]} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {open && <TaskFormDialog entity={entity} onClose={() => setOpen(false)} />}
    </div>
  );
}
