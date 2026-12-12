"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ClientSelect } from "@/components/app/client-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import { useClientsGet } from "@/lib/api/generated/endpoints/clients/clients";
import { useCommunicationsCreate, useCommunicationsFollowUp, useCommunicationsUpdate } from "@/lib/api/generated/endpoints/communications/communications";
import { useDocumentsList } from "@/lib/api/generated/endpoints/documents/documents";
import { useUsersDirectory } from "@/lib/api/generated/endpoints/users/users";
import type { CommunicationLogDto, CreateCommunicationDtoChannel, CreateCommunicationDtoDirection, CreateCommunicationDtoTopic } from "@/lib/api/generated/model";
import { communicationChannel, communicationDirection, communicationTopic } from "@/lib/format/status";
import { invalidateCommunications } from "@/lib/query-keys";

/** Nilai default `datetime-local` (waktu lokal perangkat, dipotong ke menit) untuk "sekarang". */
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

function DocumentPicker({ clientId, value, onChange }: { clientId: string; value: string[]; onChange: (v: string[]) => void }) {
  const docs = useDocumentsList({ entityType: "clients", entityId: clientId, pageSize: 50 }, { query: { enabled: !!clientId } });
  const rows = docs.data?.data.data ?? [];
  if (!clientId || rows.length === 0) return <p className="text-xs text-muted-foreground">Belum ada dokumen klien di Document Center yang bisa dilampirkan.</p>;
  return (
    <ul className="max-h-36 space-y-1 overflow-y-auto rounded-md border p-2 text-sm">
      {rows.map((d) => (
        <li key={d.id}>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={value.includes(d.id)} onChange={(e) => onChange(e.target.checked ? [...value, d.id] : value.filter((v) => v !== d.id))} />
            {d.name}
          </label>
        </li>
      ))}
    </ul>
  );
}

/** Catat komunikasi manual (FR-CM-01). Waktu = kapan komunikasi terjadi, bukan saat input. Klien dapat dikunci dari halaman klien. */
export function CommunicationDialog({ presetClientId, onClose }: { presetClientId?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useCommunicationsCreate();
  const [clientId, setClientId] = useState(presetClientId ?? "");
  const [contactId, setContactId] = useState("");
  const [channel, setChannel] = useState("telepon");
  const [direction, setDirection] = useState("masuk");
  const [topic, setTopic] = useState("umum");
  const [occurredAt, setOccurredAt] = useState(nowLocal());
  const [subject, setSubject] = useState("");
  const [summary, setSummary] = useState("");
  const [docs, setDocs] = useState<string[]>([]);
  const client = useClientsGet(clientId, { query: { enabled: !!clientId } });
  const contacts = client.data?.data.clientContactsByClient ?? [];
  return (
    <FormDialog
      wide
      title="Catat komunikasi"
      description="Catat percakapan dengan klien (telepon, tatap muka, WhatsApp, atau email) beserta ringkasannya."
      submitLabel="Simpan catatan"
      onClose={onClose}
      onSubmit={async () => {
        if (!clientId) throw new Error("Klien wajib dipilih.");
        if (!summary.trim()) throw new Error("Ringkasan komunikasi wajib diisi.");
        if (!occurredAt) throw new Error("Waktu komunikasi wajib diisi.");
        await create.mutateAsync({
          data: {
            clientId,
            contactId: contactId || undefined,
            channel: channel as CreateCommunicationDtoChannel,
            direction: direction as CreateCommunicationDtoDirection,
            topic: topic as CreateCommunicationDtoTopic,
            occurredAt: new Date(occurredAt).toISOString(),
            subject: subject.trim() || undefined,
            summary: summary.trim(),
            documentIds: docs,
          },
        });
        await invalidateCommunications(qc);
        toast.success("Catatan komunikasi disimpan");
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="cm-client">Klien</Label>
          {presetClientId ? (
            <p className="text-sm">{client.data?.data.legalName ?? "Memuat…"}</p>
          ) : (
            <ClientSelect id="cm-client" value={clientId} onChange={(v) => { setClientId(v); setContactId(""); setDocs([]); }} required />
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cm-contact">Kontak (opsional)</Label>
          <select id="cm-contact" className={SELECT} value={contactId} onChange={(e) => setContactId(e.target.value)} disabled={!clientId}>
            <option value="">Tidak spesifik</option>
            {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cm-channel">Kanal</Label>
          <select id="cm-channel" className={SELECT} value={channel} onChange={(e) => setChannel(e.target.value)}>
            {Object.entries(communicationChannel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cm-dir">Arah</Label>
          <select id="cm-dir" className={SELECT} value={direction} onChange={(e) => setDirection(e.target.value)}>
            {Object.entries(communicationDirection).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cm-at">Waktu komunikasi</Label>
          <Input id="cm-at" type="datetime-local" value={occurredAt} max={nowLocal()} onChange={(e) => setOccurredAt(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cm-topic">Topik</Label>
          <select id="cm-topic" className={SELECT} value={topic} onChange={(e) => setTopic(e.target.value)}>
            {Object.entries(communicationTopic).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <p className="text-xs text-muted-foreground">Menentukan siapa yang melihat: topik Hukum untuk Legal, Operasional untuk Ops.</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cm-subject">Subjek (opsional)</Label>
        <Input id="cm-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={300} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cm-summary">Ringkasan</Label>
        <Textarea id="cm-summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="text-base md:text-sm"
          placeholder="Mis. Klien meminta revisi label dan menanyakan jadwal produksi" />
      </div>
      <div className="space-y-1.5">
        <Label>Lampiran dari Document Center (opsional)</Label>
        <DocumentPicker clientId={clientId} value={docs} onChange={setDocs} />
      </div>
    </FormDialog>
  );
}

/** Ralat catatan: ringkasan, subjek, dan topik. Klien, kanal, arah, dan waktu tidak berubah. */
export function CommunicationEditDialog({ log, onClose }: { log: CommunicationLogDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useCommunicationsUpdate();
  const [topic, setTopic] = useState<string>(log.topic);
  const [subject, setSubject] = useState(log.subject ?? "");
  const [summary, setSummary] = useState(log.summary);
  return (
    <FormDialog
      title="Ubah catatan komunikasi"
      description="Klien, kanal, arah, dan waktu tidak dapat diubah."
      onClose={onClose}
      onSubmit={async () => {
        if (!summary.trim()) throw new Error("Ringkasan komunikasi wajib diisi.");
        await update.mutateAsync({ id: log.id, data: { topic: topic as CreateCommunicationDtoTopic, subject: subject.trim() || null, summary: summary.trim() } });
        await invalidateCommunications(qc);
        toast.success("Catatan diperbarui");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="ce-topic">Topik</Label>
        <select id="ce-topic" className={SELECT} value={topic} onChange={(e) => setTopic(e.target.value)}>
          {Object.entries(communicationTopic).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ce-subject">Subjek</Label>
        <Input id="ce-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={300} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ce-summary">Ringkasan</Label>
        <Textarea id="ce-summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="text-base md:text-sm" />
      </div>
    </FormDialog>
  );
}

/** Jadikan catatan sebagai tugas tindak lanjut dengan satu aksi. Batas waktu muncul hanya bila SLA-11 diaktifkan. */
export function FollowUpDialog({ log, onClose }: { log: CommunicationLogDto; onClose: () => void }) {
  const qc = useQueryClient();
  const followUp = useCommunicationsFollowUp();
  const dir = useUsersDirectory({});
  const [picUserId, setPicUserId] = useState("");
  const [title, setTitle] = useState("");
  return (
    <FormDialog
      title="Jadikan tindak lanjut"
      description="Buat tugas dari catatan ini. PIC wajib dipilih."
      submitLabel="Buat tugas"
      onClose={onClose}
      onSubmit={async () => {
        if (!picUserId) throw new Error("PIC tindak lanjut wajib dipilih.");
        await followUp.mutateAsync({ id: log.id, data: { picUserId, title: title.trim() || undefined } });
        await invalidateCommunications(qc);
        toast.success("Tugas tindak lanjut dibuat");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="fu-pic">PIC</Label>
        <select id="fu-pic" className={SELECT} value={picUserId} disabled={dir.isPending} onChange={(e) => setPicUserId(e.target.value)} required>
          <option value="">Pilih PIC…</option>
          {(dir.data?.data.data ?? []).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fu-title">Judul tugas (opsional)</Label>
        <Input id="fu-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300}
          placeholder={`Tindak lanjut: ${log.subject ?? log.client?.legalName ?? "komunikasi klien"}`} />
      </div>
    </FormDialog>
  );
}
