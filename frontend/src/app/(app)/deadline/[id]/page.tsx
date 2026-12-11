"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDeadlinesCancel, useDeadlinesFulfill, useDeadlinesGet, useDeadlinesReschedule } from "@/lib/api/generated/endpoints/deadlines/deadlines";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { deadlineStatus, taskStatus } from "@/lib/format/status";
import { invalidateDeadlines } from "@/lib/query-keys";
import { DeadlineChip } from "@/components/app/deadline-chip";
import { DEADLINE_ENTITY_LABEL, entityHref } from "@/features/deadlines/entity-maps";

export default function DeadlineDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useDeadlinesGet(id);
  const reschedule = useDeadlinesReschedule();
  const fulfill = useDeadlinesFulfill();
  const cancel = useDeadlinesCancel();
  const [error, setError] = useState<unknown>(null);
  if (detail.isPending) return <PageSkeleton />;
  const d = detail.data?.data;
  if (detail.isError || !d) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  const open = d.status === "berjalan" || d.status === "terlewat";
  const href = entityHref(d.entityType, d.entityId);

  async function act(fn: () => Promise<unknown>, ok: string) {
    setError(null);
    try { await fn(); await invalidateDeadlines(qc); toast.success(ok); } catch (e) { setError(e); }
  }
  async function onReschedule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await act(() => reschedule.mutateAsync({ id, data: { eventDate: String(fd.get("eventDate")), note: String(fd.get("note")).trim() } }), "Tanggal peristiwa dikoreksi, jatuh tempo dihitung ulang");
  }

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{d.rule.name} <StatusBadge meta={deadlineStatus[d.status]} />{open && <DeadlineChip due={d.dueDate} daysLeft={d.daysLeft} />}</span>}
        description={`${d.rule.code} · jatuh tempo ${formatDate(d.dueDate)}${d.daysLeft !== null ? (d.daysLeft >= 0 ? ` (${d.daysLeft} hari lagi)` : ` (terlambat ${-d.daysLeft} hari)`) : ""}`}
      />
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 sm:grid-cols-4">
        <div><dt className="text-xs text-muted-foreground">Terkait</dt><dd className="text-sm font-medium">{href ? <Link className="underline-offset-2 hover:underline" href={href}>{DEADLINE_ENTITY_LABEL[d.entityType] ?? d.entityType} #{d.entityId}</Link> : `${d.entityType} #${d.entityId}`}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Tanggal peristiwa</dt><dd className="text-sm font-medium">{formatDate(d.eventDate)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Jatuh tempo</dt><dd className="text-sm font-medium">{formatDate(d.dueDate)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Dipenuhi</dt><dd className="text-sm font-medium">{formatDate(d.fulfilledAt)}</dd></div>
      </dl>
      {d.tasksByDeadline.length > 0 && (
        <div className="mb-4">
          <p className="mb-2 text-sm font-medium">Tugas terkait</p>
          <ul className="space-y-2">
            {d.tasksByDeadline.map((t) => (
              <li key={t.id}><Link href={`/tugas/${t.id}`} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm hover:bg-muted/50">
                <span>{t.title}</span><span className="flex items-center gap-2">{t.isOverdue && <span className="text-xs font-medium text-red-700">Terlambat</span>}<StatusBadge meta={taskStatus[t.status]} /></span>
              </Link></li>
            ))}
          </ul>
        </div>
      )}
      {open && (
        <Can I="update" a="Deadline">
          <div className="mb-4 space-y-4 rounded-lg border p-4">
            <form onSubmit={onReschedule} className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
              <div className="space-y-1.5"><Label htmlFor="r-date">Koreksi tanggal peristiwa</Label><Input id="r-date" name="eventDate" type="date" required defaultValue={d.eventDate.slice(0, 10)} /></div>
              <div className="space-y-1.5"><Label htmlFor="r-note">Alasan koreksi *</Label><Input id="r-note" name="note" required maxLength={500} /></div>
              <Button type="submit" variant="outline" size="sm" disabled={reschedule.isPending}>Hitung ulang</Button>
            </form>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={fulfill.isPending} onClick={() => act(() => fulfill.mutateAsync({ id, data: {} }), "Deadline ditandai terpenuhi")}>Tandai terpenuhi</Button>
              <Button size="sm" variant="outline" disabled={cancel.isPending} onClick={() => {
                const reason = window.prompt("Alasan pembatalan deadline:");
                if (reason?.trim()) void act(() => cancel.mutateAsync({ id, data: { reason: reason.trim() } }), "Deadline dibatalkan");
              }}>Batalkan</Button>
            </div>
            {error != null && <BlockedReasons error={error} />}
          </div>
        </Can>
      )}
      <p className="mb-2 text-sm font-medium">Riwayat</p>
      <ActivityTimeline entityType="deadlines" entityId={id} />
    </>
  );
}
