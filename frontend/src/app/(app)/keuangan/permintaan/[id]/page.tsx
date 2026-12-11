"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Receipt } from "lucide-react";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IssueInvoiceDialog } from "@/features/finance/issue-dialog";
import { InvoiceRequestDialog } from "@/features/finance/request-dialog";
import {
  useInvoiceRequestsAvailableTransitions, useInvoiceRequestsGet, useInvoiceRequestsTransition,
} from "@/lib/api/generated/endpoints/finance/finance";
import { Can } from "@/lib/auth/session";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import { financeActionLabel, invoiceRequestStatus, invoiceStatus, invoiceType } from "@/lib/format/status";
import { invalidateFinance } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function InvoiceRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useInvoiceRequestsGet(id);
  const transitions = useInvoiceRequestsAvailableTransitions(id);
  const run = useInvoiceRequestsTransition();
  const [editing, setEditing] = useState(false);
  const [issuing, setIssuing] = useState(false);
  if (detail.isPending) return <PageSkeleton />;
  const r = detail.data?.data;
  if (detail.isError || !r) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  // Tombol "Terbitkan" memakai hasil available-transitions: muncul bila backend mengizinkan aksi `issue`, dan alasan blokir tetap dari backend.
  const issue = transitions.data?.data.transitions.find((t) => t.action === "issue");
  const otherActions = transitions.data?.data
    ? { ...transitions.data.data, transitions: transitions.data.data.transitions.filter((t) => t.action !== "issue") }
    : undefined;
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{invoiceType[r.invoiceType]} · {r.po.poNo} <StatusBadge meta={invoiceRequestStatus[r.status]} /></span>}
        description={formatRupiah(r.amount)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(r.status === "diajukan" || r.status === "dikembalikan") && (
              <Can I="submit" a="InvoiceRequest"><Button size="sm" variant="outline" onClick={() => setEditing(true)}><Pencil /> Ubah</Button></Can>
            )}
            {issue && <Button size="sm" disabled={!issue.allowed} onClick={() => setIssuing(true)}><Receipt /> Terbitkan invoice</Button>}
            <TransitionActions data={otherActions} isLoading={transitions.isPending} labels={financeActionLabel}
              onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateFinance(qc); return x; }} />
          </div>
        }
      />
      {editing && <InvoiceRequestDialog request={r} onClose={() => setEditing(false)} />}
      {issuing && <IssueInvoiceDialog request={r} onClose={() => setIssuing(false)} />}
      {issue && !issue.allowed && (
        <div role="note" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <p className="font-medium">Invoice belum dapat diterbitkan:</p>
          <ul className="list-disc pl-5">{issue.reasons.map((x) => <li key={x.code}>{x.message}</li>)}</ul>
        </div>
      )}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="Purchase Order"><Link className="underline-offset-2 hover:underline" href={`/po/${r.po.id}`}>{r.po.poNo}</Link></Field>
        <Field label="Jenis">{invoiceType[r.invoiceType]}</Field>
        <Field label="Nilai tagihan">{formatRupiah(r.amount)}</Field>
        <Field label="Invoice">{r.invoice ? <span className="flex items-center gap-2"><Link className="underline-offset-2 hover:underline" href={`/keuangan/invoice/${r.invoice.id}`}>{r.invoice.invoiceNo}</Link><StatusBadge meta={invoiceStatus[r.invoice.status]} /></span> : "Belum terbit"}</Field>
        <div className="col-span-2 md:col-span-4"><dt className="text-xs text-muted-foreground">Dasar tagihan</dt><dd className="text-sm">{r.billingBasis || "–"}</dd></div>
        <Field label="Diajukan">{formatDateTime(r.createdAt)}</Field>
        <Field label="Terakhir diubah">{formatDate(r.updatedAt)}</Field>
      </dl>
      <Tabs defaultValue="riwayat">
        <TabsList><TabsTrigger value="riwayat">Riwayat</TabsTrigger></TabsList>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="invoice_requests" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
