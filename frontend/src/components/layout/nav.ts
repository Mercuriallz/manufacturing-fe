import { LayoutDashboard, Building2, CheckSquare, FileText, FolderKanban, Handshake, Package, Users, CalendarDays, ClipboardCheck, ShieldCheck, Hourglass, ShoppingCart, BarChart3, SlidersHorizontal, ListChecks, Receipt, FileSpreadsheet, Banknote, Landmark, Scale, Factory, Boxes, ShoppingBasket, ClipboardList, Truck, MessageSquareWarning, Gavel, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Menu tampil bila ability membolehkan `read` pada subject ini (kenyamanan UI; backend tetap memeriksa). */
  subject: string;
  /**
   * `manage`: menu hanya untuk yang boleh mengubah TANPA batasan scope (mis. kalender libur hanya Direktur).
   * Aturan bersyarat (scope `assigned`) tidak dihitung, karena lolos `can()` tingkat modul tetapi ditolak backend.
   */
  gate?: "read" | "manage";
  /**
   * Menu data induk: hanya tampil bila peran punya aksi selain melihat (buat, ubah, verifikasi, setujui, usulkan, delegasi).
   * Peran yang hanya boleh membaca tidak melihat menunya. Direktur dikecualikan karena perannya mengawasi.
   */
  needsAction?: boolean;
  /** Disembunyikan untuk peran ini walau ability membolehkan (kenyamanan menu: CS hanya `view:own` sehingga daftarnya selalu kosong). */
  hideForRoles?: string[];
  /** Tampil juga untuk peran ini walau gate gagal (dashboard per peran, BRD §26–28). */
  roles?: string[];
}
export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    label: "Utama",
    items: [
      // Ringkasan seluruh perusahaan: hanya untuk yang boleh mengubah Dashboard tanpa batasan scope (Direktur).
      { label: "Dashboard", href: "/", icon: LayoutDashboard, subject: "Dashboard", gate: "manage", roles: ["CS", "LEGAL", "OPS"] },
      { label: "Persetujuan", href: "/persetujuan", icon: ClipboardCheck, subject: "ApprovalRequest" },
      { label: "Tugas Saya", href: "/tugas", icon: CheckSquare, subject: "Task" },
      { label: "Deadline", href: "/deadline", icon: Hourglass, subject: "Deadline" },
    ],
  },
  {
    label: "Komersial",
    items: [
      { label: "Klien", href: "/klien", icon: Building2, subject: "Client", needsAction: true },
      { label: "Produk", href: "/produk", icon: Package, subject: "Product", needsAction: true },
      { label: "Proyek", href: "/proyek", icon: FolderKanban, subject: "Project", needsAction: true },
      { label: "Notifikasi BPOM", href: "/bpom", icon: ShieldCheck, subject: "BpomNotification", needsAction: true },
      { label: "Purchase Order", href: "/po", icon: ShoppingCart, subject: "PurchaseOrder", needsAction: true },
      { label: "Komplain", href: "/komplain", icon: MessageSquareWarning, subject: "Complaint", hideForRoles: ["PIC_TEKNIS"] },
      { label: "Surat Hukum", href: "/hukum", icon: Gavel, subject: "LegalNotice" },
    ],
  },
  {
    label: "Operasional",
    items: [
      { label: "Kesiapan Produksi", href: "/produksi", icon: Factory, subject: "ProductionRecord" },
      { label: "Penyerahan", href: "/penyerahan", icon: Truck, subject: "Delivery" },
      { label: "Persediaan", href: "/persediaan", icon: Boxes, subject: "InventoryBatch" },
      { label: "Purchase Request", href: "/persediaan/purchase-request", icon: ShoppingBasket, subject: "PurchaseRequest" },
      { label: "Stock Opname", href: "/persediaan/opname", icon: ClipboardList, subject: "StockOpname" },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { label: "Permintaan Invoice", href: "/keuangan/permintaan", icon: Receipt, subject: "InvoiceRequest", needsAction: true },
      { label: "Invoice", href: "/keuangan/invoice", icon: FileSpreadsheet, subject: "Invoice", needsAction: true, hideForRoles: ["CS"] },
      { label: "Pembayaran", href: "/keuangan/pembayaran", icon: Banknote, subject: "Payment", needsAction: true, hideForRoles: ["CS"] },
      { label: "Deposit", href: "/keuangan/deposit", icon: Landmark, subject: "Deposit", needsAction: true },
      { label: "Rekonsiliasi", href: "/keuangan/rekonsiliasi", icon: Scale, subject: "Reconciliation", needsAction: true },
    ],
  },
  { label: "Legal", items: [{ label: "Perjanjian", href: "/perjanjian", icon: Handshake, subject: "Agreement", needsAction: true }] },
  {
    label: "Lainnya",
    items: [
      { label: "Laporan", href: "/laporan", icon: BarChart3, subject: "Report" },
      { label: "Dokumen", href: "/dokumen", icon: FileText, subject: "Document" },
      { label: "Pengguna", href: "/pengaturan/pengguna", icon: Users, subject: "User" },
      { label: "Aturan Deadline", href: "/pengaturan/aturan-deadline", icon: SlidersHorizontal, subject: "DeadlineRule", gate: "manage" },
      { label: "Matriks Approval", href: "/pengaturan/matriks-approval", icon: ListChecks, subject: "ApprovalWorkflow", gate: "manage", roles: ["DIR"] },
      { label: "Hari Libur", href: "/pengaturan/hari-libur", icon: CalendarDays, subject: "Holiday", gate: "manage" },
    ],
  },
];
