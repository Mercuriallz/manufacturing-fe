"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { addMonths, endOfMonth, format, getDay, startOfMonth } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ErrorState } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeadlinesList } from "@/lib/api/generated/endpoints/deadlines/deadlines";
import { cn } from "@/lib/utils";

const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const CHIP: Record<string, string> = {
  berjalan: "bg-blue-100 text-blue-800",
  terlewat: "bg-red-100 text-red-800",
  terpenuhi: "bg-green-100 text-green-800",
  dibatalkan: "bg-zinc-200 text-zinc-700",
};

/** Kalender bulanan deadline menurut tanggal jatuh tempo. Data dari API (`dueAfter`..`dueBefore`); tidak ada perhitungan tanggal di UI. */
export function DeadlineCalendar() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const first = format(month, "yyyy-MM-dd");
  const last = format(endOfMonth(month), "yyyy-MM-dd");
  const q = useDeadlinesList({ dueAfter: first, dueBefore: last, scope: "all", pageSize: 100 });
  const rows = q.data?.data.data;
  const byDay = useMemo(() => {
    const m = new Map<string, NonNullable<typeof rows>>();
    for (const d of rows ?? []) {
      const k = d.dueDate.slice(0, 10);
      m.set(k, [...(m.get(k) ?? []), d]);
    }
    return m;
  }, [rows]);
  const total = q.data?.data.meta.total ?? 0;
  const lead = (getDay(month) + 6) % 7; // Senin = 0
  const count = Number(format(endOfMonth(month), "d"));
  const today = format(new Date(), "yyyy-MM-dd");
  const cells = Array.from({ length: Math.ceil((lead + count) / 7) * 7 }, (_, i) => i - lead + 1);

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Bulan sebelumnya" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button>
        <p className="min-w-40 text-center text-sm font-medium capitalize">{format(month, "MMMM yyyy", { locale: localeId })}</p>
        <Button variant="outline" size="icon" aria-label="Bulan berikutnya" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button>
        <Button variant="ghost" size="sm" onClick={() => setMonth(startOfMonth(new Date()))}>Bulan ini</Button>
        {q.data && <span className="ml-auto text-xs text-muted-foreground">{total} deadline jatuh tempo pada {format(month, "MMMM yyyy", { locale: localeId })}</span>}
      </div>
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isPending ? <Skeleton className="h-96 w-full" /> : (
        <>
          {total > 100 && <p className="mb-2 text-xs text-amber-700">Menampilkan 100 deadline pertama pada bulan ini; gunakan tampilan daftar untuk sisanya.</p>}
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border text-xs">
            {DAYS.map((d) => <div key={d} className="bg-muted px-2 py-1.5 font-medium text-muted-foreground">{d}</div>)}
            {cells.map((n, i) => {
              if (n < 1 || n > count) return <div key={i} className="min-h-24 bg-muted/30" />;
              const key = `${format(month, "yyyy-MM")}-${String(n).padStart(2, "0")}`;
              const items = byDay.get(key) ?? [];
              return (
                <div key={i} className={cn("min-h-24 bg-background p-1.5", key === today && "ring-2 ring-inset ring-primary/60")}>
                  <p className={cn("mb-1 tabular-nums", key === today ? "font-semibold" : "text-muted-foreground")}>{n}</p>
                  <ul className="space-y-1">
                    {items.slice(0, 3).map((d) => (
                      <li key={d.id}>
                        <Link href={`/deadline/${d.id}`} title={`${d.rule.name} (${d.status})`} className={cn("block truncate rounded px-1.5 py-0.5 hover:opacity-80", CHIP[d.status])}>
                          {d.rule.code} · {d.rule.name}
                        </Link>
                      </li>
                    ))}
                    {items.length > 3 && <li className="px-1 text-muted-foreground">+{items.length - 3} lainnya</li>}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Warna: biru berjalan, merah terlewat, hijau terpenuhi, abu dibatalkan. Teks tetap menyebut kode aturan.</p>
        </>
      )}
    </div>
  );
}
