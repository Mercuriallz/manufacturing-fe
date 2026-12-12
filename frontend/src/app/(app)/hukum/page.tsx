"use client";

import Link from "next/link";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { LegalNoticeDialog } from "@/features/legal/legal-dialogs";
import { useLegalNoticesList } from "@/lib/api/generated/endpoints/legal-notices/legal-notices";
import type { LegalNoticesListNoticeType, LegalNoticesListStatus } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { legalNoticeStatus, legalNoticeType } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const GRID = "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_9rem_8rem_10rem_5.5rem]";

export default function LegalNoticesPage() {
  const [f, setF] = useQueryStates({
    status: parseAsString.withDefault(""), type: parseAsString.withDefault(""), scope: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
  });
  const [creating, setCreating] = useState(false);
  const query = useLegalNoticesList({
    page: f.page, pageSize: 20,
    status: (f.status || undefined) as LegalNoticesListStatus | undefined,
    noticeType: (f.type || undefined) as LegalNoticesListNoticeType | undefined,
    open: f.scope === "open" ? "1" : undefined,
  });
  const rows = query.data?.data.data ?? [];
  const meta = query.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Surat Hukum"
        description="Teguran, Force Majeure, dan pengakhiran kerja sama pada perjanjian. Disusun Legal, disetujui Direktur."
        actions={<Can I="create" a="LegalNotice"><Button size="sm" onClick={() => setCreating(true)}>Surat baru</Button></Can>}
      />
      {creating && <LegalNoticeDialog onClose={() => setCreating(false)} />}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {Object.entries(legalNoticeStatus).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select aria-label="Filter jenis" className={SELECT} value={f.type} onChange={(e) => setF({ type: e.target.value || null, page: 1 })}>
          <option value="">Semua jenis</option>
          {Object.entries(legalNoticeType).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Filter cakupan" className={SELECT} value={f.scope} onChange={(e) => setF({ scope: e.target.value || null, page: 1 })}>
          <option value="">Semua surat</option>
          <option value="open">Hanya yang belum selesai</option>
        </select>
      </div>
      {query.isPending ? <PageSkeleton /> : query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada surat hukum" description="Buat draf teguran, Force Majeure, atau pengakhiran dari perjanjian yang sudah ditandatangani." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Jenis", "Perjanjian / klien", "Tanggal peristiwa", "Batas", "Status"]} />
          <ul className="space-y-2">
            {rows.map((n) => (
              <li key={n.id}>
                <Link href={`/hukum/${n.id}`} className={rowClass(GRID)}>
                  <p className="font-medium">{legalNoticeType[n.noticeType]}</p>
                  <p className="min-w-0 text-sm">{n.agreement.agreementNo} · {n.agreement.project.client.legalName}</p>
                  <p className="text-sm">{n.eventDate ? formatDate(n.eventDate) : "Belum dicatat"}</p>
                  <p className="text-sm">{n.deadline ? formatDate(n.deadline.dueDate) : "–"}</p>
                  <StatusCell><StatusBadge meta={legalNoticeStatus[n.status]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} surat · halaman {f.page} dari {pages}</span>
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
