import { AlertCircle, Inbox } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/fetcher";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-10 text-center">
      <Inbox className="size-8 text-muted-foreground" aria-hidden />
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}

/** 403 → akses ditolak, 404 → tidak ditemukan; sisanya pesan umum dengan tombol coba lagi (FE spec §8). */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const status = error instanceof ApiError ? error.status : 0;
  const title =
    status === 403 ? "Anda tidak memiliki akses" : status === 404 ? "Data tidak ditemukan" : "Gagal memuat data";
  const detail =
    status === 403
      ? "Peran Anda tidak berhak membuka halaman ini."
      : status === 404
        ? "Data yang Anda cari tidak ada atau tidak dapat Anda akses."
        : error instanceof Error
          ? error.message
          : "Terjadi kesalahan.";
  return (
    <Alert variant="destructive" role="alert">
      <AlertCircle />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {detail}
        {onRetry && status !== 403 && status !== 404 && (
          <div className="mt-2">
            <Button size="sm" variant="outline" onClick={onRetry}>Coba lagi</Button>
          </div>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function PageSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat">
      <Skeleton className="h-8 w-56" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}
