"use client";

import Link from "next/link";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { ComplaintDialog } from "@/features/complaints/complaint-dialogs";
import { useComplaintsList } from "@/lib/api/generated/endpoints/complaints/complaints";
import type { ComplaintsListStatus, ComplaintsListType } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { complaintStatus, complaintType } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const GRID = "md:grid-cols-[8.5rem_minmax(0,1.2fr)_8rem_minmax(0,1fr)_7rem_9rem_5.5rem]";

export default function ComplaintsPage() {
  const [f, setF] = useQueryStates({
    status: parseAsString.withDefault(""), type: parseAsString.withDefault(""), scope: parseAsString.withDefault(""),
    q: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1),
  });
  const [creating, setCreating] = useState(false);
  const query = useComplaintsList({
    page: f.page, pageSize: 20, q: f.q || undefined,
    status: (f.status || undefined) as ComplaintsListStatus | undefined,
    type: (f.type || undefined) as ComplaintsListType | undefined,
    open: f.scope === "open" ? "1" : undefined,
    outsideWindow: f.scope === "outside" ? "1" : undefined,
  });
  const rows = query.data?.data.data ?? [];
  const meta = query.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Komplain"
        description="Tiket keluhan klien yang terhubung ke PO, Batch, dan penyerahan."
        actions={<Can I="create" a="Complaint"><Button size="sm" onClick={() => setCreating(true)}>Komplain baru</Button></Can>}
      />
      {creating && <ComplaintDialog onClose={() => setCreating(false)} />}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <input aria-label="Cari tiket" placeholder="Cari nomor tiket atau uraian…" className={`${SELECT} sm:w-64`} value={f.q}
          onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        <select aria-label="Filter status" className={SELECT} value={f.status} onChange={(e) => setF({ status: e.target.value || null, page: 1 })}>
          <option value="">Semua status</option>
          {Object.entries(complaintStatus).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select aria-label="Filter jenis" className={SELECT} value={f.type} onChange={(e) => setF({ type: e.target.value || null, page: 1 })}>
          <option value="">Semua jenis</option>
          {Object.entries(complaintType).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Filter cakupan" className={SELECT} value={f.scope} onChange={(e) => setF({ scope: e.target.value || null, page: 1 })}>
          <option value="">Semua tiket</option>
          <option value="open">Hanya yang terbuka</option>
          <option value="outside">Di luar batas klaim</option>
        </select>
      </div>
      {query.isPending ? <PageSkeleton /> : query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada komplain" description="Buat tiket saat klien menyampaikan keluhan setelah penyerahan." />
      ) : (
        <>
          <ListHeader grid={GRID} cols={["Tiket", "Klien", "Jenis", "PO / Batch", "Tanggal", "Status"]} />
          <ul className="space-y-2">
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={`/komplain/${c.id}`} className={rowClass(GRID)}>
                  <p className="font-medium">{c.ticketNo}</p>
                  <p className="min-w-0 text-sm">{c.client.legalName}</p>
                  <p className="text-sm">{complaintType[c.type]}</p>
                  <p className="min-w-0 text-sm">{[c.po?.poNo, c.batch?.batchNo].filter(Boolean).join(" · ") || "–"}</p>
                  <p className="text-sm">{formatDate(c.reportedDate)}</p>
                  <StatusCell>
                    <StatusBadge meta={complaintStatus[c.status]} />
                    {!c.withinClaimWindow && <span className="ml-1 text-xs text-destructive">di luar batas</span>}
                  </StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} tiket · halaman {f.page} dari {pages}</span>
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
