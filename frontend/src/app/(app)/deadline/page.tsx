"use client";

import Link from "next/link";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { DeadlineChip } from "@/components/app/deadline-chip";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { DeadlineCalendar } from "@/features/deadlines/deadline-calendar";
import { DEADLINE_ENTITY_LABEL } from "@/features/deadlines/entity-maps";
import { useDeadlineRulesList, useDeadlinesList } from "@/lib/api/generated/endpoints/deadlines/deadlines";
import type { DeadlinesListStatus } from "@/lib/api/generated/model";
import { formatDate } from "@/lib/format";
import { deadlineStatus } from "@/lib/format/status";

const GRID = "md:grid-cols-[minmax(0,1fr)_7.5rem_9rem_6.5rem]";
const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";

export default function DeadlinesPage() {
  const [f, setF] = useQueryStates({
    view: parseAsString.withDefault("daftar"), scope: parseAsString.withDefault("open"), status: parseAsString.withDefault(""),
    rule: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1),
  });
  const rules = useDeadlineRulesList();
  const q = useDeadlinesList(
    { page: f.page, pageSize: 20, scope: f.status || f.scope === "all" ? "all" : "open", status: (f.status || undefined) as DeadlinesListStatus | undefined, ruleCode: f.rule || undefined },
    { query: { enabled: f.view === "daftar" } },
  );
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Deadline" description="Tenggat kontraktual dan SLA. Tanggal jatuh tempo dihitung sistem dari tanggal peristiwa; status “terlewat” juga ditentukan sistem." />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="inline-flex rounded-md border p-0.5" role="group" aria-label="Tampilan">
          {(["daftar", "kalender"] as const).map((v) => (
            <Button key={v} size="sm" variant={f.view === v ? "default" : "ghost"} aria-pressed={f.view === v} onClick={() => setF({ view: v === "daftar" ? null : v })}>
              {v === "daftar" ? "Daftar" : "Kalender"}
            </Button>
          ))}
        </div>
        {f.view === "daftar" && (
          <>
            <select aria-label="Cakupan" className={SELECT} value={f.status ? "all" : f.scope} disabled={!!f.status} onChange={(e) => setF({ scope: e.target.value, page: 1 })}>
              <option value="open">Yang masih berjalan</option><option value="all">Semua, termasuk selesai dan dibatalkan</option>
            </select>
            <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
              <option value="">Semua status</option>
              {Object.entries(deadlineStatus).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select aria-label="Filter aturan" className={SELECT} value={f.rule} onChange={(e) => setF({ rule: e.target.value || null, page: 1 })}>
              <option value="">Semua aturan</option>
              {(rules.data?.data ?? []).map((r) => <option key={r.id} value={r.code}>{r.code} · {r.name}</option>)}
            </select>
          </>
        )}
      </div>
      {f.view === "kalender" ? <DeadlineCalendar /> : q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada deadline" description="Deadline muncul saat peristiwa pemicunya tercatat, misalnya Notifikasi BPOM diterbitkan." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Deadline", "Sisa waktu", "Status"]} />
          <ul className="space-y-2">
            {rows.map((d) => (
              <li key={d.id}>
                <Link href={`/deadline/${d.id}`} className={rowClass(GRID)}>
                  <div className="min-w-0">
                    <p className="font-medium">{d.rule.name} <span className="text-xs font-normal text-muted-foreground">{d.rule.code}</span></p>
                    <p className="text-xs text-muted-foreground">
                      {DEADLINE_ENTITY_LABEL[d.entityType] ?? d.entityType} #{d.entityId} · peristiwa {formatDate(d.eventDate)} · jatuh tempo {formatDate(d.dueDate)}
                    </p>
                  </div>
                  <div>{d.status === "berjalan" || d.status === "terlewat" ? <DeadlineChip due={d.dueDate} daysLeft={d.daysLeft} /> : <span className="text-sm text-muted-foreground">–</span>}</div>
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
