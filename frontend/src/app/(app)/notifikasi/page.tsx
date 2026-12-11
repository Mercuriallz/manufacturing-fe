"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { parseAsBoolean, parseAsInteger, useQueryStates } from "nuqs";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { DEADLINE_ENTITY_LABEL, entityHref } from "@/features/deadlines/entity-maps";
import { useNotificationsList, useNotificationsRead, useNotificationsReadAll, useNotificationsUnread } from "@/lib/api/generated/endpoints/notifications/notifications";
import { formatDateTime } from "@/lib/format";
import { invalidateDeadlines } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

/** Semua notifikasi in-app milik pengguna (pengingat deadline, eskalasi, dan pemberitahuan alur kerja). */
export default function NotificationsPage() {
  const qc = useQueryClient();
  const [f, setF] = useQueryStates({ unread: parseAsBoolean.withDefault(false), page: parseAsInteger.withDefault(1) });
  const q = useNotificationsList({ page: f.page, pageSize: 20, unread: f.unread ? "true" : undefined });
  const count = useNotificationsUnread().data?.data.count ?? 0;
  const read = useNotificationsRead();
  const readAll = useNotificationsReadAll();
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader
        title="Notifikasi"
        description={count > 0 ? `${count} belum dibaca.` : "Semua notifikasi sudah dibaca."}
        actions={<Button size="sm" variant="outline" disabled={count === 0 || readAll.isPending} onClick={async () => { await readAll.mutateAsync(); await invalidateDeadlines(qc); }}>Tandai semua dibaca</Button>}
      />
      <label className="mb-4 flex h-9 items-center gap-2 text-sm">
        <input type="checkbox" checked={f.unread} onChange={(e) => setF({ unread: e.target.checked || null, page: 1 })} /> Hanya yang belum dibaca
      </label>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title={f.unread ? "Tidak ada yang belum dibaca" : "Belum ada notifikasi"} description="Pengingat deadline dan pemberitahuan alur kerja muncul di sini." />
      ) : (
        <>
          <ul className="space-y-2">
            {rows.map((n) => {
              const href = n.deadlineId ? `/deadline/${n.deadlineId}` : entityHref(n.entityType, n.entityId);
              const label = n.deadlineId ? "Deadline" : n.entityType ? DEADLINE_ENTITY_LABEL[n.entityType] : null;
              const onOpen = async () => { if (!n.readAt) { await read.mutateAsync({ id: n.id }); await invalidateDeadlines(qc); } };
              const body = (
                <>
                  <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-red-600")} />
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm", n.readAt ? "text-muted-foreground" : "font-medium")}>{n.message}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{label ? `${label} · ` : ""}{formatDateTime(n.sentAt ?? n.createdAt)}{n.readAt ? "" : " · belum dibaca"}</p>
                  </div>
                </>
              );
              const cls = "flex w-full items-start gap-3 rounded-lg border p-3 text-left hover:bg-muted/50";
              return (
                <li key={n.id}>
                  {href ? <Link href={href} onClick={onOpen} className={cls}>{body}</Link> : <button type="button" onClick={onOpen} className={cls}>{body}</button>}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} notifikasi · halaman {f.page} dari {pages}</span>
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
