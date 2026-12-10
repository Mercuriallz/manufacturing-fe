"use client";

import { Download, FileText } from "lucide-react";
import { useDocumentsList } from "@/lib/api/generated/endpoints/documents/documents";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime } from "@/lib/format";
import { documentStatus } from "@/lib/format/status";
import { StatusBadge } from "./status-badge";
import { EmptyState, ErrorState, PageSkeleton } from "./states";

/** Tab Dokumen: dokumen yang tertaut ke satu entitas. Unduh lewat endpoint backend (302 → presigned URL ≤ 15 menit). */
export function DocumentList({ entityType, entityId, actions }: { entityType: string; entityId: string; actions?: React.ReactNode }) {
  const q = useDocumentsList({ entityType, entityId, pageSize: 100 });
  return (
    <div className="space-y-3">
      {actions && <div className="flex justify-end">{actions}</div>}
      {q.isPending ? (
        <PageSkeleton rows={3} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.data.data.length === 0 ? (
        <EmptyState title="Belum ada dokumen" description="Dokumen yang ditautkan ke data ini akan muncul di sini." />
      ) : (
        <ul className="divide-y rounded-lg border">
          {q.data.data.data.map((d) => (
            <li key={d.id} className="flex items-center gap-3 p-3">
              <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{d.name}</p>
                <p className="text-xs text-muted-foreground">
                  {d.docType ?? "Dokumen"} · versi {d.currentVersion} · {d.docDate ? formatDate(d.docDate) : formatDateTime(d.createdAt)}
                </p>
              </div>
              <StatusBadge meta={documentStatus[d.status]} />
              <Button size="icon-sm" variant="ghost" aria-label={`Unduh ${d.name}`}
                render={<a href={`/api/v1/documents/${d.id}/versions/${d.currentVersion}/download`} target="_blank" rel="noreferrer" />}>
                <Download />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
