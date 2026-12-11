"use client";

import Link from "next/link";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { Plus } from "lucide-react";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { TaskFormDialog } from "@/features/tasks/task-form-dialog";
import { useUserDirectory } from "@/features/users/use-user-directory";
import { useTasksList } from "@/lib/api/generated/endpoints/tasks/tasks";
import type { TasksListOverdue, TasksListStatus } from "@/lib/api/generated/model";
import { Can, useCanUnrestricted } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { taskStatus } from "@/lib/format/status";

const STATUSES = Object.keys(taskStatus) as TasksListStatus[];

/** Tugas Saya: backend sudah membatasi daftar sesuai scope (PIC hanya `assigned`). */
const GRID = "md:grid-cols-[minmax(0,1fr)_12rem_6.5rem]";

export default function TasksPage() {
  // Direktur dan Manager Ops melihat semua tugas (scope `all`); peran lain hanya tugas miliknya.
  const allTasks = useCanUnrestricted()("read", "Task");
  const directory = useUserDirectory();
  const [creating, setCreating] = useState(false);
  const [f, setF] = useQueryStates({
    q: parseAsString.withDefault(""),
    status: parseAsString.withDefault(""),
    overdue: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
  });
  const q = useTasksList({
    page: f.page, pageSize: 20, q: f.q || undefined,
    status: (f.status || undefined) as TasksListStatus | undefined,
    overdue: (f.overdue || undefined) as TasksListOverdue | undefined,
  });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;

  return (
    <>
      <PageHeader title={allTasks ? "Semua Tugas" : "Tugas Saya"} description={allTasks ? "Seluruh pekerjaan beserta PIC, status, dan bukti penyelesaiannya." : "Pekerjaan beserta PIC, status, dan bukti penyelesaiannya."}
        actions={<Can I="create" a="Task"><Button onClick={() => setCreating(true)}><Plus /> Tugas baru</Button></Can>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input className="flex-1" placeholder="Cari judul tugas" aria-label="Cari tugas" value={f.q}
          onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        <select aria-label="Filter status" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.status}
          onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{taskStatus[s].label}</option>)}
        </select>
        <select aria-label="Filter keterlambatan" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.overdue}
          onChange={(e) => setF({ overdue: e.target.value || null, page: 1 })}>
          <option value="">Semua</option>
          <option value="true">Terlambat</option>
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada tugas" description="Tugas yang ditugaskan kepada Anda akan muncul di sini." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Tugas", "Status"]} />
          <ul className="space-y-2">
            {rows.map((t) => (
              <li key={t.id}>
                <Link href={`/tugas/${t.id}`} className={rowClass(GRID)}>
                <div className="min-w-0">
                  <p className="font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">
                    PIC {directory.nameOf(t.picUserId)} · {t.startDate ? `mulai ${formatDate(t.startDate)}` : "belum dijadwalkan"}
                    {t.evidenceRequired ? " · wajib bukti" : ""}
                  </p>
                </div>
                <StatusCell>
                  <StatusBadge meta={taskStatus[t.status]} />
                  {t.isOverdue && <span className="text-xs font-medium text-red-700 dark:text-red-300">Terlambat</span>}
                </StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} tugas · halaman {f.page} dari {pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={f.page <= 1} onClick={() => setF({ page: f.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={f.page >= pages} onClick={() => setF({ page: f.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        </>
      )}
          {creating && <TaskFormDialog onClose={() => setCreating(false)} />}
    </>
  );
}
