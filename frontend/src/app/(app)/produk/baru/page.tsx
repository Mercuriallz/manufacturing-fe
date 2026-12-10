"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { ClientSelect } from "@/components/app/client-select";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useProductsCreate } from "@/lib/api/generated/endpoints/products/products";
import { invalidateResource } from "@/lib/query-keys";

export default function NewProductPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const create = useProductsCreate();
  const [clientId, setClientId] = useState("");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const opt = (k: string) => String(fd.get(k) ?? "").trim() || undefined;
    const shelf = opt("shelfLifeMonths");
    setError(null);
    try {
      const { data } = await create.mutateAsync({
        data: { clientId, name: String(fd.get("name")).trim(), category: opt("category"), specification: opt("specification"), formulaRef: opt("formulaRef"), shelfLifeMonths: shelf ? Number(shelf) : undefined },
      });
      await invalidateResource(qc, "products");
      toast.success("Produk dibuat");
      router.push(`/produk/${data.id}`);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <>
      <PageHeader title="Produk baru" />
      <form onSubmit={onSubmit} className="max-w-xl space-y-4">
        <div className="space-y-1.5"><Label htmlFor="clientId">Klien *</Label><ClientSelect id="clientId" required value={clientId} onChange={setClientId} /></div>
        <div className="space-y-1.5"><Label htmlFor="name">Nama produk *</Label><Input id="name" name="name" required maxLength={200} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="category">Kategori</Label><Input id="category" name="category" maxLength={100} /></div>
          <div className="space-y-1.5"><Label htmlFor="shelfLifeMonths">Masa simpan (bulan)</Label><Input id="shelfLifeMonths" name="shelfLifeMonths" type="number" min={1} step={1} /></div>
        </div>
        <div className="space-y-1.5"><Label htmlFor="formulaRef">Referensi formula</Label><Input id="formulaRef" name="formulaRef" maxLength={200} /></div>
        <div className="space-y-1.5"><Label htmlFor="specification">Spesifikasi</Label><Textarea id="specification" name="specification" maxLength={2000} /></div>
        {error != null && <BlockedReasons error={error} />}
        <div className="flex gap-2">
          <Button type="submit" disabled={create.isPending || !clientId}>{create.isPending ? "Menyimpan…" : "Simpan"}</Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>Batal</Button>
        </div>
      </form>
    </>
  );
}
