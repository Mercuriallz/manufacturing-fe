"use client";

import { useState } from "react";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeadlineRuleDialog, UNIT_LABEL } from "@/features/settings/deadline-rule-dialog";
import { useDeadlineRulesList } from "@/lib/api/generated/endpoints/deadlines/deadlines";
import type { DeadlineRuleListItemDto } from "@/lib/api/generated/model";
import { useCanUnrestricted } from "@/lib/auth/session";

const KIND: Record<string, string> = { kontraktual: "Deadline kontraktual", sla: "SLA internal" };

/** Aturan deadline dan SLA adalah konfigurasi (aturan emas #8), bukan konstanta di kode. */
export default function DeadlineRulesPage() {
  const q = useDeadlineRulesList();
  const canEdit = useCanUnrestricted()("update", "DeadlineRule");
  const [editing, setEditing] = useState<DeadlineRuleListItemDto | null>(null);
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const rules = q.data.data;
  return (
    <>
      <PageHeader title="Aturan Deadline & SLA" description="Angka dan satuan tiap deadline. Perubahan berlaku untuk deadline baru; yang sudah berjalan tidak dihitung ulang." />
      {rules.length === 0 ? <EmptyState title="Belum ada aturan" /> : (["kontraktual", "sla"] as const).map((kind) => {
        const list = rules.filter((r) => r.kind === kind);
        if (list.length === 0) return null;
        return (
          <section key={kind} className="mb-6">
            <h2 className="mb-2 text-sm font-semibold">{KIND[kind]}</h2>
            <ul className="divide-y rounded-lg border">
              {list.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{r.code} · {r.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.amount === null ? "Angka belum ditetapkan" : `${r.amount} ${UNIT_LABEL[r.unit as keyof typeof UNIT_LABEL] ?? r.unit} ${r.direction} ${r.baseEvent}`}
                      {r.defaultArticleRef ? ` · ${r.defaultArticleRef}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.isActive ? <Badge>Aktif</Badge> : <Badge variant="outline">Nonaktif</Badge>}
                    {canEdit && <Button size="sm" variant="outline" onClick={() => setEditing(r)}>Ubah</Button>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {editing && <DeadlineRuleDialog rule={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
