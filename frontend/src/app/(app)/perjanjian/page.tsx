"use client";

import Link from "next/link";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { AgreementCreateDialog } from "@/features/master/agreement-dialogs";
import { Can } from "@/lib/auth/session";
import { Input } from "@/components/ui/input";
import { ClientFilter, useClientNames } from "@/components/app/client-filter";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useAgreementsList } from "@/lib/api/generated/endpoints/agreements/agreements";
import type { AgreementsListSignStatus } from "@/lib/api/generated/model";
import { formatDate } from "@/lib/format";
import { agreementStatus } from "@/lib/format/status";

const STATUSES = Object.keys(agreementStatus) as AgreementsListSignStatus[];

const GRID = "md:grid-cols-[minmax(0,1fr)_12rem_6.5rem]";

export default function AgreementsPage() {
  const [f, setF] = useQueryStates({ q: parseAsString.withDefault(""), status: parseAsString.withDefault(""), expiring: parseAsString.withDefault(""), clientId: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1) });
  const [creating, setCreating] = useState(false);
  const q = useAgreementsList({
    page: f.page, pageSize: 20, clientId: f.clientId || undefined, q: f.q || undefined,
    signStatus: (f.status || undefined) as AgreementsListSignStatus | undefined,
    expiringWithinDays: f.expiring ? Number(f.expiring) : undefined,
  });
  const clientName = useClientNames();
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Perjanjian" description="Perjanjian kerja sama, klausul, dan addendum." actions={<Can I="create" a="Agreement"><Button size="sm" onClick={() => setCreating(true)}>Perjanjian baru</Button></Can>} />
      {creating && <AgreementCreateDialog onClose={() => setCreating(false)} />}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input className="flex-1" placeholder="Cari nomor perjanjian" aria-label="Cari perjanjian" value={f.q} onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        <ClientFilter value={f.clientId} onChange={(v) => setF({ clientId: v || null, page: 1 })} />
        <select aria-label="Filter status" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{agreementStatus[s].label}</option>)}
        </select>
        <select aria-label="Filter masa berlaku" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.expiring} onChange={(e) => setF({ expiring: e.target.value || null, page: 1 })}>
          <option value="">Semua masa berlaku</option>
          <option value="30">Berakhir ≤ 30 hari</option><option value="90">Berakhir ≤ 90 hari</option><option value="180">Berakhir ≤ 180 hari</option>
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada perjanjian" />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Perjanjian", "Status"]} />
          <ul className="space-y-2">
            {rows.map((a) => (
              <li key={a.id}>
                <Link href={`/perjanjian/${a.id}`} className={rowClass(GRID)}>
                <div className="min-w-0">
                  <p className="font-medium">{a.agreementNo}</p>
                  <p className="text-xs text-muted-foreground">{clientName.get(a.project.clientId) ? `${clientName.get(a.project.clientId)} · ` : ""}{a.startDate ? formatDate(a.startDate) : "–"} s.d. {a.endDate ? formatDate(a.endDate) : "–"}</p>
                </div>
                <StatusCell><StatusBadge meta={agreementStatus[a.signStatus]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} perjanjian · halaman {f.page} dari {pages}</span>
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
