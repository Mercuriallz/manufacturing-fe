"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ActivityTimeline } from "@/components/app/activity-timeline";
import { DocumentList } from "@/components/app/document-list";
import { EvidenceUploader } from "@/components/app/evidence-uploader";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { TransitionActions } from "@/components/app/transition-actions";
import { Button } from "@/components/ui/button";
import { MaterialCheckToggle } from "@/features/inventory/material-check";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PoBilling } from "@/features/finance/po-billing";
import { PoCreateDialog } from "@/features/po/po-create-dialog";
import { PoEditDialog } from "@/features/po/po-edit-dialog";
import { PoItemDialog } from "@/features/po/po-item-dialog";
import { PoStageDialog } from "@/features/po/po-stage-dialog";
import {
  usePurchaseOrdersAvailableTransitions, usePurchaseOrdersCommitment, usePurchaseOrdersGet,
  usePurchaseOrdersRemoveItem, usePurchaseOrdersTransition,
} from "@/lib/api/generated/endpoints/purchase-orders/purchase-orders";
import type { PoDetailDtoPurchaseOrderItemsByPoItem } from "@/lib/api/generated/model";
import { Can, useCan } from "@/lib/auth/session";
import { formatDate, formatDateTime, formatQty, formatRupiah } from "@/lib/format";
import { poItemStatus, poStageStatus, poStatus, poType } from "@/lib/format/status";
import { invalidatePo } from "@/lib/query-keys";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-sm font-medium">{children}</dd></div>;
}

export default function PoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = usePurchaseOrdersGet(id);
  const transitions = usePurchaseOrdersAvailableTransitions(id);
  const run = usePurchaseOrdersTransition();
  const remove = usePurchaseOrdersRemoveItem();
  const [editing, setEditing] = useState(false);
  const [itemDlg, setItemDlg] = useState<{ item?: PoDetailDtoPurchaseOrderItemsByPoItem } | null>(null);
  const [stageDlg, setStageDlg] = useState(false);
  const [partialDlg, setPartialDlg] = useState(false);
  const can = useCan();
  const canBill = can("read", "InvoiceRequest");
  const isInduk = detail.data?.data.poType === "induk";
  const commitment = usePurchaseOrdersCommitment(id, { query: { enabled: isInduk } });
  if (detail.isPending) return <PageSkeleton />;
  const po = detail.data?.data;
  if (detail.isError || !po) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  const hasItems = po.poType !== "bpom" && po.poType !== "desain";
  const nextStage = Math.max(0, ...po.productionStagesByMasterPo.map((s) => s.stageNo)) + 1;

  async function removeItem(itemId: string) {
    try {
      await remove.mutateAsync({ id, itemId });
      await invalidatePo(qc);
      toast.success("Item dihapus");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Item tidak dapat dihapus");
    }
  }

  return (
    <>
      {po.frozen && (
        <div role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
          PO ini dibekukan karena pembatalan. Tahap dan PO Parsial baru tidak dapat dibuat.
        </div>
      )}
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-2">{po.poNo} <StatusBadge meta={poStatus[po.status]} /></span>}
        description={`${poType[po.poType]}${po.stageNo ? ` · tahap ${po.stageNo}` : ""} · ${po.client.legalName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Can I="update" a="PurchaseOrder"><Button size="sm" variant="outline" onClick={() => setEditing(true)}><Pencil /> Ubah data</Button></Can>
            <TransitionActions data={transitions.data?.data} isLoading={transitions.isPending}
              onRun={async (action, note) => { const r = await run.mutateAsync({ id, data: { action, note: note || undefined } }); await invalidatePo(qc); return r; }} />
          </div>
        }
      />

      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <dl className="grid grid-cols-2 gap-3 rounded-lg border p-4">
          <Field label="Klien"><Link className="underline-offset-2 hover:underline" href={`/klien/${po.client.id}`}>{po.client.legalName}</Link></Field>
          <Field label="Nilai total">{formatRupiah(po.totalValue)}</Field>
          {po.parentPo && <Field label="PO Induk"><Link className="underline-offset-2 hover:underline" href={`/po/${po.parentPo.id}`}>{po.parentPo.poNo}</Link></Field>}
          {po.poType === "induk" && <Field label="Deposit">{po.depositPct ? `${po.depositPct}%` : "–"}</Field>}
          {(po.poType === "sekaligus" || po.poType === "parsial") && <Field label="Uang muka (DP)">{po.dpPct ? `${po.dpPct}%` : "–"}</Field>}
          <Field label="Tanggal TTD klien">{formatDate(po.clientSignedDate)}</Field>
          <Field label="Tanggal disetujui">{formatDate(po.approvedDate)}</Field>
          <div className="col-span-2"><dt className="text-xs text-muted-foreground">Termin pembayaran</dt><dd className="text-sm">{po.paymentTerms || "–"}</dd></div>
        </dl>
        <div className="space-y-3 rounded-lg border p-4">
          <p className="text-sm font-medium">Verifikasi sebelum approval</p>
          <ul className="space-y-1.5 text-sm">
            <li>Legal (kesesuaian perjanjian): {po.verifications.legal ? <span className="font-medium">{po.verifications.legal.byName ?? "–"} · {formatDateTime(po.verifications.legal.at)}</span> : <span className="text-muted-foreground">belum</span>}</li>
            <li>Ops (kapasitas produksi): {po.verifications.ops ? <span className="font-medium">{po.verifications.ops.byName ?? "–"} · {formatDateTime(po.verifications.ops.at)}</span> : <span className="text-muted-foreground">belum</span>}</li>
            <li>Dokumen PO bertanda tangan: <span className="font-medium">{po.documentCount > 0 ? `${po.documentCount} berkas` : "belum diunggah"}</span></li>
          </ul>
          {po.commitment && (
            <p className="border-t pt-2 text-sm">Komitmen: <span className="font-medium">{formatQty(po.commitment.ordered)}</span> dipesan · {formatQty(po.commitment.allocated)} dialokasikan · sisa <span className="font-medium">{formatQty(po.commitment.remaining)}</span></p>
          )}
        </div>
      </div>

      <Tabs defaultValue={hasItems ? "item" : "dokumen"}>
        <TabsList>
          {hasItems && <TabsTrigger value="item">Item</TabsTrigger>}
          {isInduk && <TabsTrigger value="tahap">Tahap & komitmen</TabsTrigger>}
          {isInduk && <TabsTrigger value="parsial">PO Parsial</TabsTrigger>}
          {canBill && <TabsTrigger value="tagihan">Tagihan</TabsTrigger>}
          <TabsTrigger value="dokumen">Dokumen</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>

        {hasItems && (
          <TabsContent value="item" className="space-y-3 pt-4">
            <div className="flex justify-end"><Can I="update" a="PurchaseOrder"><Button size="sm" onClick={() => setItemDlg({})}><Plus /> Tambah item</Button></Can></div>
            {po.purchaseOrderItemsByPo.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada item.</p> : (
              <ul className="space-y-2">
                {po.purchaseOrderItemsByPo.map((it) => (
                  <li key={it.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border p-3">
                    <div className="min-w-0 text-sm">
                      <p className="font-medium">{it.product.name} <span className="text-xs font-normal text-muted-foreground">{it.product.productCode}</span></p>
                      <p className="text-xs text-muted-foreground">
                        {formatQty(it.qtyOrdered, it.uom)} × {formatRupiah(it.unitPrice)} = <span className="font-medium text-foreground">{formatRupiah(it.subtotal)}</span> · toleransi ±{it.tolerancePct}% · terserah {formatQty(it.qtyDelivered, it.uom)}
                      </p>
                      {(it.plannedProductionDate || it.plannedDeliveryDate) && <p className="text-xs text-muted-foreground">Produksi {formatDate(it.plannedProductionDate)} · serah {formatDate(it.plannedDeliveryDate)}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge meta={poItemStatus[it.status]} />
                      <Can I="update" a="PurchaseOrder">
                        <Button size="icon-sm" variant="ghost" aria-label={`Ubah item ${it.product.name}`} onClick={() => setItemDlg({ item: it })}><Pencil /></Button>
                        <Button size="icon-sm" variant="ghost" aria-label={`Hapus item ${it.product.name}`} disabled={remove.isPending} onClick={() => removeItem(it.id)}><Trash2 /></Button>
                      </Can>
                    </div>
                    <MaterialCheckToggle poItemId={it.id} />
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        )}

        {isInduk && (
          <TabsContent value="tahap" className="space-y-4 pt-4">
            {commitment.data?.data && (
              <div className="rounded-lg border p-4">
                <p className="mb-2 text-sm font-medium">Komitmen produk</p>
                <ul className="space-y-1.5 text-sm">
                  {commitment.data.data.items.map((c) => (
                    <li key={c.itemId} className="flex flex-wrap justify-between gap-2">
                      <span>{c.productName}</span>
                      <span className="text-muted-foreground">dipesan {formatQty(c.ordered, c.uom)} · dialokasikan {formatQty(c.allocated)} · sisa <span className="font-medium text-foreground">{formatQty(c.remaining)}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end"><Can I="update" a="PurchaseOrder"><Button size="sm" onClick={() => setStageDlg(true)}><Plus /> Tambah tahap</Button></Can></div>
            {po.productionStagesByMasterPo.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada rencana tahap.</p> : (
              <ul className="space-y-2">
                {po.productionStagesByMasterPo.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                    <div>
                      <p className="font-medium">Tahap {s.stageNo} · {formatQty(s.plannedQty)}</p>
                      <p className="text-xs text-muted-foreground">Rencana {formatDate(s.plannedDate)}</p>
                    </div>
                    <StatusBadge meta={poStageStatus[s.status]} />
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        )}

        {isInduk && (
          <TabsContent value="parsial" className="space-y-3 pt-4">
            <div className="flex justify-end"><Can I="create" a="PurchaseOrder"><Button size="sm" onClick={() => setPartialDlg(true)}><Plus /> Buat PO Parsial</Button></Can></div>
            {po.purchaseOrdersByParentPo.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada PO Parsial.</p> : (
              <ul className="space-y-2">
                {po.purchaseOrdersByParentPo.map((c) => (
                  <li key={c.id}>
                    <Link href={`/po/${c.id}`} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm hover:bg-muted/50">
                      <span className="font-medium">{c.poNo}{c.stageNo ? ` · tahap ${c.stageNo}` : ""} <span className="text-xs font-normal text-muted-foreground">{formatRupiah(c.totalValue)}</span></span>
                      <StatusBadge meta={poStatus[c.status]} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        )}

        {canBill && <TabsContent value="tagihan" className="pt-4"><PoBilling poId={id} active={po.status === "aktif"} isMaster={po.poType === "induk"} /></TabsContent>}

        <TabsContent value="dokumen" className="pt-4">
          <DocumentList entityType="purchase_orders" entityId={id}
            actions={<Can I="create" a="Document"><EvidenceUploader link={{ entityType: "purchase_orders", entityId: id }} docType="po_ttd_klien" docCategory="kerja_sama" label="Unggah PO bertanda tangan" /></Can>} />
        </TabsContent>
        <TabsContent value="riwayat" className="pt-4"><ActivityTimeline entityType="purchase_orders" entityId={id} /></TabsContent>
      </Tabs>

      {editing && <PoEditDialog po={po} onClose={() => setEditing(false)} />}
      {itemDlg && <PoItemDialog poId={id} item={itemDlg.item} onClose={() => setItemDlg(null)} />}
      {stageDlg && <PoStageDialog poId={id} nextNo={nextStage} onClose={() => setStageDlg(false)} />}
      {partialDlg && <PoCreateDialog fixedParent={{ id, poNo: po.poNo, clientId: po.clientId }} onClose={() => setPartialDlg(false)} />}
    </>
  );
}
