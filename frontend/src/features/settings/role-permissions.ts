/**
 * Logika murni layar Hak Akses Modul: mengubah baris `role_permissions` (module, action, scope) menjadi status per modul
 * yang mudah diedit (tingkat akses + cakupan + hak khusus) dan sebaliknya. Backend tetap menjadi penentu: ia memeriksa
 * hak pengubah, mengunci Direktur agar tidak kehilangan akses konfigurasi, dan mencabut sesi peran yang diubah.
 */
export type Action = "view" | "manage" | "verify" | "approve" | "submit" | "delegate" | "menu";
export type Scope = "all" | "own" | "assigned";
export type Level = "none" | "view" | "manage";
export interface Perm { module: string; action: Action; scope: Scope }

export const FLAGS = ["verify", "approve", "submit", "delegate"] as const;
export type Flag = (typeof FLAGS)[number];
export const FLAG_LABEL: Record<Flag, string> = { verify: "Verifikasi", approve: "Setujui", submit: "Usulkan", delegate: "Delegasi" };

/** `menu`: modul tampil di sidebar peran ini (RBAC menu), terpisah dari izin data (peran boleh membaca modul tanpa menunya muncul). */
export interface ModuleState { level: Level; scope: Scope; flags: Record<Flag, boolean>; menu: boolean }

/** Nama modul dalam bahasa pengguna + keterangan singkat. Urutan = urutan tampil. */
export const MODULES: { key: string; label: string; hint: string }[] = [
  { key: "dashboard", label: "Dashboard", hint: "Ringkasan per peran" },
  { key: "clients", label: "Klien", hint: "Data klien dan kontak" },
  { key: "products", label: "Produk", hint: "Produk, sampel, kemasan, BOM" },
  { key: "projects_agreements", label: "Proyek & Perjanjian", hint: "Proyek, perjanjian, klausul, addendum" },
  { key: "bpom", label: "Notifikasi BPOM", hint: "Pengajuan dan penerbitan notifikasi" },
  { key: "purchase_orders", label: "Purchase Order", hint: "PO, item, tahap produksi" },
  { key: "approvals", label: "Persetujuan", hint: "Permintaan dan alur approval" },
  { key: "production", label: "Produksi", hint: "Kesiapan produksi dan Batch" },
  { key: "qc", label: "QC", hint: "Pemeriksaan mutu, retained sample" },
  { key: "inventory", label: "Persediaan", hint: "Bahan, lot, stok, Purchase Request, opname" },
  { key: "delivery", label: "Penyerahan", hint: "Penyerahan dan BA Serah Terima" },
  { key: "invoices_payments", label: "Invoice & Pembayaran", hint: "Permintaan invoice, invoice, pembayaran" },
  { key: "deposits_reconciliation", label: "Deposit & Rekonsiliasi", hint: "Deposit, rekonsiliasi, transaksi keuangan" },
  { key: "documents", label: "Dokumen", hint: "Document Center dan tanda tangan" },
  { key: "tasks_deadlines", label: "Tugas & Deadline", hint: "Tugas, PIC, deadline" },
  { key: "communications", label: "Komunikasi", hint: "Catatan komunikasi klien" },
  { key: "complaints", label: "Komplain", hint: "Tiket keluhan klien" },
  { key: "termination_letters", label: "Surat Hukum", hint: "Teguran, Force Majeure, pengakhiran" },
  { key: "reports", label: "Laporan", hint: "Laporan dan ekspor" },
  { key: "activity_logs", label: "Riwayat Aktivitas", hint: "Log audit" },
  { key: "users_config", label: "Pengguna & Konfigurasi", hint: "Pengguna, peran, SLA, libur, template" },
];

export const LEVEL_LABEL: Record<Level, string> = { none: "Tanpa akses", view: "Lihat", manage: "Kelola" };
export const SCOPE_LABEL: Record<Scope, string> = { all: "Semua data", assigned: "Hanya yang ditugaskan", own: "Hanya buatan sendiri" };

const emptyFlags = (): Record<Flag, boolean> => ({ verify: false, approve: false, submit: false, delegate: false });

export function parseModule(perms: Perm[], module: string): ModuleState {
  const rows = perms.filter((p) => p.module === module);
  const base = rows.find((p) => p.action === "manage") ?? rows.find((p) => p.action === "view");
  const flags = emptyFlags();
  for (const r of rows) if ((FLAGS as readonly string[]).includes(r.action)) flags[r.action as Flag] = true;
  // hanya hak khusus tanpa baris lihat/kelola: tingkat "tanpa akses", cakupan dari hak khusus pertama
  const scope = base?.scope ?? rows[0]?.scope ?? "all";
  return { level: base ? (base.action as Level) : "none", scope, flags, menu: rows.some((r) => r.action === "menu") };
}

export function parseAll(perms: Perm[]): Record<string, ModuleState> {
  return Object.fromEntries(MODULES.map((m) => [m.key, parseModule(perms, m.key)]));
}

export function sameState(a: ModuleState, b: ModuleState): boolean {
  return a.level === b.level && a.menu === b.menu && (a.level === "none" || a.scope === b.scope) && FLAGS.every((f) => a.flags[f] === b.flags[f]);
}

/**
 * Susun daftar izin untuk disimpan. Modul yang tidak diubah memakai baris aslinya apa adanya (tidak ada izin yang
 * berubah diam-diam); modul yang diubah disusun ulang: Kelola = manage + view, hak khusus mengikuti cakupan.
 */
export function buildPermissions(original: Perm[], next: Record<string, ModuleState>): Perm[] {
  const out: Perm[] = [];
  for (const m of MODULES) {
    const st = next[m.key];
    if (sameState(st, parseModule(original, m.key))) {
      out.push(...original.filter((p) => p.module === m.key));
      continue;
    }
    const scope: Scope = st.level === "none" ? "all" : st.scope;
    if (st.level === "manage") out.push({ module: m.key, action: "manage", scope }, { module: m.key, action: "view", scope });
    if (st.level === "view") out.push({ module: m.key, action: "view", scope });
    for (const f of FLAGS) if (st.flags[f]) out.push({ module: m.key, action: f, scope });
    if (st.menu) out.push({ module: m.key, action: "menu", scope: "all" });
    // mengusulkan tanpa melihat tidak berguna (daftar kosong): beri lihat milik sendiri, seperti bawaan matriks
    if (st.level === "none" && st.flags.submit) out.push({ module: m.key, action: "view", scope: "own" });
  }
  // modul di luar daftar layar (bila backend menambah modul baru) tetap dipertahankan
  const known = new Set(MODULES.map((m) => m.key));
  out.push(...original.filter((p) => !known.has(p.module)));
  return out;
}

/** Ringkasan satu baris untuk kartu: mis. "Kelola · Hanya yang ditugaskan · Setujui". */
export function summarize(st: ModuleState): string {
  const menu = st.menu ? "tampil di menu" : "tidak di menu";
  if (st.level === "none" && !FLAGS.some((f) => st.flags[f])) return `Tanpa akses · ${menu}`;
  const parts: string[] = [LEVEL_LABEL[st.level]];
  if (st.level !== "none" && st.scope !== "all") parts.push(SCOPE_LABEL[st.scope]);
  for (const f of FLAGS) if (st.flags[f]) parts.push(FLAG_LABEL[f]);
  parts.push(menu);
  return parts.join(" · ");
}
