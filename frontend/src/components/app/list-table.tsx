"use client";

import { Eye } from "lucide-react";
import { useEffect, useRef } from "react";

/** Bilah judul kolom untuk daftar kartu (hanya tampil di layar lebar). `grid` = kelas `md:grid-cols-[...]` yang sama dengan barisnya. */
/** `actions={false}` untuk daftar yang barisnya tidak punya kolom aksi (grid tidak menyediakan kolom ekstra). */
export function ListHeader({ cols, grid, actions = true }: { cols: string[]; grid: string; actions?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // Di ponsel judul kolom tersembunyi, jadi tiap sel baris diberi label (kolom pertama = judul baris, Status = badge: tanpa label).
  useEffect(() => {
    const list = ref.current?.nextElementSibling;
    if (!list || list.tagName !== "UL") return;
    const apply = () => {
      list.querySelectorAll(":scope > li > *").forEach((row) => {
        cols.forEach((c, i) => {
          const cell = row.children[i];
          if (cell && i > 0 && c !== "Status" && !cell.hasAttribute("data-label")) cell.setAttribute("data-label", c);
        });
      });
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(list, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [cols]);
  return (
    <div ref={ref} className={`mb-2 hidden gap-x-3 rounded-lg border bg-muted/50 px-3 py-2 text-xs font-medium text-muted-foreground md:grid ${grid}`}>
      {cols.map((c, i) => <span key={i} className={c === "Status" ? "text-center" : undefined}>{c}</span>)}
      {actions && <span className="text-right">Aksi</span>}
    </div>
  );
}

/** Kelas baris kartu yang sejajar dengan `ListHeader`. */
export const rowClass = (grid: string) =>
  `grid items-center gap-x-3 gap-y-1 rounded-lg border p-3 hover:bg-muted/50 ${grid}`;

/** Sel status: dipusatkan, boleh berisi beberapa badge. */
export function StatusCell({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col items-center gap-1">{children}</div>;
}

export function DetailChip() {
  return (
    <span className="inline-flex items-center gap-1 justify-self-end rounded-md border px-2 py-1 text-xs font-medium">
      <Eye className="size-3.5" aria-hidden />Detail
    </span>
  );
}
