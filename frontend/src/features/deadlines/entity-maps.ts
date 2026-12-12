/** Rute daftar/detail per `entity_type` backend, dipakai notifikasi dan deadline untuk membuka record terkait. */
export const DEADLINE_ENTITY_HREF: Record<string, string> = {
  clients: "/klien", products: "/produk", projects: "/proyek", agreements: "/perjanjian", bpom_notifications: "/bpom",
  purchase_orders: "/po", tasks: "/tugas", documents: "/dokumen", deposits: "/keuangan/deposit",
  reconciliations: "/keuangan/rekonsiliasi", production_records: "/produksi", deliveries: "/penyerahan", complaints: "/komplain", legal_notices: "/hukum", invoices: "/keuangan/invoice", invoice_requests: "/keuangan/permintaan",
  inventory_batches: "/persediaan/lot", purchase_requests: "/persediaan/purchase-request", stock_opname: "/persediaan/opname",
};
/** Entitas tanpa halaman detail: tautan menuju daftarnya saja. */
const LIST_ONLY: Record<string, string> = {
  payments: "/keuangan/pembayaran", approval_requests: "/persetujuan",
  raw_materials: "/persediaan", packaging_items: "/persediaan", purchase_order_items: "/po",
};

export const DEADLINE_ENTITY_LABEL: Record<string, string> = {
  clients: "Klien", products: "Produk", projects: "Proyek", agreements: "Perjanjian", bpom_notifications: "Notifikasi BPOM",
  purchase_orders: "Purchase Order", tasks: "Tugas", documents: "Dokumen", deposits: "Deposit", reconciliations: "Rekonsiliasi", production_records: "Kesiapan produksi",
  invoices: "Invoice", invoice_requests: "Permintaan invoice", payments: "Pembayaran", approval_requests: "Persetujuan",
  inventory_batches: "Lot persediaan", purchase_requests: "Purchase Request", stock_opname: "Stock opname",
  raw_materials: "Bahan baku", packaging_items: "Kemasan", purchase_order_items: "Item PO",
};

export function entityHref(type?: string | null, id?: string | null): string | null {
  if (!type) return null;
  if (DEADLINE_ENTITY_HREF[type]) return id ? `${DEADLINE_ENTITY_HREF[type]}/${id}` : DEADLINE_ENTITY_HREF[type];
  return LIST_ONLY[type] ?? null;
}
