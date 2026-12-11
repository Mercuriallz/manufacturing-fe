"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useAgreementsAddAmendment, useAgreementsAddClause, useAgreementsCreate, useAgreementsUpdate,
} from "@/lib/api/generated/endpoints/agreements/agreements";
import { useDocumentsList } from "@/lib/api/generated/endpoints/documents/documents";
import { useProjectsList } from "@/lib/api/generated/endpoints/projects/projects";
import type { AgreementDetailDto } from "@/lib/api/generated/model";
import { invalidateResource } from "@/lib/query-keys";
import { FormDialog, SELECT, opt } from "./form-dialog";

function DateFields({ a }: { a?: AgreementDetailDto }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="space-y-1.5"><Label htmlFor="ag-signed">Tanggal TTD</Label><Input id="ag-signed" name="signedDate" type="date" defaultValue={a?.signedDate ?? ""} /></div>
      <div className="space-y-1.5"><Label htmlFor="ag-start">Tanggal mulai</Label><Input id="ag-start" name="startDate" type="date" defaultValue={a?.startDate ?? ""} /></div>
      <div className="space-y-1.5"><Label htmlFor="ag-end">Tanggal berakhir</Label><Input id="ag-end" name="endDate" type="date" defaultValue={a?.endDate ?? ""} /></div>
    </div>
  );
}

/** Perjanjian baru per proyek (Legal). Status awal Draft; berubah lewat tombol aksi. */
export function AgreementCreateDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const router = useRouter();
  const create = useAgreementsCreate();
  const projects = useProjectsList({ pageSize: 100 });
  const [projectId, setProjectId] = useState("");
  return (
    <FormDialog title="Perjanjian baru" description="Perjanjian dibuat sebagai Draft. Tanggal TTD diisi saat klien dan perusahaan benar-benar menandatangani." submitLabel="Buat perjanjian" onClose={onClose} disabled={!projectId}
      onSubmit={async (fd) => {
        const res = await create.mutateAsync({ data: {
          projectId, agreementNo: String(fd.get("agreementNo")).trim(), signedDate: opt(fd, "signedDate"), startDate: opt(fd, "startDate"),
          endDate: opt(fd, "endDate"), specialTerms: opt(fd, "specialTerms"),
        } });
        await invalidateResource(qc, "agreements");
        toast.success("Perjanjian dibuat");
        router.push(`/perjanjian/${res.data.id}`);
      }}>
      <div className="space-y-1.5">
        <Label htmlFor="ag-proj">Proyek *</Label>
        <select id="ag-proj" required className={SELECT} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">Pilih proyek</option>
          {(projects.data?.data.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.projectCode} · {p.name}</option>)}
        </select>
      </div>
      <div className="space-y-1.5"><Label htmlFor="ag-no">Nomor perjanjian *</Label><Input id="ag-no" name="agreementNo" required maxLength={100} /></div>
      <DateFields />
      <div className="space-y-1.5"><Label htmlFor="ag-terms">Ketentuan khusus</Label><Textarea id="ag-terms" name="specialTerms" maxLength={5000} /></div>
    </FormDialog>
  );
}

/** Ubah data perjanjian, termasuk tanggal TTD/mulai/berakhir yang disyaratkan transisi “Tandai ditandatangani”. */
export function AgreementEditDialog({ agreement, onClose }: { agreement: AgreementDetailDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useAgreementsUpdate();
  return (
    <FormDialog title={`Ubah ${agreement.agreementNo}`} description="Status perjanjian berubah lewat tombol aksi, bukan dari form ini." onClose={onClose}
      onSubmit={async (fd) => {
        await update.mutateAsync({ id: agreement.id, data: {
          agreementNo: opt(fd, "agreementNo"), signedDate: opt(fd, "signedDate"), startDate: opt(fd, "startDate"),
          endDate: opt(fd, "endDate"), specialTerms: opt(fd, "specialTerms"),
        } });
        await invalidateResource(qc, "agreements");
        toast.success("Perjanjian diperbarui");
      }}>
      <div className="space-y-1.5"><Label htmlFor="ag-no">Nomor perjanjian *</Label><Input id="ag-no" name="agreementNo" required maxLength={100} defaultValue={agreement.agreementNo} /></div>
      <DateFields a={agreement} />
      <div className="space-y-1.5"><Label htmlFor="ag-terms">Ketentuan khusus</Label><Textarea id="ag-terms" name="specialTerms" maxLength={5000} defaultValue={agreement.specialTerms ?? ""} /></div>
    </FormDialog>
  );
}

export function ClauseDialog({ agreementId, onClose }: { agreementId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const add = useAgreementsAddClause();
  const [unit, setUnit] = useState<"HK" | "HKal" | "bulan">("HK");
  return (
    <FormDialog title="Tambah klausul" description="Isi jumlah hari/bulan bila klausul punya tenggat khusus yang menimpa aturan deadline bawaan." onClose={onClose}
      onSubmit={async (fd) => {
        const days = opt(fd, "days");
        await add.mutateAsync({ id: agreementId, data: {
          articleRef: opt(fd, "articleRef"), obligationType: opt(fd, "obligationType"), clauseText: opt(fd, "clauseText"),
          daysOverride: days ? Number(days) : undefined, unitOverride: unit,
        } });
        await invalidateResource(qc, "agreements");
        toast.success("Klausul ditambahkan");
      }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="cl-ref">Pasal</Label><Input id="cl-ref" name="articleRef" maxLength={100} placeholder="mis. Pasal 5 ayat 2" /></div>
        <div className="space-y-1.5"><Label htmlFor="cl-type">Jenis kewajiban</Label><Input id="cl-type" name="obligationType" maxLength={100} /></div>
        <div className="space-y-1.5"><Label htmlFor="cl-days">Tenggat khusus</Label><Input id="cl-days" name="days" type="number" min={1} max={3650} /></div>
        <div className="space-y-1.5"><Label htmlFor="cl-unit">Satuan</Label>
          <select id="cl-unit" className={SELECT} value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
            <option value="HK">Hari Kerja</option><option value="HKal">Hari Kalender</option><option value="bulan">Bulan</option>
          </select></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="cl-text">Isi klausul</Label><Textarea id="cl-text" name="clauseText" maxLength={5000} /></div>
    </FormDialog>
  );
}

export function AmendmentDialog({ agreementId, onClose }: { agreementId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const add = useAgreementsAddAmendment();
  const docs = useDocumentsList({ entityType: "agreements", entityId: agreementId, pageSize: 100 });
  const [documentId, setDocumentId] = useState("");
  return (
    <FormDialog title="Tambah addendum" description="Perubahan perjanjian yang sudah berlaku dicatat sebagai addendum berurutan." onClose={onClose}
      onSubmit={async (fd) => {
        await add.mutateAsync({ id: agreementId, data: { summary: String(fd.get("summary")).trim(), effectiveDate: opt(fd, "effectiveDate"), documentId: documentId || undefined } });
        await invalidateResource(qc, "agreements");
        toast.success("Addendum ditambahkan");
      }}>
      <div className="space-y-1.5"><Label htmlFor="am-sum">Ringkasan perubahan *</Label><Textarea id="am-sum" name="summary" required maxLength={5000} /></div>
      <div className="space-y-1.5"><Label htmlFor="am-eff">Tanggal berlaku</Label><Input id="am-eff" name="effectiveDate" type="date" /></div>
      <div className="space-y-1.5"><Label htmlFor="am-doc">Dokumen addendum</Label>
        <select id="am-doc" className={SELECT} value={documentId} onChange={(e) => setDocumentId(e.target.value)}>
          <option value="">Tanpa dokumen (unggah dulu di tab Dokumen bila ada)</option>
          {(docs.data?.data.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select></div>
    </FormDialog>
  );
}
