"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LegalNoticeEditDialog } from "@/features/legal/legal-dialogs";
import { useLegalNoticesAvailableTransitions, useLegalNoticesGet, useLegalNoticesTransition } from "@/lib/api/generated/endpoints/legal-notices/legal-notices";
import { Can } from "@/lib/auth/session";
import { formatDate, formatRupiah } from "@/lib/format";
import { legalNoticeActionLabel, legalNoticeStatus, legalNoticeType } from "@/lib/format/status";
import { invalidateLegalNotices } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function LegalNoticeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useLegalNoticesGet(id);
  const transitions = useLegalNoticesAvailableTransitions(id);
  const run = useLegalNoticesTransition();
  const [editing, setEditing] = useState(false);
  if (detail.isPending) return <PageSkeleton />;
  const n = detail.data?.data;
  if (detail.isError || !n) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  const eventLabel = n.noticeType === "teguran" ? "Teguran diterima" : n.noticeType === "force_majeure" ? "Force Majeure terjadi" : "Pemberitahuan pengakhiran";
  const deadlineLabel = n.deadline ? { "DL-10": "Batas perbaikan (DL-10)", "DL-08": "Batas pemberitahuan FM (DL-08)", "DL-06": "Batas instruksi sisa kemasan (DL-06)" }[n.deadline.ruleCode] ?? n.deadline.ruleCode : "Batas";
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{legalNoticeType[n.noticeType]} <StatusBadge meta={legalNoticeStatus[n.status]} /></span>}
        description={`${n.agreement.agreementNo} · ${n.agreement.project.client.legalName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {n.isOpen && <Can I="update" a="LegalNotice"><Button size="sm" variant="outline" onClick={() => setEditing(true)}>Ubah / isi tanggal</Button></Can>}
            <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={legalNoticeActionLabel}
              onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateLegalNotices(qc); return x; }} />
          </div>
        }
      />
      {editing && <LegalNoticeEditDialog notice={n} onClose={() => setEditing(false)} />}
      {n.terminationRightTriggered && (
        <p role="status" className="mb-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          Force Majeure sudah berlangsung {n.fmDaysRunning} hari, melewati batas hak pengakhiran (DL-09). Ini pemicu untuk dipertimbangkan Legal, bukan tenggat.
        </p>
      )}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="Perjanjian"><Link className="underline-offset-2 hover:underline" href={`/perjanjian/${n.agreement.id}`}>{n.agreement.agreementNo}</Link></Field>
        <Field label="Klien"><Link className="underline-offset-2 hover:underline" href={`/klien/${n.agreement.project.clientId}`}>{n.agreement.project.client.legalName}</Link></Field>
        <Field label="PIC">{n.picUser.name}</Field>
        <Field label={eventLabel}>{n.eventDate ? formatDate(n.eventDate) : "Belum dicatat"}</Field>
        {n.noticeType === "pengakhiran" && <Field label="Tanggal efektif">{n.effectiveDate ? formatDate(n.effectiveDate) : "Dihitung saat dicatat"}</Field>}
        {n.noticeType === "pengakhiran" && <Field label="Inventarisasi">{n.inventoryDate ? formatDate(n.inventoryDate) : "Belum"}</Field>}
        {n.noticeType === "pengakhiran" && <Field label="Masa pemberitahuan (DL-07)">{n.noticeDays ? `${n.noticeDays} Hari Kalender` : "–"}</Field>}
        <Field label={deadlineLabel}>{n.deadline ? `${formatDate(n.deadline.dueDate)} (${n.deadline.status})` : "Belum ada"}</Field>
        <Field label="Selesai">{n.resolvedDate ? formatDate(n.resolvedDate) : "Belum"}</Field>
      </dl>
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Uraian surat</p>
          <p className="whitespace-pre-wrap text-sm">{n.description}</p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">{n.status === "batal" ? "Alasan pembatalan" : "Hasil penyelesaian"}</p>
          <p className="whitespace-pre-wrap text-sm">{n.resolution || "Belum diisi."}</p>
        </div>
      </div>
      {n.obligations && (
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border p-4">
            <p className="mb-1 text-xs text-muted-foreground">PO yang masih berjalan</p>
            {n.obligations.openPurchaseOrders.length === 0 ? <p className="text-sm">Tidak ada.</p> : (
              <ul className="text-sm">{n.obligations.openPurchaseOrders.map((p) => <li key={p.id}><Link className="underline-offset-2 hover:underline" href={`/po/${p.id}`}>{p.poNo}</Link> · {p.status}</li>)}</ul>
            )}
          </div>
          <div className="rounded-lg border p-4">
            <p className="mb-1 text-xs text-muted-foreground">Kewajiban pembayaran (invoice belum lunas)</p>
            {n.obligations.unpaidInvoices.length === 0 ? <p className="text-sm">Tidak ada.</p> : (
              <ul className="text-sm">{n.obligations.unpaidInvoices.map((i) => <li key={i.id}>{i.invoiceNo} · {i.status} · sisa {formatRupiah(i.outstanding)}</li>)}</ul>
            )}
          </div>
        </div>
      )}
      <Tabs defaultValue="surat">
        <TabsList>
          <TabsTrigger value="surat">Surat</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="surat" className="space-y-3 pt-4">
          <p className="text-sm text-muted-foreground">Draf surat wajib terlampir sebelum diajukan ke Direktur.</p>
          {n.isOpen && (
            <Can I="update" a="LegalNotice">
              <EvidenceUploader link={{ entityType: "legal_notices", entityId: id }} docType="surat_hukum" docCategory="kerja_sama" label="Unggah surat" />
            </Can>
          )}
          <DocumentList entityType="legal_notices" entityId={id} />
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="legal_notices" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
