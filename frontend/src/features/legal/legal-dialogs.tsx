"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import { useAgreementsList } from "@/lib/api/generated/endpoints/agreements/agreements";
import { useLegalNoticesCreate, useLegalNoticesUpdate } from "@/lib/api/generated/endpoints/legal-notices/legal-notices";
import type { CreateLegalNoticeDtoNoticeType, LegalNoticeDto } from "@/lib/api/generated/model";
import { legalNoticeType } from "@/lib/format/status";
import { invalidateLegalNotices } from "@/lib/query-keys";

const TYPES = Object.keys(legalNoticeType) as CreateLegalNoticeDtoNoticeType[];

/** Surat hukum baru: hanya untuk perjanjian yang sudah ditandatangani (backend menolak selainnya). */
export function LegalNoticeDialog({ presetAgreementId, onClose }: { presetAgreementId?: string; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useLegalNoticesCreate();
  const agreements = useAgreementsList({ signStatus: "ditandatangani", pageSize: 100 });
  const [agreementId, setAgreementId] = useState(presetAgreementId ?? "");
  const [noticeType, setNoticeType] = useState<string>("teguran");
  const [description, setDescription] = useState("");
  return (
    <FormDialog
      title="Surat hukum baru"
      description="Susun draf lebih dulu. Tanggal kirim/terima dicatat setelah Direktur menyetujui, dan baru saat itu deadline dihitung."
      submitLabel="Buat draf"
      onClose={onClose}
      onSubmit={async () => {
        if (!agreementId) throw new Error("Pilih perjanjian.");
        if (!description.trim()) throw new Error("Uraian surat wajib diisi.");
        await create.mutateAsync({ data: { agreementId, noticeType: noticeType as CreateLegalNoticeDtoNoticeType, description: description.trim() } });
        await invalidateLegalNotices(qc);
        toast.success("Draf surat dibuat");
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ln-type">Jenis</Label>
          <select id="ln-type" className={SELECT} value={noticeType} onChange={(e) => setNoticeType(e.target.value)}>
            {TYPES.map((t) => <option key={t} value={t}>{legalNoticeType[t]}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ln-ag">Perjanjian</Label>
          <select id="ln-ag" className={SELECT} value={agreementId} disabled={!!presetAgreementId} onChange={(e) => setAgreementId(e.target.value)}>
            <option value="">Pilih perjanjian…</option>
            {(agreements.data?.data.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.agreementNo}</option>)}
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ln-desc">Uraian surat</Label>
        <Textarea id="ln-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="text-base md:text-sm"
          placeholder="Mis. Teguran atas keterlambatan pembayaran invoice, merujuk pasal 12" />
      </div>
    </FormDialog>
  );
}

/**
 * Ubah isian menurut status: uraian saat draft, tanggal peristiwa/efektif sebelum dicatat, inventarisasi saat berjalan,
 * hasil penyelesaian saat berjalan/inventarisasi. Backend menolak isian yang terkunci.
 */
export function LegalNoticeEditDialog({ notice, onClose }: { notice: LegalNoticeDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useLegalNoticesUpdate();
  const s = notice.status;
  const canDesc = s === "draft";
  const canDates = s === "draft" || s === "disetujui";
  const canInventory = notice.noticeType === "pengakhiran" && s === "berjalan";
  const canResolution = s === "berjalan" || s === "inventarisasi";
  const [description, setDescription] = useState(notice.description);
  const [eventDate, setEventDate] = useState(notice.eventDate?.slice(0, 10) ?? "");
  const [effectiveDate, setEffectiveDate] = useState(notice.effectiveDate?.slice(0, 10) ?? "");
  const [inventoryDate, setInventoryDate] = useState(notice.inventoryDate?.slice(0, 10) ?? "");
  const [resolution, setResolution] = useState(notice.resolution ?? "");
  const eventLabel = notice.noticeType === "teguran" ? "Tanggal teguran diterima" : notice.noticeType === "force_majeure" ? "Tanggal Force Majeure terjadi" : "Tanggal pemberitahuan pengakhiran";
  return (
    <FormDialog
      title="Ubah surat hukum"
      description="Isian yang terkunci pada status ini tidak ditampilkan."
      onClose={onClose}
      onSubmit={async () => {
        await update.mutateAsync({
          id: notice.id,
          data: {
            ...(canDesc && { description: description.trim() }),
            ...(canDates && { eventDate: eventDate || null }),
            ...(canDates && notice.noticeType === "pengakhiran" && { effectiveDate: effectiveDate || null }),
            ...(canInventory && { inventoryDate: inventoryDate || null }),
            ...(canResolution && { resolution: resolution.trim() || null }),
          },
        });
        await invalidateLegalNotices(qc);
        toast.success("Surat hukum diperbarui");
      }}
    >
      {canDesc && (
        <div className="space-y-1.5">
          <Label htmlFor="le-desc">Uraian surat</Label>
          <Textarea id="le-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="text-base md:text-sm" />
        </div>
      )}
      {canDates && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="le-event">{eventLabel}</Label>
            <Input id="le-event" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            <p className="text-xs text-muted-foreground">Diisi setelah surat disetujui dan dikirim/diterima.</p>
          </div>
          {notice.noticeType === "pengakhiran" && (
            <div className="space-y-1.5">
              <Label htmlFor="le-eff">Tanggal efektif (opsional)</Label>
              <Input id="le-eff" type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
              <p className="text-xs text-muted-foreground">Kosong: dihitung sistem{notice.noticeDays ? ` (${notice.noticeDays} Hari Kalender setelah pemberitahuan)` : ""}.</p>
            </div>
          )}
        </div>
      )}
      {canInventory && (
        <div className="space-y-1.5">
          <Label htmlFor="le-inv">Tanggal inventarisasi produk dan kemasan</Label>
          <Input id="le-inv" type="date" value={inventoryDate} onChange={(e) => setInventoryDate(e.target.value)} />
        </div>
      )}
      {canResolution && (
        <div className="space-y-1.5">
          <Label htmlFor="le-res">Hasil penyelesaian</Label>
          <Textarea id="le-res" value={resolution} onChange={(e) => setResolution(e.target.value)} className="text-base md:text-sm"
            placeholder="Mis. Klien memperbaiki kelalaian pada …" />
        </div>
      )}
      {!canDesc && !canDates && !canInventory && !canResolution && <p className="text-sm text-muted-foreground">Tidak ada isian yang dapat diubah pada status ini.</p>}
    </FormDialog>
  );
}
