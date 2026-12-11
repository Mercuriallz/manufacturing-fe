"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaymentDialog } from "@/features/finance/payment-dialog";
import { PaymentRow } from "@/features/finance/payment-row";
import {
  useInvoicesAvailableTransitions, useInvoicesGet, useInvoicesTransition, usePaymentsList,
} from "@/lib/api/generated/endpoints/finance/finance";
import { Can } from "@/lib/auth/session";
import { formatDate, formatRupiah } from "@/lib/format";
import { financeActionLabel, invoiceStatus, invoiceType } from "@/lib/format/status";
import { invalidateFinance } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useInvoicesGet(id);
  const transitions = useInvoicesAvailableTransitions(id);
  const run = useInvoicesTransition();
  const payments = usePaymentsList({ invoiceId: id, pageSize: 100 });
  const [paying, setPaying] = useState(false);
  if (detail.isPending) return <PageSkeleton />;
  const v = detail.data?.data;
  if (detail.isError || !v) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  const payable = v.status === "terbit" || v.status === "menunggu" || v.status === "sebagian";
  const rows = payments.data?.data.data ?? [];
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{v.invoiceNo} <StatusBadge meta={invoiceStatus[v.status]} />{v.isOverdue && <StatusBadge meta={{ label: "Terlambat", tone: "danger" }} />}</span>}
        description={`${invoiceType[v.invoiceType]} · ${v.client.legalName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {payable && <Can I="create" a="Payment"><Button size="sm" onClick={() => setPaying(true)}><Plus /> Catat pembayaran</Button></Can>}
            <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={financeActionLabel}
              onRun={async (action, note) => { const r = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateFinance(qc); return r; }} />
          </div>
        }
      />
      {paying && <PaymentDialog invoiceId={id} outstanding={v.outstanding} onClose={() => setPaying(false)} />}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="Purchase Order"><Link className="underline-offset-2 hover:underline" href={`/po/${v.po.id}`}>{v.po.poNo}</Link></Field>
        <Field label="Klien"><Link className="underline-offset-2 hover:underline" href={`/klien/${v.client.id}`}>{v.client.legalName}</Link></Field>
        <Field label="Nilai invoice">{formatRupiah(v.amount)}</Field>
        <Field label="Sudah dibayar (terverifikasi)">{formatRupiah(v.paidAmount)}</Field>
        <Field label="Sisa tagihan">{formatRupiah(v.outstanding)}</Field>
        <Field label="Tanggal terbit">{formatDate(v.issueDate)}</Field>
        <Field label="Jatuh tempo">{formatDate(v.dueDate)}</Field>
        <Field label="Dikirim ke klien">{v.sentToClientDate ? formatDate(v.sentToClientDate) : "Belum"}</Field>
        {v.invoiceRequestId && <Field label="Permintaan"><Link className="underline-offset-2 hover:underline" href={`/keuangan/permintaan/${v.invoiceRequestId}`}>Lihat permintaan</Link></Field>}
      </dl>
      <Tabs defaultValue="pembayaran">
        <TabsList>
          <TabsTrigger value="pembayaran">Pembayaran</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="pembayaran" className="pt-4">
          {payments.isPending ? <PageSkeleton rows={2} /> : payments.isError ? <ErrorState error={payments.error} onRetry={() => payments.refetch()} /> : rows.length === 0 ? (
            <EmptyState title="Belum ada pembayaran" description="Pembayaran dicatat Finance, dilampiri bukti, lalu diverifikasi." />
          ) : (
            <ul className="space-y-2">{rows.map((p) => <PaymentRow key={p.id} payment={p} />)}</ul>
          )}
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4">
          <DocumentList entityType="invoices" entityId={id}
            actions={<Can I="update" a="Invoice"><EvidenceUploader link={{ entityType: "invoices", entityId: id }} docType="invoice" docCategory="keuangan" label="Unggah dokumen invoice" /></Can>} />
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="invoices" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
