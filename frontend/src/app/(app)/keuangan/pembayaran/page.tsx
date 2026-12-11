"use client";

import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { PaymentRow } from "@/features/finance/payment-row";
import { usePaymentsList } from "@/lib/api/generated/endpoints/finance/finance";
import type { PaymentsListStatus } from "@/lib/api/generated/model";
import { paymentStatus } from "@/lib/format/status";

const STATUSES = Object.keys(paymentStatus) as PaymentsListStatus[];

/** Antrean pembayaran. Bawaan menampilkan yang menunggu verifikasi; verifikasi dan penolakan memakai aksi dari backend. */
export default function PaymentsPage() {
  const [f, setF] = useQueryStates({ status: parseAsString.withDefault("menunggu_verifikasi"), page: parseAsInteger.withDefault(1) });
  const q = usePaymentsList({ page: f.page, pageSize: 20, status: (f.status || undefined) as PaymentsListStatus | undefined });
  const rows = q.data?.data.data ?? [];
  const meta = q.data?.data.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  return (
    <>
      <PageHeader title="Pembayaran" description="Pembayaran klien dan verifikasinya. Status invoice berubah setelah pembayaran diverifikasi." />
      <div className="mb-4">
        <select aria-label="Filter status" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.status} onChange={(e) => setF({ status: e.target.value, page: 1 })}>
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{paymentStatus[s].label}</option>)}
        </select>
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada pembayaran" description={f.status === "menunggu_verifikasi" ? "Tidak ada pembayaran yang menunggu verifikasi." : undefined} />
      ) : (
        <>
          <ul className="space-y-2">{rows.map((p) => <PaymentRow key={p.id} payment={p} showInvoice />)}</ul>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{meta?.total} pembayaran · halaman {f.page} dari {pages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={f.page <= 1} onClick={() => setF({ page: f.page - 1 })}>Sebelumnya</Button>
              <Button variant="outline" size="sm" disabled={f.page >= pages} onClick={() => setF({ page: f.page + 1 })}>Berikutnya</Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
