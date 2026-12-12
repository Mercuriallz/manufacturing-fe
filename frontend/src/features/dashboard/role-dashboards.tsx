"use client";

import { AlertTriangle, CalendarClock, ClipboardCheck, ClipboardList, FileSignature, FileText, FlaskConical, FolderKanban, Hourglass, Boxes, Factory, Gavel, Send, MessageSquareWarning, PackageCheck, Truck, TestTubes, PackageSearch, ShieldCheck, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, PageSkeleton } from "@/components/app/states";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboardCs, useDashboardLegal, useDashboardOps } from "@/lib/api/generated/endpoints/dashboard/dashboard";
import { formatDateTime } from "@/lib/format";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ItemList, Stat, WaitingModules } from "./dashboard-parts";

const REFRESH = { query: { refetchInterval: 60_000 } };
const grid = "grid gap-3 sm:grid-cols-2 lg:grid-cols-4";

/** Dashboard CS (BRD §26): klien baru, menunggu dokumen/persetujuan sampel, follow-up hari ini. */
export function CsDashboard() {
  const q = useDashboardCs(REFRESH);
  if (q.isPending) return <PageSkeleton rows={4} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { counts: c, followUps, awaitingDocuments, awaitingSample, awaitingPo, inBpom, complaints, deliveries, waitingModules, generatedAt } = q.data.data;
  return (
    <>
      <PageHeader title="Dashboard CS" description={`Pekerjaan klien dan tindak lanjut Anda · diperbarui ${formatDateTime(generatedAt)}`} />
      <section aria-label="Angka utama" className={grid}>
        <Stat label="Klien baru (lead)" value={c.newClients} href="/klien?status=lead" icon={UserPlus} />
        <Stat label="Klien menunggu dokumen" value={c.clientsAwaitingDocuments} href="/proyek" icon={FileText} tone="waiting" />
        <Stat label="Menunggu persetujuan sampel" value={c.productsAwaitingSampleApproval} href="/produk" icon={FlaskConical} tone="waiting" />
        <Stat label="Sampel dalam pengembangan" value={c.productsInDevelopment} href="/produk" icon={PackageSearch} />
 <Stat label="PO menunggu TTD klien" value={c.posAwaitingClient} href="/po?status=menunggu_ttd_klien" icon={FileSignature} tone="waiting" />
        <Stat label="Produk sedang diproses BPOM" value={c.productsInBpom} href="/bpom" icon={ShieldCheck} />
        <Stat label="Komplain belum selesai" value={c.openComplaints} href="/komplain" icon={MessageSquareWarning} tone="waiting" />
        <Stat label="Pengiriman/pengambilan terjadwal" value={c.scheduledDeliveries} href="/penyerahan" icon={Truck} />
        <Stat label="Follow-up hari ini" value={c.followUpsToday} href="/tugas" icon={ClipboardList} tone="waiting" />
        <Stat label="Tugas terbuka saya" value={c.myOpenTasks} href="/tugas" icon={ClipboardCheck} />
        <Stat label="Menunggu keputusan saya" value={c.approvalsWaiting} href="/persetujuan" icon={FileSignature} tone="waiting" />
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ItemList title="Follow-up hari ini" items={followUps} emptyText="Tidak ada follow-up hari ini" />
        <ItemList title="Proyek menunggu dokumen klien" items={awaitingDocuments} emptyText="Tidak ada yang menunggu dokumen" />
        <ItemList title="Produk menunggu tanggapan sampel" items={awaitingSample} emptyText="Tidak ada sampel yang menunggu" />
        <ItemList title="PO menunggu tanda tangan klien" items={awaitingPo} emptyText="Tidak ada PO yang menunggu klien" />
        <ItemList title="Produk dalam proses BPOM" items={inBpom} emptyText="Tidak ada produk dalam proses BPOM" />
        <ItemList title="Komplain belum selesai" items={complaints} emptyText="Tidak ada komplain terbuka" />
        <ItemList title="Jadwal pengiriman atau pengambilan" items={deliveries} emptyText="Tidak ada penyerahan terjadwal" />
      </div>
      <WaitingModules items={waitingModules} />
    </>
  );
}

/** Dashboard Legal (BRD §27): perjanjian akan berakhir / belum ditandatangani. */
export function LegalDashboard() {
  const q = useDashboardLegal(REFRESH);
  if (q.isPending) return <PageSkeleton rows={4} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { counts: c, expiring, unsigned, posToVerify, expiringWithinDays, deadlines, deadlineWarningDays, noticesToSend, warnings, terminations, defaultRisks, terminationDeposits, waitingModules, generatedAt } = q.data.data;
  return (
    <>
      <PageHeader title="Dashboard Legal" description={`Perjanjian dan kewajiban kontraktual · diperbarui ${formatDateTime(generatedAt)}`} />
      <section aria-label="Angka utama" className={grid}>
        <Stat label="Perjanjian segera berakhir" value={c.agreementsExpiring} hint={`Berakhir ≤ ${expiringWithinDays} hari`} href={`/perjanjian?status=ditandatangani&expiring=${expiringWithinDays}`} icon={CalendarClock} tone="waiting" />
        <Stat label="Perjanjian belum ditandatangani" value={c.agreementsUnsigned} href="/perjanjian" icon={FileSignature} tone="waiting" />
        <Stat label="Masih draft" value={c.agreementsDraft} href="/perjanjian?status=draft" icon={FileText} />
        <Stat label="Menunggu persetujuan Direktur" value={c.agreementsInReview} href="/perjanjian?status=review" icon={ClipboardCheck} tone="waiting" />
        <Stat label="Menunggu tanda tangan" value={c.agreementsAwaitingSignature} href="/perjanjian?status=menunggu_ttd" icon={FileSignature} />
 <Stat label="PO perlu verifikasi Legal" value={c.posToVerify} href="/po?status=verifikasi" icon={ClipboardCheck} tone="waiting" />
        <Stat label="Deadline berjalan" value={c.openDeadlines} href="/deadline" icon={Hourglass} />
        <Stat label="Deadline terlewat" value={c.overdueDeadlines} href="/deadline" icon={AlertTriangle} tone="danger" />
        <Stat label="Produksi pertama mendekati batas" value={c.firstProductionNear} hint={`Jatuh tempo ≤ ${deadlineWarningDays} hari`} href="/deadline" icon={CalendarClock} tone="waiting" />
        <Stat label="Surat perlu dikirim" value={c.noticesToSend} hint="Disetujui, tanggal kirim/terima belum dicatat" href="/hukum?status=disetujui" icon={Send} tone="waiting" />
        <Stat label="Teguran berjalan" value={c.warningsInProgress} href="/hukum?type=teguran&scope=open" icon={Gavel} />
        <Stat label="Pengakhiran berjalan" value={c.terminationsInProgress} href="/hukum?type=pengakhiran&scope=open" icon={Gavel} tone="waiting" />
        <Stat label="Risiko wanprestasi" value={c.defaultRisks} hint="Batas teguran terlewat / FM melewati batas" href="/hukum?scope=open" icon={AlertTriangle} tone="danger" />
        <Stat label="Deposit pascapengakhiran" value={c.terminationDeposits} href="/keuangan/deposit" icon={Hourglass} />
        <Stat label="Tugas terbuka saya" value={c.myOpenTasks} href="/tugas" icon={ClipboardList} />
        <Stat label="Menunggu keputusan saya" value={c.approvalsWaiting} href="/persetujuan" icon={ClipboardCheck} tone="waiting" />
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ItemList title="Surat yang harus dikirim" items={noticesToSend} emptyText="Tidak ada surat yang menunggu dikirim" />
        <ItemList title="Teguran yang sedang berjalan" items={warnings} emptyText="Tidak ada teguran berjalan" />
        <ItemList title="Pengakhiran kerja sama" items={terminations} emptyText="Tidak ada pengakhiran berjalan" />
        <ItemList title="Risiko wanprestasi" items={defaultRisks} emptyText="Tidak ada risiko wanprestasi" />
        <ItemList title="Deposit setelah pengakhiran" items={terminationDeposits} emptyText="Tidak ada Deposit terkait pengakhiran" />
        <ItemList title="Deadline terdekat" items={deadlines} emptyText="Tidak ada deadline yang berjalan" />
        <ItemList title="PO menunggu verifikasi Legal" items={posToVerify} emptyText="Tidak ada PO yang menunggu verifikasi" />
        <ItemList title="Perjanjian segera berakhir" items={expiring} emptyText="Tidak ada perjanjian yang segera berakhir" />
        <ItemList title="Perjanjian belum ditandatangani" items={unsigned} emptyText="Semua perjanjian sudah ditandatangani" />
      </div>
      <WaitingModules items={waitingModules} />
    </>
  );
}

/** Dashboard Manager Operasional (BRD §28): kesiapan produk dan beban kerja PIC Teknis. */
export function OpsDashboard() {
  const q = useDashboardOps(REFRESH);
  if (q.isPending) return <PageSkeleton rows={4} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { counts: c, workload, notReadyProducts, stockAlerts, runningBatches, qcPendingBatches, qcFailedBatches, readyToHandOver, waitingModules, generatedAt } = q.data.data;
  return (
    <>
      <PageHeader title="Dashboard Operasional" description={`Kesiapan produk dan beban kerja tim · diperbarui ${formatDateTime(generatedAt)}`} />
      <section aria-label="Angka utama" className={grid}>
        <Stat label="Produk siap (sampel disetujui)" value={c.productsReady} href="/produk" icon={PackageCheck} />
        <Stat label="Produk belum siap" value={c.productsNotReady} href="/produk" icon={PackageSearch} tone="waiting" />
        <Stat label="Proyek menunggu kajian kelayakan" value={c.projectsAwaitingFeasibility} href="/proyek" icon={FolderKanban} tone="waiting" />
        <Stat label="Tugas terbuka" value={c.openTasks} href="/tugas" icon={ClipboardList} />
        <Stat label="Tugas terlambat" value={c.overdueTasks} hint="Aktif setelah Deadline Engine (Fase 3)" href="/tugas?overdue=true" icon={AlertTriangle} tone="danger" />
        <Stat label="Menunggu keputusan saya" value={c.approvalsWaiting} href="/persetujuan" icon={ClipboardCheck} tone="waiting" />
        <Stat label="Produksi berjalan" value={c.productionsRunning} href="/produksi" icon={Factory} />
        <Stat label="Jadwal produksi hari ini" value={c.productionsToday} href="/produksi" icon={Factory} tone="waiting" />
        <Stat label="Produksi terlambat" value={c.productionsOverdue} href="/deadline" icon={AlertTriangle} tone="danger" />
        <Stat label="Batch menunggu QC" value={c.batchesAwaitingQc} href="/produksi" icon={TestTubes} tone="waiting" />
        <Stat label="Batch tidak lulus QC" value={c.batchesFailedQc} href="/produksi" icon={TestTubes} tone="danger" />
        <Stat label="Siap diserahkan" value={c.batchesReadyToHandOver} href="/penyerahan" icon={Truck} />
        <Stat label="Peringatan stok kritis" value={stockAlerts.critical} href="/persediaan" icon={Boxes} tone="danger" />
        <Stat label="Peringatan stok lainnya" value={stockAlerts.warning} href="/persediaan" icon={Boxes} tone="waiting" />
      </section>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-label="Peringatan stok" className="min-w-0 lg:col-span-2">
          <h2 className="mb-2 text-sm font-semibold">Peringatan stok</h2>
          {stockAlerts.items.length === 0 ? (
            <Card><CardHeader><CardTitle className="text-sm">Tidak ada peringatan stok</CardTitle><CardDescription>Stok di atas minimum dan tidak ada lot yang mendekati kedaluwarsa.</CardDescription></CardHeader></Card>
          ) : (
            <ul className="divide-y rounded-lg border">
              {stockAlerts.items.map((it) => (
                <li key={`${it.ref.type}-${it.ref.id}-${it.id}`}>
                  <Link href={it.ref.type === "inventory_batches" ? `/persediaan/lot/${it.ref.id}` : "/persediaan"} className="flex items-center justify-between gap-3 p-3 hover:bg-muted/50">
                    <span className="min-w-0 text-sm">{it.title}</span>
                    <Badge variant={it.severity === "kritis" ? "destructive" : "secondary"}>{it.severity === "kritis" ? "Kritis" : "Peringatan"}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {stockAlerts.critical + stockAlerts.warning > stockAlerts.items.length && (
            <p className="mt-2 text-xs text-muted-foreground">Menampilkan {stockAlerts.items.length} dari {stockAlerts.critical + stockAlerts.warning} peringatan. <Link href="/persediaan" className="underline">Lihat semua</Link></p>
          )}
        </section>
        <ItemList title="Produksi berjalan" items={runningBatches} emptyText="Tidak ada Batch yang sedang berjalan" />
        <ItemList title="Batch menunggu QC" items={qcPendingBatches} emptyText="Tidak ada Batch menunggu QC" />
        <ItemList title="Batch tidak lulus QC" items={qcFailedBatches} emptyText="Tidak ada Batch yang gagal QC" />
        <ItemList title="Produk siap diserahkan" items={readyToHandOver} emptyText="Belum ada Batch lulus yang menunggu penyerahan" />
        <ItemList title="Produk belum siap diproduksi" items={notReadyProducts} emptyText="Semua produk aktif sudah siap" />
        <section aria-label="Beban kerja PIC Teknis">
          <h2 className="mb-2 text-sm font-semibold">Beban kerja per PIC</h2>
          {workload.length === 0 ? (
            <Card><CardHeader><CardTitle className="text-sm">Belum ada tugas terbuka</CardTitle><CardDescription>Tugas yang ditugaskan ke PIC akan muncul di sini.</CardDescription></CardHeader></Card>
          ) : (
            <Card>
              <CardContent className="divide-y p-0">
                {workload.map((w) => (
                  <div key={w.userId} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2"><Users className="size-4 shrink-0 text-muted-foreground" aria-hidden /><span className="truncate">{w.name}</span></span>
                    <span className="tabular-nums font-medium">{w.openTasks} tugas</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </section>
      </div>
      <WaitingModules items={waitingModules} />
    </>
  );
}
