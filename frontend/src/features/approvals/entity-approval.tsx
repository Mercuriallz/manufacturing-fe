"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/app/status-badge";
import { useApprovalsGet, useApprovalsList } from "@/lib/api/generated/endpoints/approvals/approvals";
import type { ApprovalsListEntityType } from "@/lib/api/generated/model";
import { formatDateTime } from "@/lib/format";
import { approvalDecision, approvalStatus } from "@/lib/format/status";

/**
 * Status persetujuan terakhir sebuah entitas: siapa mengusulkan, siapa memutuskan, kapan, dan catatannya (BR-16 terlihat:
 * pengusul dan penyetuju selalu orang berbeda). Keputusan dibuat lewat tombol transisi entitas, bukan di sini.
 */
export function EntityApproval({ entityType, entityId }: { entityType: ApprovalsListEntityType; entityId: string }) {
  const list = useApprovalsList({ scope: "all", entityType, entityId, pageSize: 1 });
  const latest = list.data?.data.data[0];
  const detail = useApprovalsGet(latest?.id ?? "", { query: { enabled: !!latest } });
  if (!latest) return null;
  const d = detail.data?.data;
  return (
    <Card className="mb-4">
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
          Persetujuan <StatusBadge meta={approvalStatus[latest.status]} />
          {latest.canDecide && <span className="text-xs font-normal text-amber-700 dark:text-amber-300">Menunggu keputusan Anda</span>}
        </CardTitle>
        <CardDescription>
          Diajukan oleh {latest.proposerName}{latest.requestedAt ? ` · ${formatDateTime(latest.requestedAt)}` : ""}
        </CardDescription>
      </CardHeader>
      {d && d.records.length > 0 && (
        <CardContent>
          <ul className="space-y-1 text-sm">
            {d.records.map((r) => (
              <li key={r.id}>
                <span className="font-medium">{approvalDecision[r.decision]}</span> oleh {r.actorName} · {formatDateTime(r.decidedAt)}
                {r.notes && <span className="text-muted-foreground"> — “{r.notes}”</span>}
              </li>
            ))}
          </ul>
        </CardContent>
      )}
    </Card>
  );
}
