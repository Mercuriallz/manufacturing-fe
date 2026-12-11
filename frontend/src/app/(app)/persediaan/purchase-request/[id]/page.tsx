"use client";

import { use } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  usePurchaseRequestsAvailableTransitions, usePurchaseRequestsGet, usePurchaseRequestsTransition,
} from "@/lib/api/generated/endpoints/inventory/inventory";
import { formatDate, formatQty } from "@/lib/format";
import { purchaseRequestActionLabel, purchaseRequestStatus } from "@/lib/format/status";
import { invalidateInventory } from "@/lib/query-keys";

export default function PurchaseRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = usePurchaseRequestsGet(id);
  const transitions = usePurchaseRequestsAvailableTransitions(id);
  const run = usePurchaseRequestsTransition();
  if (detail.isPending) return <PageSkeleton />;
  const pr = detail.data?.data;
  if (detail.isError || !pr) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{pr.prNo} <StatusBadge meta={purchaseRequestStatus[pr.status]} /></span>}
        description={`Dibuat ${formatDate(pr.createdAt)}${pr.poNo ? ` · untuk ${pr.poNo}` : ""}`}
        actions={
          <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending} labels={purchaseRequestActionLabel}
            onRun={async (action, note) => { const x = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidateInventory(qc); return x; }} />
        }
      />
      {pr.status === "dipesan" && <p className="mb-4 text-sm text-muted-foreground">Saat barang tiba, catat penerimaan lot di menu Persediaan lalu tandai Purchase Request ini diterima (catatan wajib, mis. nomor surat jalan).</p>}
      <Tabs defaultValue="item">
        <TabsList><TabsTrigger value="item">Item</TabsTrigger><TabsTrigger value="riwayat">Riwayat</TabsTrigger></TabsList>
        <TabsContent value="item" className="space-y-2 pt-4">
          {pr.items.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm">
              <p className="font-medium">{i.item.code} · {i.item.name}</p>
              <p className="tabular-nums">{formatQty(i.qty, i.item.uom)}</p>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="purchase_requests" entityId={id} /></TabsContent>
      </Tabs>
    </>
  );
}
