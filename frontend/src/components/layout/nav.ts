import { LayoutDashboard, Building2, CheckSquare, FileText, FolderKanban, Handshake, Package, Users, CalendarDays, ClipboardCheck, ShieldCheck, Hourglass, ShoppingCart, BarChart3, SlidersHorizontal, ListChecks, Receipt, FileSpreadsheet, Banknote, Landmark, Scale, Factory, Boxes, ShoppingBasket, ClipboardList, Truck, MessageSquareWarning, MessagesSquare, Gavel, KeyRound, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Modul RBAC menu: item tampil hanya bila modul ini ada di `menuModules` peran (diatur di Hak Akses Modul). */
  module: string;
  /** Selain menu, ability harus membolehkan `read` pada subject ini (menu tanpa akses data tidak ada gunanya). */
  subject: string;
  /**
   * `manage`: menu hanya untuk yang boleh mengubah TANPA batasan scope (mis. kalender libur hanya Direktur).
   * Aturan bersyarat (scope `assigned`) tidak dihitung, karena lolos `can()` tingkat modul tetapi ditolak backend.
   */
  gate?: "read" | "manage";
  /** Disembunyikan untuk peran ini walau ability membolehkan (kenyamanan menu: CS hanya `view:own` sehingga daftarnya selalu kosong). */
  hideForRoles?: string[];
  /** Hanya untuk peran ini (konfigurasi milik Direktur yang aksesnya bukan "update" biasa). */
  onlyRoles?: string[];
}
export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    label: "Utama",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard, module: "dashboard", subject: "Dashboard" },
      { label: "Persetujuan", href: "/persetujuan", icon: ClipboardCheck, module: "approvals", subject: "ApprovalRequest" },
      { label: "Tugas Saya", href: "/tugas", icon: CheckSquare, module: "tasks_deadlines", subject: "Task" },
      { label: "Deadline", href: "/deadline", icon: Hourglass, module: "tasks_deadlines", subject: "Deadline" },
    ],
  },
  {
    label: "Komersial",
    items: [
      { label: "Klien", href: "/klien", icon: Building2, module: "clients", subject: "Client" },
      { label: "Produk", href: "/produk", icon: Package, module: "products", subject: "Product" },
      { label: "Proyek", href: "/proyek", icon: FolderKanban, module: "projects_agreements", subject: "Project" },
      { label: "Notifikasi BPOM", href: "/bpom", icon: ShieldCheck, module: "bpom", subject: "BpomNotification" },
      { label: "Purchase Order", href: "/po", icon: ShoppingCart, module: "purchase_orders", subject: "PurchaseOrder" },
      { label: "Komunikasi", href: "/komunikasi", icon: MessagesSquare, module: "communications", subject: "CommunicationLog" },
      { label: "Komplain", href: "/komplain", icon: MessageSquareWarning, module: "complaints", subject: "Complaint" },
      { label: "Surat Hukum", href: "/hukum", icon: Gavel, module: "termination_letters", subject: "LegalNotice" },
    ],
  },
  {
    label: "Operasional",
    items: [
      { label: "Kesiapan Produksi", href: "/produksi", icon: Factory, module: "production", subject: "ProductionRecord" },
      { label: "Penyerahan", href: "/penyerahan", icon: Truck, module: "delivery", subject: "Delivery" },
      { label: "Persediaan", href: "/persediaan", icon: Boxes, module: "inventory", subject: "InventoryBatch" },
      { label: "Purchase Request", href: "/persediaan/purchase-request", icon: ShoppingBasket, module: "inventory", subject: "PurchaseRequest" },
      { label: "Stock Opname", href: "/persediaan/opname", icon: ClipboardList, module: "inventory", subject: "StockOpname" },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { label: "Permintaan Invoice", href: "/keuangan/permintaan", icon: Receipt, module: "invoices_payments", subject: "InvoiceRequest" },
      { label: "Invoice", href: "/keuangan/invoice", icon: FileSpreadsheet, module: "invoices_payments", subject: "Invoice", hideForRoles: ["CS"] },
      { label: "Pembayaran", href: "/keuangan/pembayaran", icon: Banknote, module: "invoices_payments", subject: "Payment", hideForRoles: ["CS"] },
      { label: "Deposit", href: "/keuangan/deposit", icon: Landmark, module: "deposits_reconciliation", subject: "Deposit" },
      { label: "Rekonsiliasi", href: "/keuangan/rekonsiliasi", icon: Scale, module: "deposits_reconciliation", subject: "Reconciliation" },
    ],
  },
  { label: "Legal", items: [{ label: "Perjanjian", href: "/perjanjian", icon: Handshake, module: "projects_agreements", subject: "Agreement" }] },
  {
    label: "Lainnya",
    items: [
      { label: "Laporan", href: "/laporan", icon: BarChart3, module: "reports", subject: "Report" },
      { label: "Dokumen", href: "/dokumen", icon: FileText, module: "documents", subject: "Document" },
      { label: "Pengguna", href: "/pengaturan/pengguna", icon: Users, module: "users_config", subject: "User" },
      { label: "Hak Akses Modul", href: "/pengaturan/hak-akses", icon: KeyRound, module: "users_config", subject: "RolePermission", gate: "manage" },
      { label: "Aturan Deadline", href: "/pengaturan/aturan-deadline", icon: SlidersHorizontal, module: "users_config", subject: "DeadlineRule", gate: "manage" },
      { label: "Matriks Approval", href: "/pengaturan/matriks-approval", icon: ListChecks, module: "users_config", subject: "ApprovalWorkflow", onlyRoles: ["DIR"] },
      { label: "Hari Libur", href: "/pengaturan/hari-libur", icon: CalendarDays, module: "users_config", subject: "Holiday", gate: "manage" },
    ],
  },
];
