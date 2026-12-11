"use client";

import Link from "next/link";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useDeadlinesList } from "@/lib/api/generated/endpoints/deadlines/deadlines";
import { formatDate } from "@/lib/format";
import { deadlineStatus } from "@/lib/format/status";
import { DEADLINE_ENTITY_LABEL } from "@/features/deadlines/entity-maps";

const GRID = "md:grid-cols-[minmax(0,1fr)_12rem_6.5rem]";

export default function DeadlinesPage() {
  const [f, setF] = useQueryStates({ scope: parseAsString.withDefault("open"), page: parseAsInteger.withDefault(1) });
  const q = useDeadlinesList({ page: f.page, pageSize: 20, scope: f.scope === "all" ? "all" : "open" });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Deadline" description="Tenggat kontraktual dan SLA. Tanggal jatuh tempo dihitung sistem dari tanggal peristiwa; status “terlewat” juga ditentukan sistem." />
      <div className="mb-4">
        <select aria-label="Cakupan" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.scope} onChange={(e) => setF({ scope: e.target.value, page: 1 })}>
          <option value="open">Yang masih berjalan</option><option value="all">Semua, termasuk selesai dan dibatalkan</option>
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada deadline" description="Deadline muncul saat peristiwa pemicunya tercatat, misalnya Notifikasi BPOM diterbitkan." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Deadline", "Status"]} />
          <ul className="space-y-2">
            {rows.map((d) => (
              <li key={d.id}>
                <Link href={`/deadline/${d.id}`} className={rowClass(GRID)}>
                <div className="min-w-0">
                  <p className="font-medium">{d.rule.name} <span className="text-xs font-normal text-muted-foreground">{d.rule.code}</span></p>
                  <p className="text-xs text-muted-foreground">
                    {DEADLINE_ENTITY_LABEL[d.entityType] ?? d.entityType} #{d.entityId} · peristiwa {formatDate(d.eventDate)} · jatuh tempo {formatDate(d.dueDate)}
                    {d.daysLeft !== null ? (d.daysLeft >= 0 ? ` (${d.daysLeft} hari lagi)` : ` (terlambat ${-d.daysLeft} hari)`) : ""}
                  </p>
                </div>
                <StatusCell><StatusBadge meta={deadlineStatus[d.status]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} deadline · halaman {f.page} dari {pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={f.page <= 1} onClick={() => setF({ page: f.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={f.page >= pages} onClick={() => setF({ page: f.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
