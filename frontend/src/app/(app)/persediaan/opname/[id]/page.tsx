"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QTY } from "@/features/inventory/dialogs";
import {
  useStockOpnamesAvailableTransitions, useStockOpnamesCounts, useStockOpnamesGet, useStockOpnamesTransition,
} from "@/lib/api/generated/endpoints/inventory/inventory";
import { Can, useCan } from "@/lib/auth/session";
import { formatDate, formatQty } from "@/lib/format";
import { opnameActionLabel, opnameStatus } from "@/lib/format/status";
import { invalidateInventory } from "@/lib/query-keys";

export default function OpnameDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useStockOpnamesGet(id);
  const transitions = useStockOpnamesAvailableTransitions(id);
  const run = useStockOpnamesTransition();
  const save = useStockOpnamesCounts();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const canEdit = useCan()("update", "StockOpname");
  if (detail.isPending) return <PageSkeleton />;
  const op = detail.data?.data;
  if (detail.isError || !op) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  const editable = op.status === "draft";
  const dirty = Object.entries(draft).filter(([, v]) => v.trim() !== "");

  async function saveCounts() {
    setError(null);
    try {
      await save.mutateAsync({ id, data: { counts: dirty.map(([lineId, qtyCounted]) => ({ lineId, qtyCounted: qtyCounted.trim() })) } });
      setDraft({});
      await invalidateInventory(qc);
      toast.success("Hasil hitung disimpan.");
    } catch (e) {
      setError(e);
    }
  }
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">Stock opname #{op.id} <StatusBadge meta={opnameStatus[op.status]} /></span>}
        description={`${formatDate(op.opnameDate)} · ${op.location?.name ?? "Semua lokasi"}`}
        actions={
          <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={opnameActionLabel}
            onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); setDraft({}); await invalidateInventory(qc); return x; }} />
        }
      />
      <Tabs defaultValue="hitung">
        <TabsList><TabsTrigger value="hitung">Hasil hitung</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger></TabsList>
        <TabsContent value="hitung" className="space-y-2 pt-4">
          {editable && <p className="text-sm text-muted-foreground">Isi hasil hitung fisik per lot. Selisih dihitung sistem dan baru mengubah saldo setelah disetujui.</p>}
          <div className="hidden grid-cols-[minmax(0,1fr)_7rem_9rem_7rem] gap-3 px-3 text-xs font-medium text-muted-foreground md:grid"><span>Lot</span><span>Saldo sistem</span><span>Hasil hitung</span><span>Selisih</span></div>
          {op.lines.map((l) => {
            const v = Number(l.variance ?? 0);
            return (
              <div key={l.id} className="grid items-center gap-x-3 gap-y-1 rounded-lg border p-3 text-sm md:grid-cols-[minmax(0,1fr)_7rem_9rem_7rem]">
                <Link href={`/persediaan/lot/${l.inventoryBatchId}`} className="min-w-0 underline-offset-2 hover:underline">
                  <span className="font-medium">{l.item?.code} · {l.item?.name}</span><span className="block text-xs text-muted-foreground">Lot {l.supplierLotNo ?? `#${l.inventoryBatchId}`}</span>
                </Link>
                <p className="tabular-nums">{formatQty(l.qtySystem, l.item?.uom ?? "")}</p>
                {editable ? (
                  canEdit ? (
                    <Input aria-label={`Hasil hitung lot ${l.supplierLotNo ?? l.inventoryBatchId}`} inputMode="decimal" pattern={QTY} placeholder={l.qtyCounted ?? "Isi hasil"}
                      value={draft[l.id] ?? ""} onChange={(e) => setDraft((d) => ({ ...d, [l.id]: e.target.value.replace(",", ".") }))} />
                  ) : <p className="tabular-nums">{l.qtyCounted ?? "–"}</p>
                ) : <p className="tabular-nums">{l.qtyCounted ? formatQty(l.qtyCounted, l.item?.uom ?? "") : "–"}</p>}
                <p className={`tabular-nums font-medium ${l.variance === null ? "text-muted-foreground" : v < 0 ? "text-red-700" : v > 0 ? "text-emerald-700" : ""}`}>
                  {l.variance === null ? "–" : `${v > 0 ? "+" : ""}${l.variance}`}
                </p>
              </div>
            );
          })}
          {error != null && <BlockedReasons error={error} />}
          {editable && <Can I="update" a="StockOpname"><Button size="sm" disabled={dirty.length === 0 || save.isPending} onClick={saveCounts}>{save.isPending ? "Menyimpan…" : `Simpan hasil hitung${dirty.length ? ` (${dirty.length})` : ""}`}</Button></Can>}
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="stock_opname" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
