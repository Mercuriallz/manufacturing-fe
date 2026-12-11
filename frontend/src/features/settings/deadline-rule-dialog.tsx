"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialog, SELECT } from "@/features/master/form-dialog";
import { useDeadlineRulesUpdate } from "@/lib/api/generated/endpoints/deadlines/deadlines";
import type { DeadlineRuleListItemDto } from "@/lib/api/generated/model";
import { invalidateDeadlines } from "@/lib/query-keys";

export const UNIT_LABEL = { hari_kerja: "Hari Kerja", hari_kalender: "Hari Kalender", bulan: "Bulan" } as const;
type Unit = keyof typeof UNIT_LABEL;

/** Ubah angka, satuan, dan status aktif aturan. Berlaku untuk deadline yang dibuat sesudahnya; deadline lama tidak dihitung ulang. */
export function DeadlineRuleDialog({ rule, onClose }: { rule: DeadlineRuleListItemDto; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useDeadlineRulesUpdate();
  const [amount, setAmount] = useState(rule.amount === null ? "" : String(rule.amount));
  const [unit, setUnit] = useState<Unit>(rule.unit as Unit);
  const [active, setActive] = useState(rule.isActive);
  return (
    <FormDialog title={`${rule.code} · ${rule.name}`} description="Perubahan hanya berlaku untuk deadline yang dibuat sesudahnya. Deadline yang sudah ada tidak dihitung ulang." onClose={onClose}
      onSubmit={async () => {
        await update.mutateAsync({ id: rule.id, data: { amount: amount === "" ? null : Number(amount), unit, isActive: active } });
        await invalidateDeadlines(qc);
        toast.success("Aturan deadline diperbarui");
      }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="dr-amt">Angka</Label>
          <Input id="dr-amt" type="number" min={0} max={3650} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Belum ditetapkan" /></div>
        <div className="space-y-1.5"><Label htmlFor="dr-unit">Satuan</Label>
          <select id="dr-unit" className={SELECT} value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
            {Object.entries(UNIT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Aktif (butuh angka)</label>
    </FormDialog>
  );
}
