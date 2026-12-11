"use client";

import { CheckCircle2, ShieldAlert, ShieldQuestion } from "lucide-react";
import { use } from "react";
import { useSignaturesVerify } from "@/lib/api/generated/endpoints/documents/documents";
import { ApiError } from "@/lib/api/fetcher";
import { formatDateTime } from "@/lib/format";

const SEAL = {
  sesuai: { Icon: CheckCircle2, tone: "text-emerald-700", title: "Tanda tangan sah", text: "Isi dokumen sama dengan saat ditandatangani." },
  berubah: { Icon: ShieldAlert, tone: "text-red-700", title: "Dokumen telah berubah", text: "Isi berkas tidak lagi sama dengan saat ditandatangani. Jangan dipercaya." },
  tidak_dapat_diperiksa: { Icon: ShieldQuestion, tone: "text-amber-700", title: "Belum dapat diperiksa", text: "Berkas tidak dapat dibaca saat ini. Coba lagi nanti." },
} as const;

/** Tujuan QR pada dokumen bertanda tangan. Publik, tanpa login; hanya menampilkan data minimum. */
export default function VerifyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const q = useSignaturesVerify(token, { query: { retry: false } });
  const notFound = q.error instanceof ApiError && q.error.status === 404;
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center gap-4 p-6">
      <p className="text-sm text-muted-foreground">Monitoring Maklon · Verifikasi tanda tangan elektronik</p>
      {q.isPending ? (
        <p className="text-sm">Memeriksa…</p>
      ) : notFound ? (
        <section className="rounded-lg border border-red-200 p-5" role="alert">
          <h1 className="flex items-center gap-2 text-lg font-semibold text-red-700"><ShieldAlert /> Tanda tangan tidak ditemukan</h1>
          <p className="mt-2 text-sm text-muted-foreground">Kode ini tidak terdaftar di sistem. Dokumen yang membawanya patut dicurigai.</p>
        </section>
      ) : q.isError ? (
        <section className="rounded-lg border p-5" role="alert">
          <h1 className="text-lg font-semibold">Verifikasi gagal</h1>
          <p className="mt-2 text-sm text-muted-foreground">Terjadi kesalahan saat memeriksa. Coba lagi beberapa saat lagi.</p>
        </section>
      ) : (
        (() => {
          const v = q.data.data;
          const s = SEAL[v.integrity];
          return (
            <section className="rounded-lg border p-5">
              <h1 className={`flex items-center gap-2 text-lg font-semibold ${s.tone}`}><s.Icon /> {s.title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Dokumen</dt><dd className="font-medium">{v.documentName}</dd>
                <dt className="text-muted-foreground">Ditandatangani</dt><dd className="font-medium">{v.signerName} ({v.signerRole})</dd>
                <dt className="text-muted-foreground">Waktu</dt><dd>{formatDateTime(v.signedAt)}</dd>
                <dt className="text-muted-foreground">Versi</dt><dd>{v.versionNo}{v.isLatestVersion ? " (terbaru)" : " (sudah ada versi yang lebih baru)"}</dd>
                <dt className="text-muted-foreground">Sidik jari</dt><dd className="break-all font-mono text-xs">{v.sha256}</dd>
              </dl>
              <p className="mt-4 text-xs text-muted-foreground">Tanda tangan elektronik internal perusahaan, bukan tanda tangan elektronik tersertifikasi.</p>
            </section>
          );
        })()
      )}
    </main>
  );
}
