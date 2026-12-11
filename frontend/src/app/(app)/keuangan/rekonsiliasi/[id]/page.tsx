"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentActions } from "@/components/app/document-actions";
import { DocumentList } from "@/components/app/document-list";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReconciliationDialog, SettlementDialog } from "@/features/finance/reconciliation-dialogs";
import {
  useReconciliationsAvailableTransitions, useReconciliationsGet, useReconciliationsTransition,
} from "@/lib/api/generated/endpoints/finance/finance";
import { Can, useSession } from "@/lib/auth/session";
import { formatDate, formatQty, formatRupiah } from "@/lib/format";
import { reconciliationActionLabel, reconciliationStatus, reconciliationType } from "@/lib/format/status";
import { invalidateFinance } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

const APPROVAL_LABEL: Record<string, string> = {
  menunggu_setuju: "Menunggu keputusan Direktur",
  disetujui: "Disetujui Direktur",
  ditolak: "Ditolak",
  batal: "Dibatalkan",
};
/** Langkah persetujuan milik Direktur; tombol disembunyikan untuk peran lain (backend tetap menegakkan). */
const DIRECTOR_ACTIONS = ["approve", "reject"];

export default function ReconciliationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const { hasRole } = useSession();
  const detail = useReconciliationsGet(id);
  const transitions = useReconciliationsAvailableTransitions(id);
  const run = useReconciliationsTransition();
  const [dialog, setDialog] = useState<"edit" | "settle" | null>(null);
  if (detail.isPending) return <PageSkeleton />;
  const r = detail.data?.data;
  if (detail.isError || !r) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  const visible = transitions.data?.data && {
    ...transitions.data.data,
    transitions: transitions.data.data.transitions.filter((t) => !DIRECTOR_ACTIONS.includes(t.action) || hasRole("DIR")),
  };
  const canSettle = r.status === "disetujui" && !r.settledDate;
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">Rekonsiliasi {r.po.poNo} <StatusBadge meta={reconciliationStatus[r.status]} /></span>}
        description={`${reconciliationType[r.reconType]} · ${r.client.legalName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {r.status === "draft" && <Can I="update" a="Reconciliation"><Button size="sm" variant="outline" onClick={() => setDialog("edit")}>Ubah</Button></Can>}
            {canSettle && <Can I="update" a="Reconciliation"><Button size="sm" variant="outline" onClick={() => setDialog("settle")}>Catat penyelesaian</Button></Can>}
            <TransitionActions data={visible} isLoading={transitions.isPending} labels={reconciliationActionLabel}
              onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateFinance(qc); return x; }} />
          </div>
        }
      />
      {dialog === "edit" && <ReconciliationDialog recon={r} onClose={() => setDialog(null)} />}
      {dialog === "settle" && <SettlementDialog recon={r} onClose={() => setDialog(null)} />}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="PO"><Link className="underline-offset-2 hover:underline" href={`/po/${r.po.id}`}>{r.po.poNo}</Link></Field>
        <Field label="Klien"><Link className="underline-offset-2 hover:underline" href={`/klien/${r.client.id}`}>{r.client.legalName}</Link></Field>
        <Field label="Jenis">{reconciliationType[r.reconType]}</Field>
        <Field label="Nilai penyesuaian">{r.adjustmentValue ? formatRupiah(r.adjustmentValue) : "–"}</Field>
        {(r.qtyInitial || r.qtyActual) && (
          <>
            <Field label="Qty awal">{formatQty(r.qtyInitial)}</Field>
            <Field label="Qty aktual">{formatQty(r.qtyActual)}</Field>
            <Field label="Selisih (dihitung sistem)">{formatQty(r.qtyDiff)}</Field>
          </>
        )}
        {r.deposit && <Field label="Deposit"><Link className="underline-offset-2 hover:underline" href={`/keuangan/deposit/${r.deposit.id}`}>{formatRupiah(r.deposit.amount)}</Link></Field>}
        <Field label="Approval">{r.approval ? APPROVAL_LABEL[r.approval.status] ?? r.approval.status : "Belum diajukan"}</Field>
        <Field label="Selesai">{r.settledDate ? formatDate(r.settledDate) : "Belum"}</Field>
      </dl>
      <div className="mb-4 rounded-lg border p-4">
        <p className="text-xs text-muted-foreground">Dasar perhitungan</p>
        <p className="whitespace-pre-wrap text-sm">{r.calculationBasis || "Belum diisi."}</p>
      </div>
      <Tabs defaultValue="transaksi">
        <TabsList>
          <TabsTrigger value="transaksi">Transaksi ({r.transactions.length})</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="transaksi" className="pt-4">
          {r.transactions.length === 0 ? (
            <EmptyState title="Belum ada transaksi keuangan" description="Refund, rebate, dan biaya tambahan tercatat di sini setelah penyelesaian berbukti." />
          ) : (
            <ul className="space-y-2">
              {r.transactions.map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{formatRupiah(t.amount)} <span className="text-xs font-normal text-muted-foreground">· {formatDate(t.txnDate)}</span></p>
                    <p className="text-xs text-muted-foreground">{reconciliationType[t.txnType as keyof typeof reconciliationType] ?? t.txnType} · {t.proofDocId ? "bukti terlampir" : "tanpa bukti"}</p>
                  </div>
                  {t.proofDocId && <DocumentActions id={t.proofDocId} version={1} name="bukti transaksi" />}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4"><DocumentList entityType="reconciliations" entityId={id} /></TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="reconciliations" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
