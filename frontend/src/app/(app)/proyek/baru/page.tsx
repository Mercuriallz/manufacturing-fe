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
import { useProjectsCreate } from "@/lib/api/generated/endpoints/projects/projects";
import { invalidateResource } from "@/lib/query-keys";

export default function NewProjectPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const create = useProjectsCreate();
  const [clientId, setClientId] = useState("");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const opt = (k: string) => String(fd.get(k) ?? "").trim() || undefined;
    setError(null);
    try {
      const { data } = await create.mutateAsync({ data: { clientId, name: String(fd.get("name")).trim(), startDate: opt("startDate"), notes: opt("notes") } });
      await invalidateResource(qc, "projects");
      toast.success("Proyek dibuat");
      router.push(`/proyek/${data.id}`);
    } catch (err) { setError(err); }
  }

  return (
    <>
      <PageHeader title="Proyek baru" />
      <form onSubmit={onSubmit} className="max-w-xl space-y-4">
        <div className="space-y-1.5"><Label htmlFor="clientId">Klien *</Label><ClientSelect id="clientId" required value={clientId} onChange={setClientId} /></div>
        <div className="space-y-1.5"><Label htmlFor="name">Nama proyek *</Label><Input id="name" name="name" required maxLength={200} /></div>
        <div className="space-y-1.5"><Label htmlFor="startDate">Tanggal mulai</Label><Input id="startDate" name="startDate" type="date" /></div>
        <div className="space-y-1.5"><Label htmlFor="notes">Catatan</Label><Textarea id="notes" name="notes" maxLength={2000} /></div>
        {error != null && <BlockedReasons error={error} />}
        <div className="flex gap-2">
          <Button type="submit" disabled={create.isPending || !clientId}>{create.isPending ? "Menyimpan…" : "Simpan"}</Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>Batal</Button>
        </div>
      </form>
    </>
  );
}
