"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { useApprovalsList } from "@/lib/api/generated/endpoints/approvals/approvals";
import type { ApprovalsListScope } from "@/lib/api/generated/model";
import { formatDateTime } from "@/lib/format";
import { approvalStatus } from "@/lib/format/status";

const HREF: Record<string, string> = { agreements: "/perjanjian", purchase_orders: "/po" };
const TABS: { value: ApprovalsListScope; label: string; empty: string }[] = [
  { value: "actionable", label: "Menunggu saya", empty: "Tidak ada yang menunggu keputusan Anda." },
  { value: "open", label: "Semua yang menunggu", empty: "Tidak ada permintaan yang sedang menunggu." },
  { value: "decided", label: "Sudah diputuskan", empty: "Belum ada permintaan yang diputuskan." },
];

/**
 * Approval Inbox. Daftar bersifat baca-saja: keputusan dibuat di halaman entitas (tombol transisi) supaya keputusan dan
 * status entitas selalu satu langkah. Pengusul tidak bisa memutuskan permintaannya sendiri (BR-16).
 */
export default function ApprovalInboxPage() {
  const [scope, setScope] = useState<ApprovalsListScope>("actionable");
  const q = useApprovalsList({ scope, pageSize: 50 });
  const tab = TABS.find((t) => t.value === scope)!;
  const rows = q.data?.data.data ?? [];
  return (
    <>
      <PageHeader title="Persetujuan" description="Permintaan persetujuan sesuai wewenang Anda. Buka permintaan untuk memutuskan di halaman datanya." />
      <Tabs value={scope} onValueChange={(v) => setScope(v as ApprovalsListScope)}>
        <TabsList>{TABS.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}</TabsList>
      </Tabs>
      <div className="pt-4">
        {q.isPending ? <PageSkeleton rows={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
          <EmptyState title={tab.empty} />
        ) : (
          <ul className="divide-y rounded-lg border">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`${HREF[r.entityType] ?? "/"}/${r.entityId}`} className="flex flex-wrap items-center justify-between gap-3 p-3 hover:bg-muted/50">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{r.entityLabel}</p>
                    <p className="text-xs text-muted-foreground">Diajukan {r.proposerName}{r.requestedAt ? ` · ${formatDateTime(r.requestedAt)}` : ""}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {r.canDecide && <Badge variant="outline">Perlu keputusan Anda</Badge>}
                    <StatusBadge meta={approvalStatus[r.status]} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
