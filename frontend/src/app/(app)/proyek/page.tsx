"use client";

import Link from "next/link";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { Plus } from "lucide-react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClientFilter, useClientNames } from "@/components/app/client-filter";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useProjectsList } from "@/lib/api/generated/endpoints/projects/projects";
import type { ProjectsListIntakeStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { intakeStatus, projectStatus } from "@/lib/format/status";

const INTAKES = Object.keys(intakeStatus) as ProjectsListIntakeStatus[];

const GRID = "md:grid-cols-[minmax(0,1fr)_12rem_6.5rem]";

export default function ProjectsPage() {
  const [f, setF] = useQueryStates({ q: parseAsString.withDefault(""), intake: parseAsString.withDefault(""), clientId: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const q = useProjectsList({ page: f.page, clientId: f.clientId || undefined, pageSize: 20, q: f.q || undefined, intakeStatus: (f.intake || undefined) as ProjectsListIntakeStatus | undefined });
  const clientName = useClientNames();
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Proyek" description="Kerja sama dengan klien dan kelengkapan intake-nya."
        actions={<Can I="create" a="Project"><Button render={<Link href="/proyek/baru" />}><Plus /> Proyek baru</Button></Can>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input className="flex-1" placeholder="Cari nama atau kode proyek" aria-label="Cari proyek" value={f.q} onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        <ClientFilter value={f.clientId} onChange={(v) => setF({ clientId: v || null, page: 1 })} />
        <select aria-label="Filter intake" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.intake} onChange={(e) => setF({ intake: e.target.value || null, page: 1 })}>
          <option value="">Semua intake</option>
          {INTAKES.map((s) => <option key={s} value={s}>{intakeStatus[s].label}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada proyek" />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Proyek", "Status"]} />
          <ul className="space-y-2">
            {rows.map((p) => (
              <li key={p.id}>
                <Link href={`/proyek/${p.id}`} className={rowClass(GRID)}>
                <div className="min-w-0">
                  <p className="font-medium">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.projectCode}{clientName.get(p.clientId) ? ` · ${clientName.get(p.clientId)}` : ""}</p>
                </div>
                <StatusCell>
                  <StatusBadge meta={projectStatus[p.status]} />
                  <StatusBadge meta={intakeStatus[p.intakeStatus]} />
                </StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} proyek · halaman {f.page} dari {pages}</span>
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
