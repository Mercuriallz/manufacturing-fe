"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/page-header";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { useClientsCreate } from "@/lib/api/generated/endpoints/clients/clients";
import { CreateClientDtoEntityType } from "@/lib/api/generated/model";
import { invalidateResource } from "@/lib/query-keys";

export default function NewClientPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const create = useClientsCreate();
  const [entityType, setEntityType] = useState<CreateClientDtoEntityType>("badan_usaha");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const opt = (k: string) => (String(fd.get(k) ?? "").trim() || undefined);
    setError(null);
    try {
      const { data } = await create.mutateAsync({
        data: {
          legalName: String(fd.get("legalName")).trim(), entityType,
          brandName: opt("brandName"), nib: opt("nib"), address: opt("address"), phone: opt("phone"), email: opt("email"),
        },
      });
      await invalidateResource(qc, "clients");
      data.warnings?.forEach((w) => toast.warning(w.message));
      toast.success("Klien dibuat");
      router.push(`/klien/${data.id}`);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <>
      <PageHeader title="Klien baru" />
      <form onSubmit={onSubmit} className="max-w-xl space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="legalName">Nama badan usaha / perorangan *</Label>
          <Input id="legalName" name="legalName" required maxLength={200} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="entityType">Jenis</Label>
          <select id="entityType" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={entityType}
            onChange={(e) => setEntityType(e.target.value as CreateClientDtoEntityType)}>
            <option value="badan_usaha">Badan usaha</option>
            <option value="perorangan">Perorangan</option>
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="brandName">Merek</Label><Input id="brandName" name="brandName" maxLength={200} /></div>
          <div className="space-y-1.5"><Label htmlFor="nib">NIB</Label><Input id="nib" name="nib" maxLength={50} /></div>
          <div className="space-y-1.5"><Label htmlFor="phone">Telepon</Label><Input id="phone" name="phone" inputMode="tel" maxLength={30} /></div>
          <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" /></div>
        </div>
        <div className="space-y-1.5"><Label htmlFor="address">Alamat</Label><Textarea id="address" name="address" maxLength={1000} /></div>
        {error != null && <BlockedReasons error={error} />}
        <div className="flex gap-2">
          <Button type="submit" disabled={create.isPending}>{create.isPending ? "Menyimpan…" : "Simpan"}</Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>Batal</Button>
        </div>
      </form>
    </>
  );
}
