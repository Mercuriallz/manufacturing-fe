"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useProductsUpdate } from "@/lib/api/generated/endpoints/products/products";
import type { ProductDto } from "@/lib/api/generated/model";
import { invalidateResource } from "@/lib/query-keys";
import { FormDialog, opt } from "./form-dialog";

/** Ubah data produk. Status sampel hanya berubah lewat tombol aksi. */
export function ProductEditDialog({ product, onClose }: { product: ProductDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useProductsUpdate();
  return (
    <FormDialog title={`Ubah ${product.productCode}`} description="Status sampel berubah lewat tombol aksi, bukan dari form ini." onClose={onClose}
      onSubmit={async (fd) => {
        const shelf = opt(fd, "shelf");
        await update.mutateAsync({ id: product.id, data: {
          name: opt(fd, "name"), category: opt(fd, "category"), formulaRef: opt(fd, "formulaRef"), specification: opt(fd, "specification"),
          shelfLifeMonths: shelf ? Number(shelf) : undefined,
        } });
        await invalidateResource(qc, "products");
        toast.success("Data produk diperbarui");
      }}>
      <div className="space-y-1.5"><Label htmlFor="p-name">Nama produk *</Label><Input id="p-name" name="name" required maxLength={200} defaultValue={product.name} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="p-cat">Kategori</Label><Input id="p-cat" name="category" maxLength={100} defaultValue={product.category ?? ""} /></div>
        <div className="space-y-1.5"><Label htmlFor="p-shelf">Masa simpan (bulan)</Label><Input id="p-shelf" name="shelf" type="number" min={1} max={120} defaultValue={product.shelfLifeMonths ?? ""} /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="p-formula">Referensi formula</Label><Input id="p-formula" name="formulaRef" maxLength={200} defaultValue={product.formulaRef ?? ""} /></div>
      <div className="space-y-1.5"><Label htmlFor="p-spec">Spesifikasi</Label><Textarea id="p-spec" name="specification" maxLength={2000} defaultValue={product.specification ?? ""} /></div>
    </FormDialog>
  );
}
