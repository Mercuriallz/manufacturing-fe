"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useUserDirectory } from "@/features/users/use-user-directory";
import { useBpomCreate } from "@/lib/api/generated/endpoints/bpom/bpom";
import { useProductsList } from "@/lib/api/generated/endpoints/products/products";
import { invalidateBpom } from "@/lib/query-keys";

const SELECT = "h-9 w-full rounded-md border bg-background px-3 text-sm";

/**
 * Pengajuan Notifikasi BPOM baru per produk (FR-BP-01). Backend menolak bila produk masih punya pengajuan yang berjalan.
 * `fixedProduct` dipakai dari halaman produk; tanpa itu pengguna memilih produk.
 */
export function BpomCreateDialog({ fixedProduct, onClose }: { fixedProduct?: { id: string; name: string }; onClose: () => void }) {
  const qc = useQueryClient();
  const router = useRouter();
  const create = useBpomCreate();
  const directory = useUserDirectory();
  const products = useProductsList({ pageSize: 100 }, { query: { enabled: !fixedProduct } });
  const [productId, setProductId] = useState(fixedProduct?.id ?? "");
  const [pic, setPic] = useState("");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await create.mutateAsync({ data: { productId, picUserId: pic || undefined } });
      await invalidateBpom(qc);
      toast.success("Pengajuan BPOM dibuat");
      onClose();
      router.push(`/bpom/${res.data.id}`);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Pengajuan Notifikasi BPOM</DialogTitle>
            <DialogDescription>Satu pengajuan per produk. PIC yang ditunjuk langsung mendapat tugas persiapan dokumen.</DialogDescription>
          </DialogHeader>
          {fixedProduct ? (
            <div className="space-y-1.5"><Label>Produk</Label><p className="text-sm font-medium">{fixedProduct.name}</p></div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="b-prod">Produk *</Label>
              <select id="b-prod" required className={SELECT} value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">Pilih produk</option>
                {(products.data?.data.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="b-pic">PIC pengurusan BPOM</Label>
            <select id="b-pic" className={SELECT} value={pic} onChange={(e) => setPic(e.target.value)} disabled={directory.isLoading}>
              <option value="">Belum ditunjuk (wajib sebelum “Siap diajukan”)</option>
              {directory.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={create.isPending || !productId}>{create.isPending ? "Menyimpan…" : "Buat pengajuan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
