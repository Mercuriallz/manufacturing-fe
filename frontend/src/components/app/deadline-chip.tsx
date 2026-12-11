import { StatusBadge } from "@/components/app/status-badge";
import { formatRelativeDeadline } from "@/lib/format";
import type { StatusTone } from "@/lib/format/status";

/** Hari ke tenggat dari tanggal (zona lokal), dipakai bila API tidak menyertakan `daysLeft`. */
function diffDays(due: string): number {
  const [y, m, d] = due.slice(0, 10).split("-").map(Number);
  const now = new Date();
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000);
}

/** Warna per tingkat (FE spec §10): jauh netral, H-3 kuning, terlambat merah. Teks selalu menampilkan angka hari. */
export function deadlineTone(daysLeft: number): StatusTone {
  if (daysLeft < 0) return "danger";
  if (daysLeft <= 3) return "waiting";
  return "neutral";
}

/** Sisa hari / terlambat N hari. `daysLeft` dari backend dipakai bila ada (dihitung sistem, BR-02). */
export function DeadlineChip({ due, daysLeft, className }: { due: string; daysLeft?: number | null; className?: string }) {
  const days = daysLeft ?? diffDays(due);
  return <StatusBadge className={className} meta={{ label: formatRelativeDeadline(due), tone: deadlineTone(days) }} />;
}
