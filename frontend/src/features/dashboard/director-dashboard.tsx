"use client";

import Link from "next/link";
import { AlertTriangle, CalendarClock, ClipboardList, Factory, FileSignature, FolderKanban, MessageSquareWarning, Package, ReceiptText, ShieldCheck, ShoppingCart, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { useDashboardDirector } from "@/lib/api/generated/endpoints/dashboard/dashboard";
import type { DashboardDirectorDtoAttentionItem } from "@/lib/api/generated/model";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Stat } from "./dashboard-parts";

const ATTENTION_HREF: Record<string, string> = { tasks: "/tugas", agreements: "/perjanjian", purchase_orders: "/po" };
const ATTENTION_LABEL: Record<DashboardDirectorDtoAttentionItem["kind"], { text: string; className: string }> = {
  task_overdue: { text: "Terlambat", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" },
  agreement_review: { text: "Perlu keputusan", className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
  agreement_expiring: { text: "Segera berakhir", className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
  po_decision: { text: "Perlu keputusan", className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
};

/** Modul yang angkanya baru tersedia setelah modulnya dibangun (BRD §25); ditampilkan agar tidak dikira nol. */
const COMING_SOON = ["Produksi berjalan", "Notifikasi BPOM mendekati tenggat", "Invoice belum lunas", "Total Deposit", "Komplain"];

/** Dashboard Direktur (BRD §25): ringkasan seluruh perusahaan + "Critical Attention". Angka dihitung backend. */
export function DirectorDashboard() {
  const q = useDashboardDirector({ query: { refetchInterval: 60_000 } });
  if (q.isPending) return <PageSkeleton rows={4} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { counts: c, attention, delayByParty: d, depositHeldTotal, expiringWithinDays, generatedAt } = q.data.data;

  return (
    <>
      <PageHeader title="Dashboard" description={`Ringkasan seluruh perusahaan · diperbarui ${formatDateTime(generatedAt)}`} />

      <section aria-labelledby="attention" className="mb-6">
        <h2 id="attention" className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <AlertTriangle className="size-4 text-amber-600" aria-hidden /> Critical Attention
        </h2>
        {attention.length === 0 ? (
          <EmptyState title="Tidak ada yang mendesak" description="Tidak ada tugas terlambat atau perjanjian yang menunggu keputusan." />
        ) : (
          <ul className="divide-y rounded-lg border">
            {attention.map((a) => (
              <li key={`${a.kind}-${a.ref.id}`}>
                <Link href={`${ATTENTION_HREF[a.ref.type] ?? "/"}/${a.ref.id}`} className="flex items-center justify-between gap-3 p-3 hover:bg-muted/50">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.detail}{a.date ? ` · ${formatDate(a.date)}` : ""}</p>
                  </div>
                  <Badge variant="secondary" className={cn("shrink-0 font-medium", ATTENTION_LABEL[a.kind].className)}>{ATTENTION_LABEL[a.kind].text}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Angka utama" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Klien aktif" value={c.activeClients} hint={`${c.leadClients} lead`} href="/klien?status=aktif" icon={Users} />
        <Stat label="Produk aktif" value={c.activeProducts} hint={`${c.productsAwaitingClient} menunggu tanggapan klien`} href="/produk" icon={Package} />
        <Stat label="Proyek berjalan" value={c.activeProjects} hint={`${c.projectsInIntake} masih tahap intake`} href="/proyek" icon={FolderKanban} />
        <Stat label="PO aktif" value={c.activePurchaseOrders} href="/po?status=aktif" icon={ShoppingCart} />
        <Stat label="Tugas terbuka" value={c.openTasks} href="/tugas" icon={ClipboardList} />
        <Stat label="Tugas terlambat" value={c.overdueTasks} hint="Dihitung otomatis dari deadline" href="/tugas?overdue=true" icon={AlertTriangle} tone="danger" />
        <Stat label="Perjanjian menunggu persetujuan" value={c.agreementsAwaitingApproval} href="/perjanjian?status=review" icon={FileSignature} tone="waiting" />
        <Stat label="Perjanjian segera berakhir" value={c.agreementsExpiring} hint={`Berakhir ≤ ${expiringWithinDays} hari`} href={`/perjanjian?status=ditandatangani&expiring=${expiringWithinDays}`} icon={CalendarClock} tone="waiting" />
        <Stat label="Produksi berjalan" value={c.productionsInProgress} hint="Batch sedang diproduksi atau tertunda" href="/produksi" icon={Factory} />
        <Stat label="BPOM mendekati tenggat" value={c.bpomNearDeadline} hint="Batas 6 bulan sejak pemberitahuan" href="/deadline" icon={ShieldCheck} tone="waiting" />
        <Stat label="Invoice belum lunas" value={c.unpaidInvoices} href="/keuangan/invoice" icon={ReceiptText} tone="waiting" />
        <Stat label="Deposit dikuasai" value={formatRupiah(depositHeldTotal)} hint="Belum dikembalikan dan belum menjadi hak perusahaan" href="/keuangan/deposit" icon={Wallet} />
        <Stat label="Komplain terbuka" value={c.openComplaints} href="/komplain" icon={MessageSquareWarning} tone="waiting" />
      </section>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-sm">Keterlambatan menurut pihak penyebab</CardTitle>
          <CardDescription>Tugas terlambat atau sedang menunggu, dikelompokkan menurut penyebab yang dicatat PIC (BRD §23).</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div><dt className="text-xs text-muted-foreground">Klien</dt><dd className="text-xl font-semibold">{d.klien}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Perusahaan</dt><dd className="text-xl font-semibold">{d.perusahaan}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Eksternal</dt><dd className="text-xl font-semibold">{d.eksternal}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Belum dicatat penyebabnya</dt><dd className="text-xl font-semibold">{d.tanpaPenyebab}</dd></div>
          </dl>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-sm">Menyusul bersama modulnya</CardTitle>
          <CardDescription>Belum ada angkanya karena modulnya belum dibangun (bukan berarti nol).</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {COMING_SOON.map((m) => <Badge key={m} variant="outline">{m}</Badge>)}
        </CardContent>
      </Card>
    </>
  );
}
