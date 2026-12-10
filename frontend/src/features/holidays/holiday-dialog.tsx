"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BlockedReasons } from "@/components/app/blocked-reasons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useHolidaysCreate, useHolidaysUpdate } from "@/lib/api/generated/endpoints/holidays/holidays";
import { CreateHolidayDtoType } from "@/lib/api/generated/model";
import { invalidateHolidays } from "@/lib/query-keys";

export interface HolidayRow { id: string; holidayDate: string; name: string; type: CreateHolidayDtoType }
export const HOLIDAY_TYPE_LABEL: Record<CreateHolidayDtoType, string> = {
  libur_nasional: "Libur nasional",
  cuti_bersama: "Cuti bersama",
  libur_perusahaan: "Libur perusahaan",
};

/** Tambah atau ubah hari libur. Perubahan langsung memengaruhi perhitungan Hari Kerja deadline berikutnya (BR-04). */
export function HolidayDialog({ holiday, defaultYear, onClose }: { holiday?: HolidayRow; defaultYear: number; onClose: () => void }) {
  const qc = useQueryClient();
  const create = useHolidaysCreate();
  const update = useHolidaysUpdate();
  const [type, setType] = useState<CreateHolidayDtoType>(holiday?.type ?? "libur_nasional");
  const [error, setError] = useState<unknown>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = { holidayDate: String(fd.get("date")), name: String(fd.get("name")).trim(), type };
    setError(null);
    try {
      if (holiday) await update.mutateAsync({ id: holiday.id, data });
      else await create.mutateAsync({ data });
      await invalidateHolidays(qc);
      toast.success(holiday ? "Hari libur diubah" : "Hari libur ditambahkan");
      onClose();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{holiday ? "Ubah hari libur" : "Tambah hari libur"}</DialogTitle>
            <DialogDescription>Dipakai untuk menghitung Hari Kerja pada deadline.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5"><Label htmlFor="h-date">Tanggal *</Label><Input id="h-date" name="date" type="date" required defaultValue={holiday?.holidayDate.slice(0, 10) ?? `${defaultYear}-01-01`} /></div>
          <div className="space-y-1.5"><Label htmlFor="h-name">Nama *</Label><Input id="h-name" name="name" required maxLength={200} defaultValue={holiday?.name} /></div>
          <div className="space-y-1.5">
            <Label htmlFor="h-type">Jenis</Label>
            <select id="h-type" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={type} onChange={(e) => setType(e.target.value as CreateHolidayDtoType)}>
              {(Object.keys(HOLIDAY_TYPE_LABEL) as CreateHolidayDtoType[]).map((t) => <option key={t} value={t}>{HOLIDAY_TYPE_LABEL[t]}</option>)}
            </select>
          </div>
          {error != null && <BlockedReasons error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Menyimpan…" : "Simpan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
