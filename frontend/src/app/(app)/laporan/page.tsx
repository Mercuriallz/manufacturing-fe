"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClientsList } from "@/lib/api/generated/endpoints/clients/clients";
import { useReportsCatalog, useReportsPreview } from "@/lib/api/generated/endpoints/reports/reports";
import { useUsersDirectory } from "@/lib/api/generated/endpoints/users/users";
import type { ReportsPreviewParams } from "@/lib/api/generated/model";
import { formatDate, formatQty, formatRupiah } from "@/lib/format";

const SELECT = "h-9 w-full rounded-md border bg-background px-3 text-sm";
type Filters = Record<string, string>;

function FilterField({ def, value, onChange }: {
  def: { key: string; label: string; type: string; options?: { value: string; label: string }[] };
  value: string; onChange: (v: string) => void;
}) {
  const users = useUsersDirectory({}, { query: { enabled: def.type === "user" } });
  const clients = useClientsList({ pageSize: 100 }, { query: { enabled: def.type === "client" } });
  const id = `f-${def.key}`;
  let control: React.ReactNode;
  if (def.type === "date") control = <Input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} />;
  else {
    const opts = def.type === "user"
      ? (users.data?.data.data ?? []).map((u) => ({ value: u.id, label: u.name }))
      : def.type === "client"
        ? (clients.data?.data.data ?? []).map((c) => ({ value: c.id, label: c.legalName }))
        : (def.options ?? []);
    control = (
      <select id={id} className={SELECT} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{def.key === "table" ? "Pilih tabel" : "Semua"}</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  return <div className="space-y-1.5"><Label htmlFor={id}>{def.label}</Label>{control}</div>;
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export default function ReportsPage() {
  const catalog = useReportsCatalog();
  const [code, setCode] = useState<string>("");
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const reports = catalog.data?.data.data ?? [];
  const current = reports.find((r) => r.code === code) ?? reports[0];
  const active = current?.code;
  const clean = useMemo(() => Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), [filters]);
  const needsTable = active === "RP-10" && !clean.table;
  const preview = useReportsPreview(active ?? "", { ...clean, page, pageSize: 25 } as ReportsPreviewParams, { query: { enabled: !!active && !needsTable } });
  const exportHref = active
    ? `/api/v1/reports/${active}/export?${new URLSearchParams(clean).toString()}`
    : "#";

  function pick(c: string) { setCode(c); setFilters({}); setPage(1); }
  function setFilter(k: string, v: string) { setFilters((f) => ({ ...f, [k]: v })); setPage(1); }

  if (catalog.isPending) return <PageSkeleton />;
  if (catalog.isError) return <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />;
  const res = preview.data?.data;
  const pages = res ? Math.max(1, Math.ceil(res.meta.total / res.meta.pageSize)) : 1;

  return (
    <>
      <PageHeader title="Laporan" description="Pilih laporan, atur filter, lihat pratinjau, lalu unduh sebagai Excel."
        actions={current && (needsTable || !res || res.meta.total === 0
          ? <Button size="sm" disabled><Download /> Unduh Excel</Button>
          : <Button size="sm" render={<a href={exportHref} download />}><Download /> Unduh Excel</Button>)} />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Pilih laporan">
        {reports.map((r) => (
          <Button key={r.code} size="sm" variant={r.code === active ? "default" : "outline"} onClick={() => pick(r.code)}>{r.code} · {r.name}</Button>
        ))}
      </div>
      {current && (
        <>
          <p className="mb-3 max-w-3xl text-sm text-muted-foreground">{current.description}</p>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {current.filters.map((d) => <FilterField key={`${current.code}-${d.key}`} def={d} value={filters[d.key] ?? ""} onChange={(v) => setFilter(d.key, v)} />)}
          </div>
          {needsTable ? <EmptyState title="Pilih tabel" description="Pilih tabel yang akan diekspor." /> :
            preview.isPending ? <PageSkeleton rows={4} /> :
            preview.isError ? <ErrorState error={preview.error} onRetry={() => preview.refetch()} /> :
            !res || res.rows.length === 0 ? <EmptyState title="Tidak ada data" description="Tidak ada baris yang cocok dengan filter ini." /> : (
              <>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs">
                      <tr>{res.columns.map((c) => <th key={c.key} className="whitespace-nowrap px-3 py-2 font-medium">{c.label}</th>)}</tr>
                    </thead>
                    <tbody>
                      {res.rows.map((r, i) => (
                        <tr key={i} className="border-t">
                          {res.columns.map((c) => {
                            const v = r[c.key];
                            const shown = v === null || v === undefined ? "–" : c.type === "date" && typeof v === "string" && isoDate.test(v) ? formatDate(v) : c.type === "money" ? formatRupiah(String(v)) : c.type === "qty" ? formatQty(String(v)) : String(v);
                            return <td key={c.key} className={`px-3 py-2 ${c.type === "int" || c.type === "percent" || c.type === "money" || c.type === "qty" ? "text-right tabular-nums" : ""}`}>{shown}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{res.meta.total} baris · halaman {page} dari {pages}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</Button>
                    <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Berikutnya</Button>
                  </div>
                </div>
              </>
            )}
        </>
      )}
      {(catalog.data?.data.pending.length ?? 0) > 0 && (
        <div className="mt-8 rounded-lg border border-dashed p-4 text-sm">
          <p className="font-medium">Menyusul bersama modulnya</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {catalog.data!.data.pending.map((p) => <li key={p.code}>{p.code} · {p.name} ({p.needs})</li>)}
          </ul>
        </div>
      )}
    </>
  );
}
