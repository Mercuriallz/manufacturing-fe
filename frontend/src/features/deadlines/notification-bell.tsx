"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNotificationsList, useNotificationsRead, useNotificationsReadAll, useNotificationsUnread } from "@/lib/api/generated/endpoints/notifications/notifications";
import { formatDateTime } from "@/lib/format";
import { invalidateDeadlines } from "@/lib/query-keys";
import { entityHref } from "./entity-maps";

const POLL = { query: { refetchInterval: 60_000 } };

/** Lonceng notifikasi in-app: pengingat dan eskalasi deadline milik pengguna yang login. */
export function NotificationBell() {
  const qc = useQueryClient();
  const unread = useNotificationsUnread(POLL);
  const list = useNotificationsList({ pageSize: 10 }, POLL);
  const read = useNotificationsRead();
  const readAll = useNotificationsReadAll();
  const count = unread.data?.data.count ?? 0;
  const rows = list.data?.data.data ?? [];

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="icon" className="relative" aria-label={count > 0 ? `Notifikasi, ${count} belum dibaca` : "Notifikasi"} />}>
        <Bell />
        {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-medium text-white">{count > 99 ? "99+" : count}</span>}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-medium">Notifikasi</p>
          <Button variant="ghost" size="sm" disabled={count === 0 || readAll.isPending} onClick={async () => { await readAll.mutateAsync(); await invalidateDeadlines(qc); }}>Tandai semua dibaca</Button>
        </div>
        {rows.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Belum ada notifikasi.</p>
        ) : (
          <ul className="max-h-96 divide-y overflow-y-auto">
            {rows.map((n) => {
              const href = n.deadlineId ? `/deadline/${n.deadlineId}` : entityHref(n.entityType, n.entityId);
              const body = (
                <>
                  <p className={n.readAt ? "text-sm text-muted-foreground" : "text-sm font-medium"}>{n.message}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(n.sentAt ?? n.createdAt)}</p>
                </>
              );
              const onOpen = async () => { if (!n.readAt) { await read.mutateAsync({ id: n.id }); await invalidateDeadlines(qc); } };
              return (
                <li key={n.id}>
                  {href ? <Link href={href} onClick={onOpen} className="block px-3 py-2 hover:bg-muted/50">{body}</Link> : <button type="button" onClick={onOpen} className="block w-full px-3 py-2 text-left hover:bg-muted/50">{body}</button>}
                </li>
              );
            })}
          </ul>
        )}
        <div className="border-t p-1.5 text-center"><Link href="/notifikasi" className="block rounded px-2 py-1 text-sm hover:bg-muted/50">Lihat semua notifikasi</Link></div>
      </PopoverContent>
    </Popover>
  );
}
