"use client";

import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { CommunicationDialog } from "@/features/communications/communication-dialogs";
import { CommunicationList } from "@/features/communications/communication-list";
import type { CommunicationsListChannel, CommunicationsListDirection, CommunicationsListTopic } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { communicationChannel, communicationDirection, communicationTopic } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";

export default function CommunicationsPage() {
  const [f, setF] = useQueryStates({
    channel: parseAsString.withDefault(""), direction: parseAsString.withDefault(""), topic: parseAsString.withDefault(""),
    follow: parseAsString.withDefault(""), q: parseAsString.withDefault(""), page: parseAsInteger.withDefault(1),
  });
  const [creating, setCreating] = useState(false);
  return (
    <>
      <PageHeader
        title="Komunikasi"
        description="Catatan komunikasi dengan klien. Tiap catatan bisa dijadikan tugas tindak lanjut."
        actions={<Can I="create" a="CommunicationLog"><Button size="sm" onClick={() => setCreating(true)}>Catat komunikasi</Button></Can>}
      />
      {creating && <CommunicationDialog onClose={() => setCreating(false)} />}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <input aria-label="Cari catatan" placeholder="Cari subjek atau ringkasan…" className={`${SELECT} sm:w-64`} value={f.q}
          onChange={(e) => setF({ q: e.target.value || null, page: 1 })} />
        <select aria-label="Filter kanal" className={SELECT} value={f.channel} onChange={(e) => setF({ channel: e.target.value || null, page: 1 })}>
          <option value="">Semua kanal</option>
          {Object.entries(communicationChannel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Filter arah" className={SELECT} value={f.direction} onChange={(e) => setF({ direction: e.target.value || null, page: 1 })}>
          <option value="">Semua arah</option>
          {Object.entries(communicationDirection).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Filter topik" className={SELECT} value={f.topic} onChange={(e) => setF({ topic: e.target.value || null, page: 1 })}>
          <option value="">Semua topik</option>
          {Object.entries(communicationTopic).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Filter tindak lanjut" className={SELECT} value={f.follow} onChange={(e) => setF({ follow: e.target.value || null, page: 1 })}>
          <option value="">Semua catatan</option>
          <option value="0">Belum ada tindak lanjut</option>
          <option value="1">Sudah ada tindak lanjut</option>
        </select>
      </div>
      <CommunicationList
        params={{
          page: f.page, pageSize: 20, q: f.q || undefined,
          channel: (f.channel || undefined) as CommunicationsListChannel | undefined,
          direction: (f.direction || undefined) as CommunicationsListDirection | undefined,
          topic: (f.topic || undefined) as CommunicationsListTopic | undefined,
          hasFollowUp: (f.follow || undefined) as "0" | "1" | undefined,
        }}
      />
    </>
  );
}
