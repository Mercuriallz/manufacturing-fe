"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { SignaturePad, type SignaturePadHandle } from "@/components/app/signature-pad";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog } from "@/features/master/form-dialog";
import { useSignaturesSaveMine, useSignaturesSign } from "@/lib/api/generated/endpoints/documents/documents";
import { invalidateDocuments } from "@/lib/query-keys";

/**
 * Tanda tangan elektronik internal: memakai tanda tangan tersimpan, atau menggambar yang baru (boleh disimpan untuk
 * berikutnya). Identitas penanda tangan diambil backend dari sesi; yang dikirim hanya gambar dan catatan.
 */
export function SignDialog({ documentId, savedImage, onClose }: { documentId: string; savedImage: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const sign = useSignaturesSign();
  const save = useSignaturesSaveMine();
  const pad = useRef<SignaturePadHandle>(null);
  const [redraw, setRedraw] = useState(!savedImage);
  const [remember, setRemember] = useState(true);
  const [reason, setReason] = useState("");

  return (
    <FormDialog
      title="Tanda tangani dokumen"
      description="Versi terbaru dokumen akan dicap dengan tanda tangan, nama, peran, waktu, dan kode QR verifikasi pada lembar tanda tangan baru. Versi sebelumnya tetap tersimpan."
      submitLabel="Tanda tangani"
      onClose={onClose}
      onSubmit={async () => {
        let imagePng: string | undefined;
        if (redraw) {
          const drawn = pad.current?.toDataUrl();
          if (!drawn) throw new Error("Gambar tanda tangan Anda terlebih dulu.");
          imagePng = drawn;
          if (remember) await save.mutateAsync({ data: { imagePng } });
        }
        await sign.mutateAsync({ id: documentId, data: { imagePng, reason: reason.trim() || undefined } });
        await invalidateDocuments(qc);
        toast.success("Dokumen ditandatangani. Versi baru dibuat.");
      }}
    >
      {savedImage && !redraw ? (
        <div className="space-y-2">
          <Label>Tanda tangan tersimpan</Label>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={savedImage} alt="Tanda tangan tersimpan" className="h-24 rounded-md border bg-white p-2" />
          <Button type="button" variant="outline" size="sm" onClick={() => setRedraw(true)}>Gambar ulang</Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Label>Tanda tangan</Label>
          <SignaturePad handle={pad} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Simpan sebagai tanda tangan saya
          </label>
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="sig-reason">Catatan (opsional)</Label>
        <Textarea id="sig-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Mis. Disetujui sesuai rapat 10 Desember" />
      </div>
    </FormDialog>
  );
}
