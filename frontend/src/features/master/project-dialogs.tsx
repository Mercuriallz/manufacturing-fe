"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUsersDirectory } from "@/lib/api/generated/endpoints/users/users";
import { useProductsList } from "@/lib/api/generated/endpoints/products/products";
import { useProjectsAddProduct, useProjectsUpdate } from "@/lib/api/generated/endpoints/projects/projects";
import type { ProjectDetailDto } from "@/lib/api/generated/model";
import { invalidateResource } from "@/lib/query-keys";
import { FormDialog, SELECT, opt } from "./form-dialog";

/** Ubah proyek + tetapkan PIC CS/Legal/Ops. "Tandai siap" pada intake mensyaratkan ketiga PIC terisi. */
export function ProjectEditDialog({ project, onClose }: { project: ProjectDetailDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useProjectsUpdate();
  const csDir = useUsersDirectory({ role: "CS" });
  const legalDir = useUsersDirectory({ role: "LEGAL" });
  const opsDir = useUsersDirectory({ role: "OPS" });
  const dirs = { cs: csDir, legal: legalDir, ops: opsDir };
  const [pics, setPics] = useState({ cs: project.picCsId ?? "", legal: project.picLegalId ?? "", ops: project.picOpsId ?? "" });
  const picSelect = (key: "cs" | "legal" | "ops", label: string) => {
    const q = dirs[key];
    const rows = q.data?.data.data ?? [];
    return (
      <div className="space-y-1.5">
        <Label htmlFor={`pj-${key}`}>{label}</Label>
        <select id={`pj-${key}`} className={SELECT} value={pics[key]} disabled={q.isPending} onChange={(e) => setPics({ ...pics, [key]: e.target.value })}>
          <option value="">Belum ditetapkan</option>
          {pics[key] && !rows.some((o) => o.id === pics[key]) && <option value={pics[key]}>Pengguna #{pics[key]}</option>}
          {rows.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </div>
    );
  };
  return (
    <FormDialog title={`Ubah ${project.projectCode}`} description="Status intake berubah lewat tombol aksi. Tetapkan ketiga PIC sebelum “Tandai siap”." onClose={onClose}
      onSubmit={async (fd) => {
        await update.mutateAsync({ id: project.id, data: {
          name: opt(fd, "name"), startDate: opt(fd, "startDate"), notes: opt(fd, "notes"),
          picCsId: pics.cs || undefined, picLegalId: pics.legal || undefined, picOpsId: pics.ops || undefined,
        } });
        await invalidateResource(qc, "projects");
        toast.success("Proyek diperbarui");
      }}>
      <div className="space-y-1.5"><Label htmlFor="pj-name">Nama proyek *</Label><Input id="pj-name" name="name" required maxLength={200} defaultValue={project.name} /></div>
      <div className="space-y-1.5"><Label htmlFor="pj-start">Tanggal mulai</Label><Input id="pj-start" name="startDate" type="date" defaultValue={project.startDate ?? ""} /></div>
      <div className="grid gap-4 sm:grid-cols-3">{picSelect("cs", "PIC CS")}{picSelect("legal", "PIC Legal")}{picSelect("ops", "PIC Operasional")}</div>
      <div className="space-y-1.5"><Label htmlFor="pj-notes">Catatan</Label><Textarea id="pj-notes" name="notes" maxLength={2000} defaultValue={project.notes ?? ""} /></div>
    </FormDialog>
  );
}

/** Tautkan produk milik klien proyek ini (produk yang sudah tertaut tidak ditawarkan lagi). */
export function ProjectAddProductDialog({ project, onClose }: { project: ProjectDetailDto; onClose: () => void }) {
  const qc = useQueryClient();
  const add = useProjectsAddProduct();
  const products = useProductsList({ clientId: project.clientId, pageSize: 100 });
  const linked = new Set(project.projectProductsByProject.map((p) => p.productId));
  const options = (products.data?.data.data ?? []).filter((p) => !linked.has(p.id));
  const [productId, setProductId] = useState("");
  return (
    <FormDialog title="Tambah produk ke proyek" description="Hanya produk milik klien proyek ini." submitLabel="Tautkan" onClose={onClose} disabled={!productId}
      onSubmit={async () => {
        await add.mutateAsync({ id: project.id, data: { productId } });
        await invalidateResource(qc, "projects");
        toast.success("Produk ditautkan");
      }}>
      <div className="space-y-1.5">
        <Label htmlFor="pp-prod">Produk *</Label>
        <select id="pp-prod" required className={SELECT} value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">{products.isPending ? "Memuat…" : options.length ? "Pilih produk" : "Tidak ada produk yang bisa ditautkan"}</option>
          {options.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
    </FormDialog>
  );
}
