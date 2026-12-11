"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle } from "lucide-react";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DeadlineChip } from "@/components/app/deadline-chip";
import { DocumentActions } from "@/components/app/document-actions";
import { DocumentList } from "@/components/app/document-list";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CommitmentDialog, TransferDialog } from "@/features/finance/deposit-dialogs";
import {
  useDepositsAvailableTransitions, useDepositsGet, useDepositsTransition,
} from "@/lib/api/generated/endpoints/finance/finance";
import { Can, useSession } from "@/lib/auth/session";
import { formatDate, formatRupiah } from "@/lib/format";
import { depositActionLabel, depositStatus } from "@/lib/format/status";
import { invalidateFinance } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      {ok ? <CheckCircle2 className="size-4 text-emerald-600" aria-hidden /> : <Circle className="size-4 text-muted-foreground" aria-hidden />}
      <span className={ok ? "" : "text-muted-foreground"}>{children}</span>
    </li>
  );
}

const APPROVAL_LABEL: Record<string, string> = {
  menunggu_periksa: "Menunggu pemeriksaan Legal",
  menunggu_setuju: "Menunggu keputusan Direktur",
  disetujui: "Disetujui Direktur",
  ditolak: "Ditolak",
  batal: "Dibatalkan",
};

/**
 * Aksi persetujuan/keputusan milik Direktur dan pemeriksaan milik Legal. Matriks hak memberi Ops izin `approve`, tetapi
 * langkah persetujuannya milik Direktur, sehingga backend menolak (APPROVAL_ROLE_MISMATCH). Tombol disembunyikan agar
 * Ops tidak melihat aksi yang pasti ditolak; penegakannya tetap di backend.
 */
const DIRECTOR_ACTIONS = ["approve_refund", "reject_refund", "decide_forfeit", "decide_other", "decide_refund", "reject_decision"];
const LEGAL_ACTIONS = ["legal_check", "reject_check"];

export default function DepositDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const { hasRole } = useSession();
  const detail = useDepositsGet(id);
  const transitions = useDepositsAvailableTransitions(id);
  const run = useDepositsTransition();
  const [dialog, setDialog] = useState<"commitment" | "transfer" | null>(null);
  if (detail.isPending) return <PageSkeleton />;
  const d = detail.data?.data;
  if (detail.isError || !d) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  const visible = transitions.data?.data && {
    ...transitions.data.data,
    transitions: transitions.data.data.transitions.filter((t) =>
      (!DIRECTOR_ACTIONS.includes(t.action) || hasRole("DIR")) && (!LEGAL_ACTIONS.includes(t.action) || hasRole("LEGAL"))),
  };
  const canRecordTransfer = d.status === "siap_kembali" && d.approval?.status === "disetujui" && d.transfers.length === 0;
  const s = d.settlement;
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">Deposit {d.masterPo.poNo} <StatusBadge meta={depositStatus[d.status]} />{d.isRefundOverdue && <StatusBadge meta={{ label: "Lewat batas pengembalian", tone: "danger" }} />}</span>}
        description={d.client.legalName}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {d.status === "ditahan" && hasRole("OPS") && <Can I="verify" a="Deposit"><Button size="sm" variant="outline" onClick={() => setDialog("commitment")}>Catat komitmen selesai</Button></Can>}
            {canRecordTransfer && <Can I="update" a="Deposit"><Button size="sm" variant="outline" onClick={() => setDialog("transfer")}>Catat transfer pengembalian</Button></Can>}
            <TransitionActions data={visible} isLoading={transitions.isPending} labels={depositActionLabel}
              onRun={async (action, note) => { const r = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateFinance(qc); return r; }} />
          </div>
        }
      />
      {dialog === "commitment" && <CommitmentDialog depositId={id} onClose={() => setDialog(null)} />}
      {dialog === "transfer" && <TransferDialog depositId={id} amount={d.amount} onClose={() => setDialog(null)} />}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="PO Induk"><Link className="underline-offset-2 hover:underline" href={`/po/${d.masterPo.id}`}>{d.masterPo.poNo}</Link></Field>
        <Field label="Klien"><Link className="underline-offset-2 hover:underline" href={`/klien/${d.client.id}`}>{d.client.legalName}</Link></Field>
        <Field label="Nilai Deposit">{formatRupiah(d.amount)}</Field>
        <Field label="Invoice Deposit">{d.invoice ? <Link className="underline-offset-2 hover:underline" href={`/keuangan/invoice/${d.invoice.id}`}>{d.invoice.invoiceNo}</Link> : "–"}</Field>
        <Field label="Diterima">{d.receivedDate ? formatDate(d.receivedDate) : "Belum"}</Field>
        <Field label="Komitmen selesai">{d.commitmentCompletedDate ? formatDate(d.commitmentCompletedDate) : "Belum dicatat"}</Field>
        <Field label="Batas pengembalian (7 HK)">{d.refundDueDate ? formatDate(d.refundDueDate) : "–"}{d.status === "siap_kembali" && d.refundDueDate && <> <DeadlineChip due={d.refundDueDate} /></>}</Field>
        <Field label="Persetujuan">{d.approval ? APPROVAL_LABEL[d.approval.status] ?? d.approval.status : "–"}</Field>
      </dl>
      {s && d.status !== "dikembalikan" && d.status !== "hak_perusahaan" && d.status !== "penyelesaian_lain" && (
        <section className="mb-4 rounded-lg border p-4">
          <h2 className="mb-2 text-sm font-medium">Syarat pengembalian</h2>
          <ul className="space-y-1.5">
            <Check ok={s.commitmentCompleted}>Komitmen produksi selesai dan dicatat Manager Operasional</Check>
            <Check ok={s.unpaidInvoiceCount === 0}>{s.unpaidInvoiceCount === 0 ? "Semua invoice PO Induk dan PO Parsial sudah lunas" : `${s.unpaidInvoiceCount} invoice belum lunas`}</Check>
            <Check ok={s.openRequestCount === 0}>{s.openRequestCount === 0 ? "Tidak ada permintaan invoice yang belum terbit" : `${s.openRequestCount} permintaan invoice belum terbit`}</Check>
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">Pengembalian tidak otomatis: tetap butuh persetujuan Direktur dan bukti transfer. Status akhir &quot;hak perusahaan&quot; hanya lewat pemeriksaan Legal dan keputusan Direktur.</p>
        </section>
      )}
      <Tabs defaultValue="pengembalian">
        <TabsList>
          <TabsTrigger value="pengembalian">Pengembalian</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="pengembalian" className="pt-4">
          {d.transfers.length === 0 ? (
            <EmptyState title="Belum ada transfer pengembalian" description="Transfer dicatat Finance setelah Direktur menyetujui pengembalian." />
          ) : (
            <ul className="space-y-2">
              {d.transfers.map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{formatRupiah(t.amount)} <span className="text-xs font-normal text-muted-foreground">· {formatDate(t.txnDate)}</span></p>
                    <p className="text-xs text-muted-foreground">Pengembalian Deposit · {t.proofDocId ? "bukti terlampir" : "tanpa bukti"}</p>
                  </div>
                  {t.proofDocId && <DocumentActions id={t.proofDocId} version={1} name="bukti transfer" />}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4"><DocumentList entityType="deposits" entityId={id} /></TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="deposits" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
