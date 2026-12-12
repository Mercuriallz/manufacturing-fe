"use client";

import { use, useState } from "react";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { EntityTasks } from "@/features/tasks/entity-tasks";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { CommunicationDialog } from "@/features/communications/communication-dialogs";
import { CommunicationList } from "@/features/communications/communication-list";
import { ClientEditDialog, ContactDialog } from "@/features/master/client-dialogs";
import type { ClientDetailDtoClientContactsByClientItem } from "@/lib/api/generated/model";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClientDetail } from "@/features/clients/hooks";
import { Can } from "@/lib/auth/session";
import { clientStatus } from "@/lib/format/status";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value || "–"}</dd>
    </div>
  );
}

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [editing, setEditing] = useState(false);
  const [logging, setLogging] = useState(false);
  const [contact, setContact] = useState<ClientDetailDtoClientContactsByClientItem | "new" | null>(null);
  const { detail, client, transitions, transitionsLoading, runTransition } = useClientDetail(id);

  if (detail.isPending) return <PageSkeleton />;
  if (detail.isError || !client) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{client.legalName} <StatusBadge meta={clientStatus[client.relationshipStatus]} /></span>}
        description={`${client.clientCode}${client.brandName ? ` · ${client.brandName}` : ""}`}
        actions={<div className="flex flex-wrap gap-2"><Can I="update" a="Client"><Button variant="outline" size="sm" onClick={() => setEditing(true)}>Ubah data</Button></Can><TransitionActions data={transitions} isLoading={transitionsLoading} onRun={runTransition} /></div>}
      />
      <Tabs defaultValue="ringkasan">
        <TabsList>
          <TabsTrigger value="ringkasan">Ringkasan</TabsTrigger>
          <TabsTrigger value="kontak">Kontak</TabsTrigger>
          <TabsTrigger value="komunikasi">Komunikasi</TabsTrigger>
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger>
          <TabsTrigger value="tugas">Tugas</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="ringkasan" className="pt-4">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Jenis" value={client.entityType === "badan_usaha" ? "Badan usaha" : "Perorangan"} />
            <Field label="NIB" value={client.nib} />
            <Field label="Telepon" value={client.phone} />
            <Field label="Email" value={client.email} />
            <div className="sm:col-span-2"><Field label="Alamat" value={client.address} /></div>
          </dl>
        </TabsContent>
        <TabsContent value="kontak" className="pt-4">
          <Can I="update" a="Client"><div className="mb-3 flex justify-end"><Button size="sm" variant="outline" onClick={() => setContact("new")}>Tambah kontak</Button></div></Can>
          {client.clientContactsByClient.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada kontak.</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {client.clientContactsByClient.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3 p-3 text-sm">
                  <div>
                  <p className="font-medium">{c.name}{c.isPrimary && <span className="ml-2 text-xs text-muted-foreground">(utama)</span>}</p>
                  <p className="text-xs text-muted-foreground">{[c.position, c.phoneWa, c.email].filter(Boolean).join(" · ") || "–"}</p>
                  </div>
                  <Can I="update" a="Client"><Button size="sm" variant="ghost" onClick={() => setContact(c)}>Ubah</Button></Can>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="komunikasi" className="pt-4">
          <Can I="create" a="CommunicationLog"><div className="mb-3 flex justify-end"><Button size="sm" variant="outline" onClick={() => setLogging(true)}>Catat komunikasi</Button></div></Can>
          <CommunicationList params={{ clientId: id, pageSize: 50 }} showClient={false} />
        </TabsContent>
        <TabsContent value="dokumen" className="pt-4">
          <DocumentList entityType="clients" entityId={id}
            actions={<Can I="create" a="Document"><EvidenceUploader link={{ entityType: "clients", entityId: id }} docType="dokumen_klien" docCategory="klien" label="Unggah dokumen" /></Can>} />
        </TabsContent>
        <TabsContent value="tugas" className="pt-4"><EntityTasks entity={{ type: "clients", id, label: client.legalName }} /></TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="clients" entityId={id} /></TabsContent>
      </Tabs>
      {editing && <ClientEditDialog client={client} onClose={() => setEditing(false)} />}
      {logging && <CommunicationDialog presetClientId={id} onClose={() => setLogging(false)} />}
      {contact && <ContactDialog clientId={id} contact={contact === "new" ? undefined : contact} onClose={() => setContact(null)} />}
    </>
  );
}
