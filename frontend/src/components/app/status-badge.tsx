import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { StatusMeta, StatusTone } from "@/lib/format/status";

const TONE: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  progress: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  waiting: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  success: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200",
  danger: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  stopped: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

/** Selalu menampilkan teks status; warna hanya penguat (FE spec §12). */
export function StatusBadge({ meta, className }: { meta?: StatusMeta; className?: string }) {
  if (!meta) return null;
  return (
    <Badge variant="secondary" className={cn("font-medium", TONE[meta.tone], className)}>
      {meta.label}
    </Badge>
  );
}
