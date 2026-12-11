"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUserDirectory } from "@/features/users/use-user-directory";
import { useBpomUpdate } from "@/lib/api/generated/endpoints/bpom/bpom";
import type { BpomDetailDto } from "@/lib/api/generated/model";
import { invalidateBpom } from "@/lib/query-keys";

const SELECT = "h-9 w-full rounded-md border bg-background px-3 text-sm";
const d = (v?: string | null) => (v ? v.slice(0, 10) : "");

/** Data dan tiga tanggal BPOM yang dicatat terpisah (FR-BP-02). Status tidak ada di sini: hanya berubah lewat aksi. */
export function BpomEditDialog({ bpom, onClose }: { bpom: BpomDetailDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useBpomUpdate();
  const directory = useUserDirectory();
  const [pic, setPic] = useState(bpom.picUserId ?? "");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const val = (k: string) => String(fd.get(k) ?? "").trim() || null;
    setError(null);
    try {
      await update.mutateAsync({
        id: bpom.id,
        data: {
          notificationNo: val("notificationNo"),
          submittedDate: val("submittedDate"),
          noticeDate: val("noticeDate"),
          issuedDate: val("issuedDate"),
          expiryDate: val("expiryDate"),
          ...(pic && pic !== bpom.picUserId ? { picUserId: pic } : {}),
        },
      });
      await invalidateBpom(qc);
      toast.success("Data BPOM disimpan");
      onClose();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Ubah data BPOM</DialogTitle>
            <DialogDescription>
              Tanggal pemberitahuan berbeda dari tanggal terbit pada dokumen. Deadline produksi pertama dihitung dari tanggal pemberitahuan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5"><Label htmlFor="e-no">Nomor Notifikasi BPOM</Label><Input id="e-no" name="notificationNo" defaultValue={bpom.notificationNo ?? ""} maxLength={100} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="e-sub">Tanggal pengajuan</Label><Input id="e-sub" name="submittedDate" type="date" defaultValue={d(bpom.submittedDate)} /></div>
            <div className="space-y-1.5"><Label htmlFor="e-not">Tanggal pemberitahuan</Label><Input id="e-not" name="noticeDate" type="date" defaultValue={d(bpom.noticeDate)} /></div>
            <div className="space-y-1.5"><Label htmlFor="e-iss">Tanggal terbit (pada dokumen)</Label><Input id="e-iss" name="issuedDate" type="date" defaultValue={d(bpom.issuedDate)} /></div>
            <div className="space-y-1.5"><Label htmlFor="e-exp">Masa berlaku s.d.</Label><Input id="e-exp" name="expiryDate" type="date" defaultValue={d(bpom.expiryDate)} /></div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-pic">PIC</Label>
            <select id="e-pic" className={SELECT} value={pic} onChange={(e) => setPic(e.target.value)} disabled={directory.isLoading}>
              {!bpom.picUserId && <option value="">Belum ditunjuk</option>}
              {directory.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={update.isPending}>{update.isPending ? "Menyimpan…" : "Simpan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
