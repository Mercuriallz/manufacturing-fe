"use client";

import { parseAsInteger, useQueryStates } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { useHolidaysList } from "@/lib/api/generated/endpoints/holidays/holidays";
import { formatDate } from "@/lib/format";

interface HolidayRow { id: string; holidayDate: string; name: string; type: string }
const TYPE: Record<string, string> = { libur_nasional: "Libur nasional", cuti_bersama: "Cuti bersama", libur_perusahaan: "Libur perusahaan" };

/** Kalender libur dipakai menghitung Hari Kerja untuk deadline (BR-04); hanya Direktur yang dapat mengubahnya. */
export default function HolidaysPage() {
  const [f, setF] = useQueryStates({ year: parseAsInteger.withDefault(new Date().getFullYear()) });
  const q = useHolidaysList({ year: f.year });
  const rows = (q.data?.data as unknown as HolidayRow[] | undefined) ?? [];
  return (
    <>
      <PageHeader title="Hari Libur" description="Kalender libur untuk perhitungan Hari Kerja." />
      <div className="mb-4 flex items-center gap-2">
        <label htmlFor="year" className="text-sm">Tahun</label>
        <input id="year" type="number" className="h-9 w-24 rounded-md border bg-background px-3 text-sm" value={f.year} onChange={(e) => setF({ year: Number(e.target.value) || f.year })} />
      </div>
      {q.isPending ? <PageSkeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <EmptyState title="Belum ada hari libur" description={`Belum ada data libur untuk ${f.year}.`} />
      ) : (
        <ul className="divide-y rounded-lg border">
          {rows.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-2 p-3 text-sm">
              <div><p className="font-medium">{h.name}</p><p className="text-xs text-muted-foreground">{formatDate(h.holidayDate)}</p></div>
              <Badge variant="secondary">{TYPE[h.type] ?? h.type}</Badge>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
