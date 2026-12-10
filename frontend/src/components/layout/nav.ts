import { Building2, CheckSquare, FileText, FolderKanban, Handshake, Package, Users, CalendarDays, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Menu tampil bila ability membolehkan `read` pada subject ini (kenyamanan UI; backend tetap memeriksa). */
  subject: string;
}
export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  { label: "Utama", items: [{ label: "Tugas Saya", href: "/tugas", icon: CheckSquare, subject: "Task" }] },
  {
    label: "Komersial",
    items: [
      { label: "Klien", href: "/klien", icon: Building2, subject: "Client" },
      { label: "Produk", href: "/produk", icon: Package, subject: "Product" },
      { label: "Proyek", href: "/proyek", icon: FolderKanban, subject: "Project" },
    ],
  },
  { label: "Legal", items: [{ label: "Perjanjian", href: "/perjanjian", icon: Handshake, subject: "Agreement" }] },
  {
    label: "Lainnya",
    items: [
      { label: "Dokumen", href: "/dokumen", icon: FileText, subject: "Document" },
      { label: "Pengguna", href: "/pengaturan/pengguna", icon: Users, subject: "Role" },
      { label: "Hari Libur", href: "/pengaturan/hari-libur", icon: CalendarDays, subject: "Holiday" },
    ],
  },
];
