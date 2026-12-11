"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatInTimeZone } from "date-fns-tz";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUserDirectory } from "@/features/users/use-user-directory";
import { useClientsList } from "@/lib/api/generated/endpoints/clients/clients";
import { useProductsList } from "@/lib/api/generated/endpoints/products/products";
import { useProjectsList } from "@/lib/api/generated/endpoints/projects/projects";
import { useTasksCreate } from "@/lib/api/generated/endpoints/tasks/tasks";
import type { CreateTaskDtoEntityType } from "@/lib/api/generated/model";
import { useCanUnrestricted, useSession } from "@/lib/auth/session";
import { APP_TZ } from "@/lib/format";
import { invalidateTasks } from "@/lib/query-keys";

export const ENTITY_LABEL: Record<CreateTaskDtoEntityType, string> = { clients: "Klien", products: "Produk", projects: "Proyek", bpom_notifications: "Notifikasi BPOM" };
export const ENTITY_HREF: Record<string, string> = { clients: "/klien", products: "/produk", projects: "/proyek", bpom_notifications: "/bpom" };
const SELECT = "h-9 w-full rounded-md border bg-background px-3 text-sm";

export interface TaskEntity { type: CreateTaskDtoEntityType; id: string; label: string }

/**
 * Tugas baru (BRD §3: aktivitas, PIC, tanggal mulai, bukti). Deadline sengaja tidak ada di form: deadline dibuat sistem dari
 * tanggal peristiwa oleh Deadline Engine (BR-05, Fase 3), bukan diketik manual. Backend memutuskan siapa boleh menugaskan
 * siapa: Direktur/Manager Ops ke PIC mana pun yang terlihat; peran lain hanya untuk dirinya sendiri.
 */
export function TaskFormDialog({ entity, onClose }: { entity?: TaskEntity; onClose: () => void }) {
  const qc = useQueryClient();
  const { user: me } = useSession();
  const canAssignOthers = useCanUnrestricted()("create", "Task");
  const directory = useUserDirectory();
  const create = useTasksCreate();
  const [type, setType] = useState<CreateTaskDtoEntityType>(entity?.type ?? "clients");
  const [entityId, setEntityId] = useState(entity?.id ?? "");
  const [pic, setPic] = useState(me.id);
  const [evidence, setEvidence] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const free = !entity;
  const clients = useClientsList({ pageSize: 100 }, { query: { enabled: free && type === "clients" } });
  const products = useProductsList({ pageSize: 100 }, { query: { enabled: free && type === "products" } });
  const projects = useProjectsList({ pageSize: 100 }, { query: { enabled: free && type === "projects" } });
  const records =
    type === "clients" ? (clients.data?.data.data ?? []).map((c) => ({ id: c.id, label: c.legalName }))
    : type === "products" ? (products.data?.data.data ?? []).map((p) => ({ id: p.id, label: p.name }))
    : (projects.data?.data.data ?? []).map((p) => ({ id: p.id, label: p.name }));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    try {
      await create.mutateAsync({
        data: {
          entityType: type, entityId, title: String(fd.get("title")).trim(), picUserId: pic,
          startDate: String(fd.get("startDate") ?? "") || undefined, evidenceRequired: evidence,
        },
      });
      await invalidateTasks(qc);
      toast.success("Tugas dibuat");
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
            <DialogTitle>Tugas baru</DialogTitle>
            <DialogDescription>Setiap tugas wajib punya PIC. Status berubah lewat aksi, dan tugas yang mewajibkan bukti tidak bisa diselesaikan tanpa bukti.</DialogDescription>
          </DialogHeader>

          {entity ? (
            <div className="space-y-1.5"><Label>Terkait</Label><p className="text-sm">{ENTITY_LABEL[entity.type]}: <span className="font-medium">{entity.label}</span></p></div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
              <div className="space-y-1.5">
                <Label htmlFor="t-type">Terkait dengan</Label>
                <select id="t-type" className={SELECT} value={type} onChange={(e) => { setType(e.target.value as CreateTaskDtoEntityType); setEntityId(""); }}>
                  {(Object.keys(ENTITY_LABEL) as CreateTaskDtoEntityType[]).filter((t) => t !== "bpom_notifications").map((t) => <option key={t} value={t}>{ENTITY_LABEL[t]}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="t-entity">{ENTITY_LABEL[type]} *</Label>
                <select id="t-entity" required className={SELECT} value={entityId} onChange={(e) => setEntityId(e.target.value)}>
                  <option value="">Pilih {ENTITY_LABEL[type].toLowerCase()}</option>
                  {records.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </div>
            </div>
          )}

          <div className="space-y-1.5"><Label htmlFor="t-title">Aktivitas *</Label><Input id="t-title" name="title" required maxLength={300} placeholder="Mis. Kumpulkan dokumen NIB klien" /></div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="t-pic">PIC *</Label>
              <select id="t-pic" className={SELECT} value={pic} onChange={(e) => setPic(e.target.value)} disabled={!canAssignOthers || directory.isLoading}>
                {directory.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              {!canAssignOthers && <p className="text-xs text-muted-foreground">Peran Anda hanya dapat membuat tugas untuk diri sendiri.</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-start">Tanggal mulai</Label>
              <Input id="t-start" name="startDate" type="date" defaultValue={formatInTimeZone(new Date(), APP_TZ, "yyyy-MM-dd")} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Switch checked={evidence} onCheckedChange={setEvidence} /> Wajib bukti penyelesaian
          </label>
          <p className="text-xs text-muted-foreground">Deadline dibuat otomatis oleh sistem dari tanggal peristiwa (Deadline Engine) dan belum tersedia.</p>

          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={create.isPending || !entityId}>{create.isPending ? "Menyimpan…" : "Buat tugas"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
