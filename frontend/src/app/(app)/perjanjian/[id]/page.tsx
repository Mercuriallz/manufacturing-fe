"use client";

import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { EntityApproval } from "@/features/approvals/entity-approval";
import { Button } from "@/components/ui/button";
import { AgreementEditDialog, AmendmentDialog, ClauseDialog } from "@/features/master/agreement-dialogs";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAgreementsAvailableTransitions, useAgreementsGet, useAgreementsTransition } from "@/lib/api/generated/endpoints/agreements/agreements";
import { Can } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { agreementStatus } from "@/lib/format/status";
import { invalidateResource } from "@/lib/query-keys";

export default function AgreementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useAgreementsGet(id);
  const transitions = useAgreementsAvailableTransitions(id);
  const run = useAgreementsTransition();
  const [dlg, setDlg] = useState<"edit" | "clause" | "amend" | null>(null);
  if (detail.isPending) return <PageSkeleton />;
  const a = detail.data?.data;
  if (detail.isError || !a) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{a.agreementNo} <StatusBadge meta={agreementStatus[a.signStatus]} /></span>}
        description={`${a.startDate ? formatDate(a.startDate) : "–"} s.d. ${a.endDate ? formatDate(a.endDate) : "–"}`}
        actions={<div className="flex flex-wrap gap-2"><Can I="update" a="Agreement"><Button variant="outline" size="sm" onClick={() => setDlg("edit")}>Ubah data</Button></Can><TransitionActions data={transitions.data?.data} isLoading={transitions.isPending}
          onRun={async (action, note) => { const r = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateResource(qc, "agreements"); return r; }} /></div>}
      />
      <EntityApproval entityType="agreements" entityId={id} />
      <Tabs defaultValue="klausul">
        <TabsList>
          <TabsTrigger value="klausul">Klausul ({a.agreementClausesByAgreement.length})</TabsTrigger>
          <TabsTrigger value="addendum">Addendum ({a.agreementAmendmentsByAgreement.length})</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="klausul" className="pt-4">
          <Can I="update" a="Agreement"><div className="mb-3 flex justify-end"><Button size="sm" variant="outline" onClick={() => setDlg("clause")}>Tambah klausul</Button></div></Can>
          {a.agreementClausesByAgreement.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada klausul.</p> : (
            <ul className="divide-y rounded-lg border">
              {a.agreementClausesByAgreement.map((c) => (
                <li key={c.id} className="p-3 text-sm">
                  <p className="font-medium">{c.articleRef ?? "Klausul"}{c.obligationType ? ` · ${c.obligationType}` : ""}</p>
                  {c.clauseText && <p className="mt-1 text-muted-foreground">{c.clauseText}</p>}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="addendum" className="pt-4">
          <Can I="update" a="Agreement"><div className="mb-3 flex justify-end"><Button size="sm" variant="outline" onClick={() => setDlg("amend")}>Tambah addendum</Button></div></Can>
          {a.agreementAmendmentsByAgreement.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada addendum.</p> : (
            <ul className="divide-y rounded-lg border">
              {a.agreementAmendmentsByAgreement.map((m) => (
                <li key={m.id} className="p-3 text-sm">
                  <p className="font-medium">{m.amendmentNo}{m.effectiveDate ? ` · berlaku ${formatDate(m.effectiveDate)}` : ""}</p>
                  {m.summary && <p className="mt-1 text-muted-foreground">{m.summary}</p>}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4">
          <DocumentList entityType="agreements" entityId={id}
            actions={<Can I="create" a="Document"><EvidenceUploader link={{ entityType: "agreements", entityId: id }} docType="perjanjian" docCategory="kerja_sama" label="Unggah dokumen" /></Can>} />
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="agreements" entityId={id} /></TabsContent>
      </Tabs>
      {dlg === "edit" && <AgreementEditDialog agreement={a} onClose={() => setDlg(null)} />}
      {dlg === "clause" && <ClauseDialog agreementId={id} onClose={() => setDlg(null)} />}
      {dlg === "amend" && <AmendmentDialog agreementId={id} onClose={() => setDlg(null)} />}
    </>
  );
}
