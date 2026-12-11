"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useActivityLogsHistory } from "@/lib/api/generated/endpoints/activity-logs/activity-logs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { formatDateTime } from "@/lib/format";
import { labelAction } from "@/lib/format/status";
import { EmptyState, ErrorState, PageSkeleton } from "./states";

const ACTION_LABEL: Record<string, string> = {
  "client.created": "Klien dibuat",
  "client.updated": "Data klien diubah",
  "client.contact_added": "Kontak ditambahkan",
  "client.contact_updated": "Kontak diubah",
  "product.created": "Produk dibuat",
  "product.updated": "Data produk diubah",
  "product.sample_response": "Tanggapan klien atas sampel dicatat",
  "project.created": "Proyek dibuat",
  "project.updated": "Data proyek diubah",
  "project.product_added": "Produk ditautkan ke proyek",
  "task.created": "Task dibuat",
  "task.updated": "Task diubah",
  "task.reassigned": "PIC task dialihkan",
  "document.created": "Dokumen diunggah",
  "document.version_added": "Versi dokumen ditambahkan",
  "document.linked": "Dokumen ditautkan",
  "document.signed": "Dokumen ditandatangani secara elektronik",
  "signature.image_saved": "Gambar tanda tangan diperbarui",
  "document.downloaded": "Dokumen diunduh",
  "agreement.created": "Perjanjian dibuat",
  "agreement.updated": "Perjanjian diubah",
  "agreement.clause_added": "Klausul ditambahkan",
  "agreement.amended": "Addendum ditambahkan",
  "deposit.commitment_completed": "Penyelesaian komitmen dicatat",
  "deposit.refund_transfer_recorded": "Transfer pengembalian dicatat",
  "reconciliation.created": "Rekonsiliasi dibuat",
  "reconciliation.updated": "Rekonsiliasi diubah",
  "reconciliation.settlement_recorded": "Penyelesaian rekonsiliasi dicatat",
  "production.created": "Catatan kesiapan produksi dibuat",
  "production.readiness_met": "Prasyarat kesiapan dicatat terpenuhi",
  "production.readiness_unmet": "Prasyarat kesiapan dibatalkan",
  "user.created": "Pengguna dibuat",
  "user.roles_changed": "Peran pengguna diubah",
  "role.permissions_changed": "Hak akses peran diubah",
  "holiday.created": "Hari libur ditambahkan",
  "holiday.updated": "Hari libur diubah",
  "holiday.deleted": "Hari libur dihapus",
};
/** Transisi status dicatat sebagai `<tabel>.<aksi>` (mis. `clients.activate`). */
const actionLabel = (a: string) => ACTION_LABEL[a] ?? (a.includes(".") ? `Status: ${labelAction(a.split(".")[1])}` : a);

function Diff({ before, after }: { before: unknown; after: unknown }) {
  const b = (before ?? {}) as Record<string, unknown>;
  const a = (after ?? {}) as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])];
  if (!keys.length) return null;
  return (
    <dl className="mt-2 grid grid-cols-[max-content_1fr_1fr] gap-x-3 gap-y-1 text-xs">
      <dt className="font-medium">Field</dt><dd className="font-medium">Sebelum</dd><dd className="font-medium">Sesudah</dd>
      {keys.map((k) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="break-all">{k in b ? JSON.stringify(b[k]) : "–"}</dd>
          <dd className="break-all">{k in a ? JSON.stringify(a[k]) : "–"}</dd>
        </div>
      ))}
    </dl>
  );
}

function Entry({ log }: { log: { action: string; occurredAt: string; userId: string | null; note: string | null; beforeData: unknown; afterData: unknown } }) {
  const [open, setOpen] = useState(false);
  const hasDiff = Boolean(log.beforeData || log.afterData);
  return (
    <li className="border-l-2 pl-4">
      <p className="text-sm font-medium">{actionLabel(log.action)}</p>
      <p className="text-xs text-muted-foreground">
        {formatDateTime(log.occurredAt)}{log.userId ? ` · pengguna #${log.userId}` : ""}
      </p>
      {log.note && <p className="mt-1 text-sm">{log.note}</p>}
      {hasDiff && (
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            Rincian perubahan <ChevronDown className={`size-3 transition ${open ? "rotate-180" : ""}`} />
          </CollapsibleTrigger>
          <CollapsibleContent><Diff before={log.beforeData} after={log.afterData} /></CollapsibleContent>
        </Collapsible>
      )}
    </li>
  );
}

/** Tab Riwayat: `GET /activity-logs/entity/:type/:id`. Hanya yang boleh membaca entitasnya yang melihat riwayatnya. */
export function ActivityTimeline({ entityType, entityId }: { entityType: string; entityId: string }) {
  const q = useActivityLogsHistory(entityType, entityId, { pageSize: 50 });
  if (q.isPending) return <PageSkeleton rows={3} />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const logs = q.data.data.data;
  if (!logs.length) return <EmptyState title="Belum ada riwayat" />;
  return (
    <ol className="space-y-4">
      {logs.map((l) => <Entry key={l.id} log={l} />)}
    </ol>
  );
}
