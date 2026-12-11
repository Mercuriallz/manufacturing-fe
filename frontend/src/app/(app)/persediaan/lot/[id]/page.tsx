"use client";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AllocationDialog, TransactionDialog } from "@/features/inventory/dialogs";
import {
  useAllocationsList, useAllocationsRelease, useLotsAvailableTransitions, useLotsGet, useLotsTransition, useTransactionsList,
} from "@/lib/api/generated/endpoints/inventory/inventory";
import { Can } from "@/lib/auth/session";
import { formatDate, formatDateTime, formatQty } from "@/lib/format";
import { lotActionLabel, lotQuality, txnTypeLabel } from "@/lib/format/status";
import { invalidateInventory } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function LotDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useLotsGet(id);
  const transitions = useLotsAvailableTransitions(id);
  const run = useLotsTransition();
  const txns = useTransactionsList({ inventoryBatchId: id, pageSize: 50 });
  const allocs = useAllocationsList({ inventoryBatchId: id, pageSize: 50 });
  const release = useAllocationsRelease();
  const [dlg, setDlg] = useState<"txn" | "alloc" | null>(null);
  const [releaseError, setReleaseError] = useState<unknown>(null);
  if (detail.isPending) return <PageSkeleton />;
  const l = detail.data?.data;
  if (detail.isError || !l) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;

  async function doRelease(allocId: string) {
    setReleaseError(null);
    try {
      await release.mutateAsync({ id: allocId });
      await invalidateInventory(qc);
      toast.success("Alokasi dilepas.");
    } catch (e) {
      setReleaseError(e);
    }
  }
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{l.item.code} · {l.item.name} <StatusBadge meta={lotQuality[l.qualityStatus]} /></span>}
        description={`Lot ${l.supplierLotNo ?? `#${l.id}`}`}
        actions={
          <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={lotActionLabel}
            onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateInventory(qc); return x; }} />
        }
      />
      {dlg === "txn" && <TransactionDialog lot={l} onClose={() => setDlg(null)} />}
      {dlg === "alloc" && <AllocationDialog lot={l} onClose={() => setDlg(null)} />}
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg border p-4 md:grid-cols-4">
        <Field label="Saldo fisik">{formatQty(l.qtyOnHand, l.item.uom)}</Field>
        <Field label="Teralokasi ke PO">{formatQty(l.qtyAllocated, l.item.uom)}</Field>
        <Field label="Tersedia">{formatQty(l.qtyAvailable, l.item.uom)}</Field>
        <Field label="Lokasi">{l.location ? `${l.location.code} · ${l.location.name}` : "–"}</Field>
        <Field label="Tanggal terima">{formatDate(l.receivedDate)}</Field>
        <Field label="Kedaluwarsa">{l.expiryDate ? <span className={l.isExpired ? "text-red-700" : ""}>{formatDate(l.expiryDate)}{l.isExpired ? " (lewat)" : ""}</span> : "–"}</Field>
      </dl>
      <div className="mb-4 flex flex-wrap gap-2">
        <Can I="create" a="InventoryTransaction"><Button size="sm" variant="outline" onClick={() => setDlg("txn")}>Catat transaksi</Button></Can>
        <Can I="create" a="StockAllocation"><Button size="sm" variant="outline" onClick={() => setDlg("alloc")}>Alokasikan ke PO</Button></Can>
      </div>
      <Tabs defaultValue="transaksi">
        <TabsList><TabsTrigger value="transaksi">Transaksi</TabsTrigger><TabsTrigger value="alokasi">Alokasi</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger></TabsList>
        <TabsContent value="transaksi" className="space-y-2 pt-4">
          {(txns.data?.data.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>}
          {(txns.data?.data.data ?? []).map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
              <div><p className="font-medium">{txnTypeLabel[t.txnType]}</p><p className="text-xs text-muted-foreground">{formatDateTime(t.txnDate)}{t.notes ? ` · ${t.notes}` : ""}</p></div>
              <p className={`tabular-nums font-medium ${Number(t.qty) < 0 ? "text-red-700" : ""}`}>{Number(t.qty) > 0 ? "+" : ""}{formatQty(t.qty, t.uom)}</p>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="alokasi" className="space-y-2 pt-4">
          {releaseError != null && <BlockedReasons error={releaseError} />}
          {(allocs.data?.data.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">Belum ada alokasi.</p>}
          {(allocs.data?.data.data ?? []).map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
              <div><p className="font-medium">Item PO #{a.poItemId}</p><p className="text-xs text-muted-foreground">{a.status === "aktif" ? "Aktif" : a.status === "dipakai" ? "Sudah dipakai" : "Dilepas"}</p></div>
              <div className="flex items-center gap-3">
                <p className="tabular-nums font-medium">{formatQty(a.qty, l.item.uom)}</p>
                {a.status === "aktif" && <Can I="update" a="StockAllocation"><Button size="sm" variant="outline" disabled={release.isPending} onClick={() => doRelease(a.id)}>Lepas</Button></Can>}
              </div>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="inventory_batches" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
