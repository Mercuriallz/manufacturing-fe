import type { QueryClient } from "@tanstack/react-query";

/**
 * Helper invalidasi per domain (FE spec §8). Query key milik Orval berupa path URL, jadi invalidasi memakai prefix path.
 * Setelah mutasi/transisi: detail, daftar, available-transitions, dan riwayat entitas ikut dimuat ulang.
 */
const prefix = (qc: QueryClient, ...paths: string[]) =>
  Promise.all(
    paths.map((p) =>
      qc.invalidateQueries({
        predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith(p),
      }),
    ),
  );

export const invalidateResource = (qc: QueryClient, resource: string) =>
  prefix(qc, `/api/v1/${resource}`, "/api/v1/activity-logs", "/api/v1/approvals", "/api/v1/dashboard");
export const invalidateTasks = (qc: QueryClient) => prefix(qc, "/api/v1/tasks", "/api/v1/activity-logs", "/api/v1/dashboard");
/** Banyak guard transisi menghitung dokumen (naskah perjanjian, BA sampel, TTD PO, hasil QC), jadi available-transitions entitas itu ikut dimuat ulang. */
const DOCUMENT_DEPENDENT = ["agreements", "products", "projects", "purchase-orders", "bpom-notifications", "production-records", "production-batches", "qc-records", "reconciliations", "deposits", "invoices", "payments", "deliveries", "complaints", "legal-notices"];
export const invalidateDocuments = (qc: QueryClient) =>
  prefix(qc, "/api/v1/documents", "/api/v1/signatures", "/api/v1/activity-logs", "/api/v1/tasks", ...DOCUMENT_DEPENDENT.map((r) => `/api/v1/${r}`));
export const invalidateUsers = (qc: QueryClient) => prefix(qc, "/api/v1/users", "/api/v1/roles", "/api/v1/activity-logs");
export const invalidateHolidays = (qc: QueryClient) => prefix(qc, "/api/v1/holidays", "/api/v1/activity-logs");
/** Aksi BPOM memengaruhi produk (pengajuan aktif), tugas tindak lanjut, dan deadline produksi pertama. */
export const invalidateBpom = (qc: QueryClient) =>
  prefix(qc, "/api/v1/bpom-notifications", "/api/v1/products", "/api/v1/tasks", "/api/v1/deadlines", "/api/v1/notifications", "/api/v1/activity-logs", "/api/v1/dashboard");
export const invalidateDeadlines = (qc: QueryClient) => prefix(qc, "/api/v1/deadlines", "/api/v1/notifications", "/api/v1/activity-logs", "/api/v1/dashboard");
/** Aksi PO memengaruhi daftar/detail PO, tugas, deadline, approval, dokumen terkait, dan dashboard. */
export const invalidatePo = (qc: QueryClient) =>
  prefix(qc, "/api/v1/purchase-orders", "/api/v1/approvals", "/api/v1/tasks", "/api/v1/deadlines", "/api/v1/notifications", "/api/v1/documents", "/api/v1/activity-logs", "/api/v1/dashboard");

/** Aksi keuangan memengaruhi permintaan, invoice, pembayaran, Deposit, dokumen bukti, dan notifikasi. */
export const invalidateFinance = (qc: QueryClient) =>
  prefix(qc, "/api/v1/invoice-requests", "/api/v1/invoices", "/api/v1/payments", "/api/v1/deposits", "/api/v1/reconciliations", "/api/v1/notifications", "/api/v1/documents", "/api/v1/activity-logs", "/api/v1/dashboard");

/** Kesiapan produksi memengaruhi catatan produksi, item PO, deadline 30 HK, dokumen bukti, dan riwayat. */
export const invalidateProduction = (qc: QueryClient) =>
  prefix(qc, "/api/v1/production-records", "/api/v1/production-batches", "/api/v1/qc-records", "/api/v1/retained-samples", "/api/v1/reconciliations", "/api/v1/purchase-orders", "/api/v1/deadlines", "/api/v1/notifications", "/api/v1/documents", "/api/v1/activity-logs", "/api/v1/dashboard");

/** Persediaan: stok, lot, transaksi, alokasi, BOM, PR, opname, dan item PO (material-check). */
export const invalidateInventory = (qc: QueryClient) =>
  prefix(qc, "/api/v1/raw-materials", "/api/v1/packaging-items", "/api/v1/suppliers", "/api/v1/inventory", "/api/v1/products", "/api/v1/purchase-requests", "/api/v1/stock-opnames", "/api/v1/purchase-order-items", "/api/v1/purchase-orders", "/api/v1/notifications", "/api/v1/approvals", "/api/v1/documents", "/api/v1/activity-logs", "/api/v1/dashboard");

/** Penyerahan memengaruhi item PO (qty diterima, status), Batch, deadline klaim DL-05, notifikasi, dokumen BA, dan dashboard. */
export const invalidateDelivery = (qc: QueryClient) =>
  prefix(qc, "/api/v1/deliveries", "/api/v1/purchase-orders", "/api/v1/production-records", "/api/v1/production-batches", "/api/v1/deadlines", "/api/v1/notifications", "/api/v1/documents", "/api/v1/activity-logs", "/api/v1/dashboard");

/** Komplain memengaruhi tiket, riwayat Batch, notifikasi, dokumen bukti, dan dashboard. */
export const invalidateComplaints = (qc: QueryClient) =>
  prefix(qc, "/api/v1/complaints", "/api/v1/production-batches", "/api/v1/deliveries", "/api/v1/notifications", "/api/v1/documents", "/api/v1/activity-logs", "/api/v1/dashboard");

/** Catatan komunikasi memengaruhi daftar catatan, tugas tindak lanjut, deadline SLA-11, notifikasi, dan riwayat. */
export const invalidateCommunications = (qc: QueryClient) =>
  prefix(qc, "/api/v1/communications", "/api/v1/tasks", "/api/v1/deadlines", "/api/v1/notifications", "/api/v1/documents", "/api/v1/activity-logs", "/api/v1/dashboard");

/** Surat hukum memengaruhi deadline (DL-06/08/10), perjanjian (tanggal pengakhiran), notifikasi, dokumen, persetujuan, dan dashboard. */
export const invalidateLegalNotices = (qc: QueryClient) =>
  prefix(qc, "/api/v1/legal-notices", "/api/v1/agreements", "/api/v1/deadlines", "/api/v1/notifications", "/api/v1/documents", "/api/v1/approvals", "/api/v1/activity-logs", "/api/v1/dashboard");
