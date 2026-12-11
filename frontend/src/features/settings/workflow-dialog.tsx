"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { DecimalInput, decimalOrUndefined } from "@/features/po/decimal-input";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import { useApprovalWorkflowsCreate, useApprovalWorkflowsUpdate } from "@/lib/api/generated/endpoints/approvals/approvals";
import type { ApprovalWorkflowDto, ApprovalWorkflowListDto } from "@/lib/api/generated/model";
import { invalidateResource } from "@/lib/query-keys";

export const TYPE_LABEL: Record<string, string> = { agreement: "Perjanjian", po: "Purchase Order" };
type Role = ApprovalWorkflowListDto["roles"][number];
type Step = { stepKind: "periksa" | "setujui"; roleId: string };

/** Tambah atau ubah satu alur persetujuan. Langkah alur yang sedang dipakai permintaan berjalan dikunci backend. */
export function WorkflowDialog({ workflow, roles, onClose }: { workflow?: ApprovalWorkflowDto; roles: Role[]; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useApprovalWorkflowsCreate();
  const update = useApprovalWorkflowsUpdate();
  const [type, setType] = useState(workflow?.transactionType ?? "po");
  const [min, setMin] = useState(workflow?.minValue ?? "");
  const [max, setMax] = useState(workflow?.maxValue ?? "");
  const [mode, setMode] = useState<"salah_satu" | "semua_berurutan">(workflow?.mode ?? "salah_satu");
  const [active, setActive] = useState(workflow?.isActive ?? true);
  const [steps, setSteps] = useState<Step[]>(workflow?.steps.map((s) => ({ stepKind: s.stepKind, roleId: s.roleId })) ?? [{ stepKind: "setujui", roleId: roles.find((r) => r.code === "DIR")?.id ?? "" }]);
  const setStep = (i: number, p: Partial<Step>) => setSteps(steps.map((s, k) => (k === i ? { ...s, ...p } : s)));
  return (
    <FormDialog title={workflow ? `Ubah alur ${TYPE_LABEL[workflow.transactionType] ?? workflow.transactionType}` : "Alur persetujuan baru"} onClose={onClose}
      description="Pengusul atau pemeriksa tidak boleh menjadi penyetuju pada permintaan yang sama (BR-16). Rentang nilai tidak boleh bertumpuk dengan alur aktif lain."
      disabled={steps.some((s) => !s.roleId)}
      onSubmit={async () => {
        const data = { minValue: decimalOrUndefined(min) ?? null, maxValue: decimalOrUndefined(max) ?? null, mode, isActive: active, steps };
        if (workflow) await update.mutateAsync({ id: workflow.id, data });
        else await create.mutateAsync({ data: { ...data, transactionType: type as "agreement" | "po" } });
        await invalidateResource(qc, "approval-workflows");
        toast.success("Alur persetujuan disimpan");
      }}>
      {!workflow && (
        <div className="space-y-1.5"><Label htmlFor="w-type">Jenis transaksi</Label>
          <select id="w-type" className={SELECT} value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="w-min">Nilai minimum (Rp)</Label><DecimalInput id="w-min" value={min} onChange={setMin} placeholder="Tanpa batas" /></div>
        <div className="space-y-1.5"><Label htmlFor="w-max">Nilai maksimum (Rp)</Label><DecimalInput id="w-max" value={max} onChange={setMax} placeholder="Tanpa batas" /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="w-mode">Mode</Label>
        <select id="w-mode" className={SELECT} value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
          <option value="salah_satu">Salah satu penyetuju cukup</option>
          <option value="semua_berurutan">Semua langkah berurutan</option>
        </select></div>
      <div className="space-y-2">
        <Label>Langkah (berurutan)</Label>
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-5 text-sm text-muted-foreground">{i + 1}.</span>
            <select aria-label={`Jenis langkah ${i + 1}`} className={SELECT} value={s.stepKind} onChange={(e) => setStep(i, { stepKind: e.target.value as Step["stepKind"] })}>
              <option value="periksa">Periksa</option><option value="setujui">Setujui</option>
            </select>
            <select aria-label={`Peran langkah ${i + 1}`} className={SELECT} value={s.roleId} onChange={(e) => setStep(i, { roleId: e.target.value })}>
              <option value="">Pilih peran</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={`Hapus langkah ${i + 1}`} disabled={steps.length === 1} onClick={() => setSteps(steps.filter((_, k) => k !== i))}><Trash2 /></Button>
          </div>
        ))}
        <Button type="button" size="sm" variant="outline" onClick={() => setSteps([...steps, { stepKind: "setujui", roleId: "" }])}><Plus /> Tambah langkah</Button>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Aktif</label>
    </FormDialog>
  );
}
