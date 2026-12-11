import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Tombol Lihat (tampil di tab baru, untuk PDF/gambar) dan Unduh untuk satu versi dokumen. */
export function DocumentActions({ id, version, name }: { id: string; version: number; name: string }) {
  const base = `/api/v1/documents/${id}/versions/${version}/download`;
  return (
    <>
      <Button size="icon-sm" variant="ghost" aria-label={`Lihat ${name}`} title="Lihat"
        render={<a href={`${base}?inline=1`} target="_blank" rel="noreferrer" />}>
        <Eye />
      </Button>
      <Button size="icon-sm" variant="ghost" aria-label={`Unduh ${name}`} title="Unduh"
        render={<a href={base} target="_blank" rel="noreferrer" />}>
        <Download />
      </Button>
    </>
  );
}
