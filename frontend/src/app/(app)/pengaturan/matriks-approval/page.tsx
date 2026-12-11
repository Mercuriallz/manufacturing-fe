"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TYPE_LABEL, WorkflowDialog } from "@/features/settings/workflow-dialog";
import { useApprovalWorkflowsList } from "@/lib/api/generated/endpoints/approvals/approvals";
import type { ApprovalWorkflowDto } from "@/lib/api/generated/model";
import { useSession } from "@/lib/auth/session";
import { formatRupiah } from "@/lib/format";

const rupiah = (v: string | null) => (v === null ? null : formatRupiah(v));

/** Matriks approval adalah konfigurasi (aturan emas #8, BR-16). Hanya Direktur yang dapat mengubahnya. */
export default function ApprovalMatrixPage() {
  const q = useApprovalWorkflowsList();
  const { hasRole } = useSession();
  const canEdit = hasRole("DIR");
  const [dialog, setDialog] = useState<{ workflow?: ApprovalWorkflowDto } | null>(null);
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { data: list, roles } = q.data.data;
  return (
    <>
      <PageHeader title="Matriks Approval" description="Siapa memeriksa dan menyetujui tiap jenis transaksi, menurut rentang nilai."
        actions={canEdit && <Button onClick={() => setDialog({})}><Plus /> Alur baru</Button>} />
      {list.length === 0 ? <EmptyState title="Belum ada alur persetujuan" /> : (
        <ul className="space-y-3">
          {list.map((w) => {
            const range = w.minValue === null && w.maxValue === null ? "Semua nilai" : `${rupiah(w.minValue) ?? "Tanpa batas bawah"} s.d. ${rupiah(w.maxValue) ?? "Tanpa batas atas"}`;
            return (
              <li key={w.id} className="rounded-lg border p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{TYPE_LABEL[w.transactionType] ?? w.transactionType}</p>
                    {w.isActive ? <Badge>Aktif</Badge> : <Badge variant="outline">Nonaktif</Badge>}
                    {w.requestCount > 0 && <Badge variant="secondary">{w.requestCount} permintaan berjalan</Badge>}
                  </div>
                  {canEdit && <Button size="sm" variant="outline" onClick={() => setDialog({ workflow: w })}>Ubah</Button>}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{range} · {w.mode === "semua_berurutan" ? "semua langkah berurutan" : "salah satu penyetuju cukup"}</p>
                <ol className="mt-2 list-decimal space-y-0.5 pl-5">
                  {w.steps.map((s) => <li key={s.id}>{s.stepKind === "periksa" ? "Periksa" : "Setujui"} oleh <b>{s.roleName}</b></li>)}
                </ol>
              </li>
            );
          })}
        </ul>
      )}
      {dialog && <WorkflowDialog workflow={dialog.workflow} roles={roles} onClose={() => setDialog(null)} />}
    </>
  );
}
