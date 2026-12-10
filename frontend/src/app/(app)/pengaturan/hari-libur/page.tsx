"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { parseAsInteger, useQueryStates } from "nuqs";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/app/states";
import { PageHeader } from "@/components/app/page-header";
import { HOLIDAY_TYPE_LABEL, HolidayDialog, type HolidayRow } from "@/features/holidays/holiday-dialog";
import { useHolidaysList, useHolidaysRemove } from "@/lib/api/generated/endpoints/holidays/holidays";
import { ApiError } from "@/lib/api/fetcher";
import { useCanUnrestricted } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { invalidateHolidays } from "@/lib/query-keys";

/** Kalender libur dipakai menghitung Hari Kerja untuk deadline (BR-04); hanya Direktur yang dapat mengubahnya. */
export default function HolidaysPage() {
  const qc = useQueryClient();
  const canEdit = useCanUnrestricted()("update", "Holiday");
  const [f, setF] = useQueryStates({ year: parseAsInteger.withDefault(new Date().getFullYear()) });
  const q = useHolidaysList({ year: f.year });
  const remove = useHolidaysRemove();
  const [dialog, setDialog] = useState<{ holiday?: HolidayRow } | null>(null);
  const [toDelete, setToDelete] = useState<HolidayRow | null>(null);
  const rows = (q.data?.data as unknown as HolidayRow[] | undefined) ?? [];

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await remove.mutateAsync({ id: toDelete.id });
      await invalidateHolidays(qc);
      toast.success("Hari libur dihapus");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Gagal menghapus");
    } finally {
      setToDelete(null);
    }
  }

  return (
    <>
      <PageHeader title="Hari Libur" description="Kalender libur untuk perhitungan Hari Kerja."
        actions={canEdit && <Button onClick={() => setDialog({})}><Plus /> Tambah hari libur</Button>} />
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
              <div className="flex items-center gap-1">
                <Badge variant="secondary">{HOLIDAY_TYPE_LABEL[h.type] ?? h.type}</Badge>
                {canEdit && (
                  <>
                    <Button size="icon-sm" variant="ghost" aria-label={`Ubah ${h.name}`} onClick={() => setDialog({ holiday: h })}><Pencil /></Button>
                    <Button size="icon-sm" variant="ghost" aria-label={`Hapus ${h.name}`} onClick={() => setToDelete(h)}><Trash2 /></Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {dialog && <HolidayDialog key={dialog.holiday?.id ?? "new"} holiday={dialog.holiday} defaultYear={f.year} onClose={() => setDialog(null)} />}
      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus hari libur?</AlertDialogTitle>
            <AlertDialogDescription>{toDelete?.name} ({toDelete ? formatDate(toDelete.holidayDate) : ""}) tidak lagi dihitung sebagai libur pada deadline berikutnya.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
