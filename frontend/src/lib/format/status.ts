import type {
  AgreementDtoSignStatus,
  ClientDtoRelationshipStatus,
  ProductDtoSampleStatus,
  ProjectDtoIntakeStatus,
  ProjectDtoStatus,
  SampleIterationDtoResult,
  TaskDtoStatus,
  DocumentDetailDtoStatus,
  ApprovalRequestDetailDtoStatus,
  BpomDtoStatus,
  DeadlineDtoStatus,
  DepositDtoStatus,
  ReconciliationDtoStatus,
  ComplaintDtoStatus,
  LegalNoticeDtoStatus,
  LegalNoticeDtoNoticeType,
  ComplaintDtoType,
  DeliveryDtoMethod,
  DeliveryDtoStatus,
  ProductionRecordDtoStatus,
  ProductionBatchDtoStatus,
  QcRecordDtoStatus,
  ReconciliationDtoReconType,
  PoDetailDtoStatus,
  PoDetailDtoPoType,
  PoItemDtoStatus,
  PoStageDtoStatus,
  ApprovalRequestDetailDtoRecordsItemDecision,
  InvoiceRequestDtoStatus,
  InvoiceDtoStatus,
  InvoiceDtoInvoiceType,
  PaymentDtoStatus,
  InventoryLotDtoQualityStatus,
  PurchaseRequestDtoStatus,
  StockOpnameDtoStatus,
  MaterialCheckDtoStatus,
  StockAlertsDtoAlertsItemType,
  StockAlertsDtoAlertsItemSeverity,
  TransactionsListTxnType,
} from "@/lib/api/generated/model";

/** Warna konsisten di seluruh aplikasi (FE spec §12). Teks selalu tampil, warna bukan satu-satunya penanda. */
export type StatusTone = "neutral" | "progress" | "waiting" | "success" | "danger" | "stopped";
export interface StatusMeta {
  label: string;
  tone: StatusTone;
}

/**
 * Tipe `Record<EnumDariGenerate, …>`: status baru dari backend membuat typecheck gagal sampai labelnya ditambahkan.
 */
export const clientStatus: Record<ClientDtoRelationshipStatus, StatusMeta> = {
  lead: { label: "Lead", tone: "neutral" },
  aktif: { label: "Aktif", tone: "success" },
  nonaktif: { label: "Nonaktif", tone: "stopped" },
  diakhiri: { label: "Diakhiri", tone: "stopped" },
};

export const sampleStatus: Record<ProductDtoSampleStatus, StatusMeta> = {
  belum: { label: "Belum dimulai", tone: "neutral" },
  pengembangan: { label: "Dalam pengembangan", tone: "progress" },
  siap: { label: "Sampel siap", tone: "progress" },
  menunggu: { label: "Menunggu tanggapan klien", tone: "waiting" },
  revisi: { label: "Perlu revisi", tone: "waiting" },
  disetujui: { label: "Disetujui", tone: "success" },
  batal: { label: "Dibatalkan", tone: "stopped" },
};

export const sampleResult: Record<NonNullable<SampleIterationDtoResult>, StatusMeta> = {
  menunggu: { label: "Menunggu", tone: "waiting" },
  revisi: { label: "Revisi", tone: "waiting" },
  disetujui: { label: "Disetujui", tone: "success" },
  ditolak: { label: "Ditolak", tone: "danger" },
};

export const intakeStatus: Record<ProjectDtoIntakeStatus, StatusMeta> = {
  lead_baru: { label: "Lead baru", tone: "neutral" },
  pemeriksaan: { label: "Dalam pemeriksaan", tone: "progress" },
  menunggu_dok: { label: "Menunggu dokumen klien", tone: "waiting" },
  siap: { label: "Siap dilanjutkan", tone: "success" },
  tidak_lanjut: { label: "Tidak dilanjutkan", tone: "stopped" },
};

export const projectStatus: Record<ProjectDtoStatus, StatusMeta> = {
  aktif: { label: "Aktif", tone: "progress" },
  produksi: { label: "Dalam produksi", tone: "progress" },
  menunggu_selesai: { label: "Menunggu selesai", tone: "waiting" },
  selesai: { label: "Selesai", tone: "success" },
  monitoring: { label: "Monitoring", tone: "progress" },
  khusus: { label: "Kasus khusus", tone: "danger" },
  diakhiri: { label: "Diakhiri", tone: "stopped" },
};

export const taskStatus: Record<TaskDtoStatus, StatusMeta> = {
  belum: { label: "Belum dimulai", tone: "neutral" },
  proses: { label: "Dalam proses", tone: "progress" },
  menunggu_klien: { label: "Menunggu klien", tone: "waiting" },
  menunggu_internal: { label: "Menunggu internal", tone: "waiting" },
  revisi: { label: "Revisi", tone: "waiting" },
  selesai: { label: "Selesai", tone: "success" },
  batal: { label: "Dibatalkan", tone: "stopped" },
};

export const agreementStatus: Record<AgreementDtoSignStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  review: { label: "Dalam review", tone: "progress" },
  menunggu_ttd: { label: "Menunggu TTD", tone: "waiting" },
  ditandatangani: { label: "Ditandatangani", tone: "success" },
};

export const documentStatus: Record<DocumentDetailDtoStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  aktif: { label: "Aktif", tone: "success" },
  diganti: { label: "Diganti versi baru", tone: "stopped" },
  kedaluwarsa: { label: "Kedaluwarsa", tone: "danger" },
};

export const entityTypeLabel: Record<string, string> = {
  badan_usaha: "Badan usaha",
  perorangan: "Perorangan",
};

/** Nama aksi transisi untuk tombol (kode aksi dari backend → teks Indonesia). Aksi tak dikenal ditampilkan apa adanya. */
export const actionLabel: Record<string, string> = {
  hold: "Tahan Deposit",
  legal_check: "Pemeriksaan Legal selesai",
  reject_check: "Pemeriksaan tidak lolos",
  decide_forfeit: "Putuskan: hak perusahaan",
  decide_other: "Putuskan: penyelesaian lain",
  decide_refund: "Putuskan: dikembalikan",
  reject_decision: "Keputusan ditolak",
  approve_refund: "Pengembalian disetujui",
  reject_refund: "Pengembalian ditolak",
  refund: "Ditandai dikembalikan",
  activate: "Aktifkan",
  deactivate: "Nonaktifkan",
  terminate: "Akhiri hubungan",
  drop: "Batalkan lead",
  start_development: "Mulai pengembangan",
  mark_ready: "Tandai siap",
  send_to_client: "Kirim ke klien",
  request_revision: "Minta revisi",
  restart_development: "Kembali ke pengembangan",
  approve: "Setujui",
  cancel: "Batalkan",
  start_review: "Mulai pemeriksaan",
  request_documents: "Minta dokumen klien",
  documents_received: "Dokumen diterima",
  reject: "Tidak dilanjutkan",
  start: "Mulai",
  wait_client: "Menunggu klien",
  wait_internal: "Menunggu internal",
  resume: "Lanjutkan",
  complete: "Selesaikan",
  submit_review: "Ajukan review",
  mark_signed: "Tandai ditandatangani",
  reopen: "Buka kembali",
  verify_legal: "Verifikasi Legal",
  verify_ops: "Verifikasi Ops",
  verify_ok: "Kirim ke approval",
  client_signed: "Klien sudah TTD, aktifkan",
  request_cancel: "Ajukan pembatalan",
  director_decided: "Putuskan pembatalan",
  submit: "Ajukan",
  issue: "Terbitkan",
  resubmit: "Ajukan ulang",
  mark_special: "Penanganan khusus",
};
export const labelAction = (a: string) => actionLabel[a] ?? a.replace(/_/g, " ");

export const approvalStatus: Record<ApprovalRequestDetailDtoStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  diajukan: { label: "Diajukan", tone: "progress" },
  menunggu_periksa: { label: "Menunggu pemeriksaan", tone: "waiting" },
  menunggu_setuju: { label: "Menunggu persetujuan", tone: "waiting" },
  disetujui: { label: "Disetujui", tone: "success" },
  ditolak: { label: "Ditolak", tone: "danger" },
  revisi: { label: "Perlu revisi", tone: "waiting" },
  batal: { label: "Dibatalkan", tone: "stopped" },
};

export const approvalDecision: Record<ApprovalRequestDetailDtoRecordsItemDecision, string> = {
  periksa_ok: "Diperiksa",
  setuju: "Disetujui",
  tolak: "Ditolak",
  revisi: "Diminta revisi",
};

export const bpomStatus: Record<BpomDtoStatus, StatusMeta> = {
  persiapan: { label: "Persiapan dokumen", tone: "neutral" },
  siap: { label: "Siap diajukan", tone: "progress" },
  diajukan: { label: "Dalam pengajuan", tone: "progress" },
  perbaikan: { label: "Perlu perbaikan", tone: "waiting" },
  menunggu_dok: { label: "Menunggu dokumen tambahan", tone: "waiting" },
  terbit: { label: "Diterbitkan", tone: "success" },
  tidak_lanjut: { label: "Tidak dilanjutkan", tone: "stopped" },
  khusus: { label: "Penanganan khusus", tone: "waiting" },
};

export const deadlineStatus: Record<DeadlineDtoStatus, StatusMeta> = {
  berjalan: { label: "Berjalan", tone: "progress" },
  terpenuhi: { label: "Terpenuhi", tone: "success" },
  terlewat: { label: "Terlewat", tone: "danger" },
  dibatalkan: { label: "Dibatalkan", tone: "stopped" },
};

export const poStatus: Record<PoDetailDtoStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  verifikasi: { label: "Verifikasi Legal & Ops", tone: "progress" },
  menunggu_approval: { label: "Menunggu approval Direktur", tone: "waiting" },
  menunggu_ttd_klien: { label: "Menunggu TTD klien", tone: "waiting" },
  aktif: { label: "Aktif", tone: "success" },
  dalam_pembatalan: { label: "Dalam pembatalan", tone: "danger" },
  selesai: { label: "Selesai", tone: "success" },
  batal: { label: "Batal", tone: "stopped" },
};

export const poType: Record<PoDetailDtoPoType, string> = {
  sekaligus: "Produksi Sekaligus",
  induk: "PO Induk",
  parsial: "Produksi Parsial",
  bpom: "PO BPOM",
  desain: "PO Desain",
  tambahan: "PO Tambahan",
};

export const poItemStatus: Record<PoItemDtoStatus, StatusMeta> = {
  menunggu: { label: "Menunggu", tone: "neutral" },
  siap: { label: "Siap produksi", tone: "progress" },
  produksi: { label: "Produksi", tone: "progress" },
  qc: { label: "QC", tone: "progress" },
  siap_serah: { label: "Siap diserahkan", tone: "waiting" },
  diserahkan: { label: "Diserahkan", tone: "success" },
};

export const poStageStatus: Record<PoStageDtoStatus, StatusMeta> = {
  rencana: { label: "Rencana", tone: "neutral" },
  po_dibuat: { label: "PO Parsial dibuat", tone: "progress" },
  selesai: { label: "Selesai", tone: "success" },
  dibekukan: { label: "Dibekukan", tone: "danger" },
  batal: { label: "Batal", tone: "stopped" },
};

export const invoiceRequestStatus: Record<InvoiceRequestDtoStatus, StatusMeta> = {
  diajukan: { label: "Menunggu Finance", tone: "waiting" },
  diperiksa: { label: "Sedang diperiksa", tone: "progress" },
  dikembalikan: { label: "Dikembalikan ke CS", tone: "danger" },
  diterbitkan: { label: "Invoice terbit", tone: "success" },
};

export const invoiceStatus: Record<InvoiceDtoStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  terbit: { label: "Terbit", tone: "progress" },
  menunggu: { label: "Menunggu pembayaran", tone: "waiting" },
  sebagian: { label: "Dibayar sebagian", tone: "progress" },
  lunas: { label: "Lunas", tone: "success" },
  /** Nilai ada di CHECK database tetapi tidak disimpan: keterlambatan dihitung sistem (`isOverdue`). */
  terlambat: { label: "Terlambat", tone: "danger" },
  batal: { label: "Dibatalkan", tone: "stopped" },
};

export const paymentStatus: Record<PaymentDtoStatus, StatusMeta> = {
  menunggu_verifikasi: { label: "Menunggu verifikasi", tone: "waiting" },
  terverifikasi: { label: "Terverifikasi", tone: "success" },
  ditolak: { label: "Ditolak", tone: "danger" },
};

export const invoiceType: Record<InvoiceDtoInvoiceType, string> = {
  deposit: "Deposit",
  uang_muka: "Uang muka",
  pelunasan: "Pelunasan",
  bpom: "Pengurusan BPOM",
  stabilitas: "Uji stabilitas",
  desain: "Desain kemasan",
  kirim: "Biaya pengiriman",
  reimburse: "Penggantian biaya",
};

/** Teks tombol aksi pada layar keuangan (menimpa label umum). */
export const financeActionLabel: Record<string, string> = {
  start_review: "Mulai periksa",
  return: "Kembalikan ke CS",
  resubmit: "Ajukan ulang",
  send: "Tandai terkirim ke klien",
  cancel: "Batalkan invoice",
  verify: "Verifikasi",
  reject: "Tolak",
};

export const depositStatus: Record<DepositDtoStatus, StatusMeta> = {
  ditagih: { label: "Ditagih", tone: "waiting" },
  diterima: { label: "Diterima", tone: "progress" },
  ditahan: { label: "Ditahan", tone: "progress" },
  dalam_pemeriksaan: { label: "Dalam pemeriksaan", tone: "waiting" },
  siap_kembali: { label: "Siap dikembalikan", tone: "waiting" },
  dikembalikan: { label: "Dikembalikan", tone: "success" },
  hak_perusahaan: { label: "Hak perusahaan", tone: "stopped" },
  penyelesaian_lain: { label: "Penyelesaian lain", tone: "neutral" },
};

export const depositActionLabel: Record<string, string> = {
  hold: "Tahan Deposit",
  mark_ready: "Tandai siap dikembalikan",
  start_review: "Mulai pemeriksaan (PO batal)",
  legal_check: "Pemeriksaan Legal selesai",
  reject_check: "Kembalikan: pemeriksaan tidak lolos",
  decide_forfeit: "Putuskan: hak perusahaan",
  decide_other: "Putuskan: penyelesaian lain",
  decide_refund: "Putuskan: dikembalikan",
  reject_decision: "Tolak, kembali ditahan",
  approve_refund: "Setujui pengembalian",
  reject_refund: "Tolak pengembalian",
  refund: "Tandai sudah dikembalikan",
};

export const reconciliationStatus: Record<ReconciliationDtoStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  menunggu_approval: { label: "Menunggu approval", tone: "waiting" },
  disetujui: { label: "Disetujui", tone: "progress" },
  selesai: { label: "Selesai", tone: "success" },
};

export const reconciliationType: Record<ReconciliationDtoReconType, string> = {
  kurang: "Kekurangan produksi",
  lebih: "Kelebihan produksi",
  biaya_tambahan: "Biaya tambahan",
  refund: "Refund",
  rebate: "Rebate",
  deposit: "Penyelesaian Deposit",
};

export const reconciliationActionLabel: Record<string, string> = {
  submit: "Ajukan ke Direktur",
  approve: "Setujui",
  reject: "Tolak, kembali ke draft",
  settle: "Tandai selesai",
};

export const productionStatus: Record<ProductionRecordDtoStatus, StatusMeta> = {
  menunggu: { label: "Menunggu kesiapan", tone: "waiting" },
  siap: { label: "Siap produksi", tone: "success" },
  produksi: { label: "Dalam produksi", tone: "progress" },
  tertunda: { label: "Tertunda", tone: "danger" },
  selesai: { label: "Selesai produksi", tone: "success" },
  menunggu_qc: { label: "Menunggu QC", tone: "waiting" },
  lulus: { label: "Lulus QC", tone: "success" },
  gagal: { label: "Tidak lulus QC", tone: "danger" },
};

export const productionActionLabel: Record<string, string> = {
  mark_ready: "Tandai Siap Produksi",
  revert: "Kembalikan ke menunggu kesiapan",
  finish_production: "Nyatakan produksi selesai",
};

export const batchStatus: Record<ProductionBatchDtoStatus, StatusMeta> = {
  menunggu: { label: "Belum dimulai", tone: "waiting" },
  produksi: { label: "Dalam produksi", tone: "progress" },
  tertunda: { label: "Tertunda", tone: "danger" },
  selesai: { label: "Selesai produksi", tone: "success" },
  menunggu_qc: { label: "Menunggu QC", tone: "waiting" },
  lulus: { label: "Lulus QC", tone: "success" },
  gagal: { label: "Tidak lulus QC", tone: "danger" },
};

export const batchActionLabel: Record<string, string> = {
  start: "Mulai produksi",
  delay: "Tandai tertunda",
  resume: "Lanjutkan produksi",
  finish: "Selesai diproduksi",
  submit_qc: "Ajukan ke QC",
};

export const qcStatus: Record<QcRecordDtoStatus, StatusMeta> = {
  menunggu: { label: "Menunggu pemeriksaan", tone: "waiting" },
  pemeriksaan: { label: "Dalam pemeriksaan", tone: "progress" },
  lulus: { label: "Lulus", tone: "success" },
  tidak_lulus: { label: "Tidak lulus", tone: "danger" },
  ulang: { label: "Diperiksa ulang", tone: "neutral" },
};

export const qcActionLabel: Record<string, string> = {
  start: "Mulai pemeriksaan",
  pass: "Nyatakan lulus",
  fail: "Nyatakan tidak lulus",
  recheck: "Periksa ulang",
};

// ---- Persediaan (F4-c) ----
export const lotQuality: Record<InventoryLotDtoQualityStatus, StatusMeta> = {
  karantina: { label: "Karantina", tone: "waiting" },
  lulus: { label: "Lulus mutu", tone: "success" },
  ditolak: { label: "Ditolak", tone: "danger" },
  kedaluwarsa: { label: "Kedaluwarsa", tone: "stopped" },
};
export const lotActionLabel: Record<string, string> = {
  release: "Luluskan mutu",
  reject: "Tolak lot",
  mark_expired: "Tandai kedaluwarsa",
};

export const purchaseRequestStatus: Record<PurchaseRequestDtoStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  diajukan: { label: "Menunggu persetujuan", tone: "waiting" },
  disetujui: { label: "Disetujui", tone: "progress" },
  dipesan: { label: "Dipesan ke pemasok", tone: "progress" },
  diterima: { label: "Diterima", tone: "success" },
  batal: { label: "Dibatalkan", tone: "stopped" },
};
export const purchaseRequestActionLabel: Record<string, string> = {
  submit: "Ajukan", approve: "Setujui", reject: "Tolak", order: "Tandai dipesan", receive: "Tandai diterima", cancel: "Batalkan",
};

export const opnameStatus: Record<StockOpnameDtoStatus, StatusMeta> = {
  draft: { label: "Draft (sedang dihitung)", tone: "neutral" },
  dihitung: { label: "Menunggu persetujuan", tone: "waiting" },
  disetujui: { label: "Disetujui", tone: "success" },
};
export const opnameActionLabel: Record<string, string> = {
  complete_count: "Ajukan hasil hitung", approve: "Setujui penyesuaian", reject: "Kembalikan ke draft",
};

export const materialStatus: Record<(typeof MaterialCheckDtoStatus)[keyof typeof MaterialCheckDtoStatus], StatusMeta> = {
  siap_digunakan: { label: "Siap digunakan", tone: "success" },
  tersedia: { label: "Tersedia", tone: "success" },
  menunggu_penerimaan: { label: "Menunggu penerimaan", tone: "progress" },
  tidak_cukup: { label: "Tidak cukup", tone: "waiting" },
  perlu_pembelian: { label: "Perlu pembelian", tone: "danger" },
  bom_belum_ada: { label: "BOM belum ada", tone: "neutral" },
};

export const alertType: Record<StockAlertsDtoAlertsItemType, string> = {
  below_min: "Di bawah minimum",
  insufficient_for_plan: "Tidak cukup untuk rencana",
  expiring_soon: "Mendekati kedaluwarsa",
  expired_with_stock: "Kedaluwarsa masih bersaldo",
  unused_special_packaging: "Kemasan khusus belum terpakai",
};
export const alertSeverity: Record<StockAlertsDtoAlertsItemSeverity, StatusMeta> = {
  peringatan: { label: "Peringatan", tone: "waiting" },
  kritis: { label: "Kritis", tone: "danger" },
};

export const txnTypeLabel: Record<TransactionsListTxnType, string> = {
  masuk: "Masuk", keluar: "Keluar", pakai: "Pakai produksi", retur: "Retur ke stok", penyesuaian: "Penyesuaian",
  rusak: "Rusak", kedaluwarsa: "Dibuang kedaluwarsa", pindah: "Pindah lokasi", opname: "Stock opname",
};

export const deliveryStatus: Record<DeliveryDtoStatus, StatusMeta> = {
  disiapkan: { label: "Disiapkan", tone: "waiting" },
  dikirim: { label: "Dikirim", tone: "progress" },
  diterima: { label: "Diterima klien", tone: "success" },
};

export const deliveryMethod: Record<DeliveryDtoMethod, string> = {
  diambil_klien: "Diambil klien",
  dikirim: "Dikirim perusahaan",
};

export const deliveryActionLabel: Record<string, string> = {
  ship: "Tandai dikirim",
  receive: "Tandai diterima klien",
};

export const complaintStatus: Record<ComplaintDtoStatus, StatusMeta> = {
  baru: { label: "Baru", tone: "waiting" },
  investigasi: { label: "Investigasi", tone: "progress" },
  menunggu_klien: { label: "Menunggu klien", tone: "waiting" },
  selesai: { label: "Selesai", tone: "success" },
  ditolak: { label: "Ditolak", tone: "stopped" },
};

export const complaintType: Record<ComplaintDtoType, string> = {
  kurang_qty: "Kekurangan qty",
  kemasan_rusak: "Kemasan rusak",
  cacat_terlihat: "Cacat terlihat",
  cacat_tersembunyi: "Cacat tersembunyi",
  lainnya: "Lainnya",
};

export const complaintActionLabel: Record<string, string> = {
  start: "Mulai investigasi",
  ask_client: "Tunggu tanggapan klien",
  client_replied: "Klien sudah menanggapi",
  resolve: "Tandai selesai",
  reject: "Tolak komplain",
};

export const legalNoticeStatus: Record<LegalNoticeDtoStatus, StatusMeta> = {
  draft: { label: "Draft", tone: "neutral" },
  menunggu_approval: { label: "Menunggu Direktur", tone: "waiting" },
  disetujui: { label: "Disetujui, belum dikirim", tone: "waiting" },
  berjalan: { label: "Berjalan", tone: "progress" },
  inventarisasi: { label: "Inventarisasi", tone: "progress" },
  selesai: { label: "Selesai", tone: "success" },
  batal: { label: "Batal", tone: "stopped" },
};

export const legalNoticeType: Record<LegalNoticeDtoNoticeType, string> = {
  teguran: "Teguran",
  force_majeure: "Force Majeure",
  pengakhiran: "Pengakhiran kerja sama",
};

export const legalNoticeActionLabel: Record<string, string> = {
  submit: "Ajukan ke Direktur",
  approve: "Setujui surat",
  reject: "Kembalikan",
  record: "Catat tanggal kirim/terima",
  record_inventory: "Catat inventarisasi",
  complete: "Tandai selesai",
  cancel: "Batalkan",
};

export const communicationChannel: Record<string, string> = {
  telepon: "Telepon",
  tatap_muka: "Tatap muka",
  whatsapp: "WhatsApp",
  email: "Email",
  manual: "Lainnya",
};
export const communicationDirection: Record<string, string> = { masuk: "Dari klien", keluar: "Ke klien" };
export const communicationTopic: Record<string, string> = { umum: "Umum", legal: "Hukum", operasional: "Operasional", keuangan: "Keuangan" };
