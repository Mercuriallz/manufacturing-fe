"use client";

import Link from "next/link";
import { useState } from "react";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { DetailChip, ListHeader, rowClass, StatusCell } from "@/components/app/list-table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ItemDialog, LocationDialog, ReceiveLotDialog, SupplierDialog } from "@/features/inventory/dialogs";
import {
  useLocationsList, useLotsList, usePackagingItemsList, useRawMaterialsList, useStockAlertsList, useSuppliersList,
} from "@/lib/api/generated/endpoints/inventory/inventory";
import type { LotsListQualityStatus, StockAlertsDtoAlertsItem } from "@/lib/api/generated/model";
import { Can } from "@/lib/auth/session";
import { formatDate, formatQty } from "@/lib/format";
import { alertSeverity, alertType, lotQuality } from "@/lib/format/status";

const SELECT = "h-9 rounded-md border bg-background px-3 text-sm";
const ITEM_GRID = "md:grid-cols-[8rem_minmax(0,1fr)_7rem_7rem_7rem_7rem]";
const LOT_GRID = "md:grid-cols-[minmax(0,1.2fr)_8rem_7rem_7rem_8rem_8rem_5.5rem]";

type StockAlert = StockAlertsDtoAlertsItem;

function AlertList({ alerts }: { alerts: StockAlert[] }) {
  if (!alerts.length) return <EmptyState title="Tidak ada peringatan" description="Tidak ada peringatan pada kategori ini." />;
  const href = (a: StockAlert) => (a.ref.type === "inventory_batches" ? `/persediaan/lot/${a.ref.id}` : null);
  return (
    <ul className="space-y-2">
      {alerts.map((a, i) => {
        const to = href(a);
        const body = (
          <>
            <StatusBadge meta={alertSeverity[a.severity]} />
            <div className="min-w-0 flex-1"><p className="text-sm font-medium">{alertType[a.type]}</p><p className="text-sm text-muted-foreground">{a.message}</p></div>
          </>
        );
        return <li key={i}>{to ? <Link href={to} className="flex items-start gap-3 rounded-lg border p-3 hover:bg-muted/50">{body}</Link> : <div className="flex items-start gap-3 rounded-lg border p-3">{body}</div>}</li>;
      })}
    </ul>
  );
}

function Alerts() {
  const q = useStockAlertsList();
  const [tab, setTab] = useState("semua");
  if (q.isPending) return <PageSkeleton rows={3} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const alerts = q.data.data.alerts;
  if (!alerts.length) return <EmptyState title="Tidak ada peringatan stok" description="Stok di atas minimum, tidak ada lot mendekati kedaluwarsa, dan rencana produksi tercukupi." />;
  // Hanya kategori yang punya isi yang menjadi tab; urutan mengikuti daftar jenis di alertType.
  const types = (Object.keys(alertType) as (keyof typeof alertType)[]).filter((t) => alerts.some((a) => a.type === t));
  const active = tab === "semua" || types.includes(tab as keyof typeof alertType) ? tab : "semua";
  const shown = active === "semua" ? alerts : alerts.filter((a) => a.type === active);
  const count = (t: string) => (t === "semua" ? alerts.length : alerts.filter((a) => a.type === t).length);
  return (
    <div className="space-y-3">
      <div role="tablist" className="flex flex-wrap gap-2">
        {["semua", ...types].map((t) => (
          <Button key={t} type="button" role="tab" aria-selected={active === t} size="sm" variant={active === t ? "default" : "outline"} onClick={() => setTab(t)}>
            {t === "semua" ? "Semua" : alertType[t as keyof typeof alertType]} ({count(t)})
          </Button>
        ))}
      </div>
      <AlertList alerts={shown} />
    </div>
  );
}

function Items({ kind }: { kind: "raw_material" | "packaging" }) {
  const raw = useRawMaterialsList({ pageSize: 100 }, { query: { enabled: kind === "raw_material" } });
  const pack = usePackagingItemsList({ pageSize: 100 }, { query: { enabled: kind === "packaging" } });
  const q = kind === "raw_material" ? raw : pack;
  if (q.isPending) return <PageSkeleton rows={4} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const rows = q.data?.data.data ?? [];
  if (!rows.length) return <EmptyState title="Belum ada item" description="Tambahkan master bahan baku atau kemasan lebih dulu." />;
  return (
    <>
      <ListHeader grid={ITEM_GRID} actions={false} cols={["Kode", "Nama", "Fisik", "Teralokasi", "Tersedia", "Minimum"]} />
      <ul className="space-y-2">
        {rows.map((r) => {
          const uom = "uom" in r ? (r.uom as string) : "pcs";
          const low = r.minStock !== null && Number(r.stock.available) < Number(r.minStock);
          return (
            <li key={r.id} className={rowClass(ITEM_GRID)}>
              <p className="text-sm font-medium">{r.code}</p>
              <p className="min-w-0 text-sm">{r.name}{"isClientSpecific" in r && r.isClientSpecific && <span className="ml-2 text-xs text-muted-foreground">khusus klien</span>}</p>
              <p className="text-sm tabular-nums">{formatQty(r.stock.physical, uom)}</p>
              <p className="text-sm tabular-nums">{formatQty(r.stock.allocated, uom)}</p>
              <p className={`text-sm tabular-nums ${low ? "font-semibold text-red-700" : ""}`}>{formatQty(r.stock.available, uom)}{low && <span className="sr-only"> (di bawah minimum)</span>}</p>
              <p className="text-sm tabular-nums text-muted-foreground">{r.minStock ? formatQty(r.minStock, uom) : "–"}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Lots() {
  const [f, setF] = useQueryStates({ lq: parseAsString.withDefault(""), lp: parseAsInteger.withDefault(1), lexp: parseAsString.withDefault(""), lstatus: parseAsString.withDefault("") });
  const q = useLotsList({ page: f.lp, pageSize: 20, q: f.lq || undefined, qualityStatus: (f.lstatus || undefined) as LotsListQualityStatus | undefined, expiringInDays: f.lexp ? Number(f.lexp) : undefined });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <input aria-label="Cari nomor lot" placeholder="Cari nomor lot…" className={`${SELECT} sm:w-60`} value={f.lq} onChange={(e) => setF({ lq: e.target.value || null, lp: 1 })} />
        <select aria-label="Filter mutu" className={SELECT} value={f.lstatus} onChange={(e) => setF({ lstatus: e.target.value || null, lp: 1 })}>
          <option value="">Semua status mutu</option>
          {Object.entries(lotQuality).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select aria-label="Filter kedaluwarsa" className={SELECT} value={f.lexp} onChange={(e) => setF({ lexp: e.target.value || null, lp: 1 })}>
          <option value="">Semua tanggal kedaluwarsa</option><option value="30">Kedaluwarsa ≤ 30 hari</option><option value="90">Kedaluwarsa ≤ 90 hari</option>
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada lot" description="Lot dibuat saat barang diterima." />
      ) : (
        <>
          <ListHeader grid={LOT_GRID} cols={["Item & lot", "Lokasi", "Fisik", "Tersedia", "Kedaluwarsa", "Status"]} />
          <ul className="space-y-2">
            {rows.map((l) => (
              <li key={l.id}>
                <Link href={`/persediaan/lot/${l.id}`} className={rowClass(LOT_GRID)}>
                  <div className="min-w-0 text-sm"><p className="font-medium">{l.item.code} · {l.item.name}</p><p className="text-xs text-muted-foreground">Lot {l.supplierLotNo ?? `#${l.id}`}</p></div>
                  <p className="text-sm">{l.location?.name ?? "–"}</p>
                  <p className="text-sm tabular-nums">{formatQty(l.qtyOnHand, l.item.uom)}</p>
                  <p className="text-sm tabular-nums">{formatQty(l.qtyAvailable, l.item.uom)}</p>
                  <p className={`text-sm ${l.isExpired ? "font-semibold text-red-700" : ""}`}>{l.expiryDate ? formatDate(l.expiryDate) : "–"}{l.isExpired && " (lewat)"}</p>
                  <StatusCell><StatusBadge meta={lotQuality[l.qualityStatus]} /></StatusCell>
                  <DetailChip />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} lot · halaman {f.lp} dari {pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={f.lp <= 1} onClick={() => setF({ lp: f.lp - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={f.lp >= pages} onClick={() => setF({ lp: f.lp + 1 })}>Berikutnya</Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function Masters() {
  const suppliers = useSuppliersList({ pageSize: 100 });
  const locations = useLocationsList({ pageSize: 100 });
  const [dlg, setDlg] = useState<"supplier" | "location" | null>(null);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {dlg === "supplier" && <SupplierDialog onClose={() => setDlg(null)} />}
      {dlg === "location" && <LocationDialog onClose={() => setDlg(null)} />}
      <section className="space-y-2">
        <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Pemasok</h2><Can I="create" a="Supplier"><Button size="sm" variant="outline" onClick={() => setDlg("supplier")}>Tambah pemasok</Button></Can></div>
        {(suppliers.data?.data.data ?? []).map((s) => <div key={s.id} className="rounded-lg border p-3 text-sm"><p className="font-medium">{s.name}</p>{s.contact && <p className="text-xs text-muted-foreground">{s.contact}</p>}</div>)}
        {suppliers.data?.data.data.length === 0 && <p className="text-sm text-muted-foreground">Belum ada pemasok.</p>}
      </section>
      <section className="space-y-2">
        <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Lokasi penyimpanan</h2><Can I="create" a="InventoryLocation"><Button size="sm" variant="outline" onClick={() => setDlg("location")}>Tambah lokasi</Button></Can></div>
        {(locations.data?.data.data ?? []).map((l) => <div key={l.id} className="rounded-lg border p-3 text-sm"><p className="font-medium">{l.code} · {l.name}</p></div>)}
        {locations.data?.data.data.length === 0 && <p className="text-sm text-muted-foreground">Belum ada lokasi.</p>}
      </section>
    </div>
  );
}

export default function InventoryPage() {
  const [dlg, setDlg] = useState<"raw" | "pack" | "receive" | null>(null);
  return (
    <>
      <PageHeader
        title="Persediaan"
        description="Stok fisik, teralokasi ke PO, dan tersedia ditampilkan terpisah. Stok hanya berubah lewat transaksi; lot baru masuk karantina sampai lulus mutu."
        actions={<Can I="create" a="InventoryBatch"><Button size="sm" onClick={() => setDlg("receive")}>Terima barang</Button></Can>}
      />
      {dlg === "receive" && <ReceiveLotDialog onClose={() => setDlg(null)} />}
      {dlg === "raw" && <ItemDialog kind="raw_material" onClose={() => setDlg(null)} />}
      {dlg === "pack" && <ItemDialog kind="packaging" onClose={() => setDlg(null)} />}
      <Tabs defaultValue="peringatan">
        <TabsList>
          <TabsTrigger value="peringatan">Peringatan</TabsTrigger><TabsTrigger value="bahan">Bahan baku</TabsTrigger><TabsTrigger value="kemasan">Kemasan</TabsTrigger>
          <TabsTrigger value="lot">Lot</TabsTrigger><TabsTrigger value="master">Pemasok & lokasi</TabsTrigger>
        </TabsList>
        <TabsContent value="peringatan" className="pt-4"><Alerts /></TabsContent>
        <TabsContent value="bahan" className="space-y-3 pt-4">
          <Can I="create" a="RawMaterial"><Button size="sm" variant="outline" onClick={() => setDlg("raw")}>Tambah bahan baku</Button></Can>
          <Items kind="raw_material" />
        </TabsContent>
        <TabsContent value="kemasan" className="space-y-3 pt-4">
          <Can I="create" a="PackagingItem"><Button size="sm" variant="outline" onClick={() => setDlg("pack")}>Tambah kemasan</Button></Can>
          <Items kind="packaging" />
        </TabsContent>
        <TabsContent value="lot" className="pt-4"><Lots /></TabsContent>
        <TabsContent value="master" className="pt-4"><Masters /></TabsContent>
      </Tabs>
    </>
  );
}
