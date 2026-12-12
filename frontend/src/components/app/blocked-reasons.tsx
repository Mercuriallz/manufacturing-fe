import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ApiError, type ApiReason } from "@/lib/api/fetcher";
import { reasonsToShow } from "@/lib/api/reasons";

/** Peta tipe `ref` backend → rute FE, supaya tiap alasan bisa diklik ke record terkait. */
const REF_ROUTE: Record<string, string> = {
  clients: "/klien",
  products: "/produk",
  projects: "/proyek",
  agreements: "/perjanjian",
  tasks: "/tugas",
  purchase_orders: "/po",
  invoices: "/keuangan/invoice",
  invoice_requests: "/keuangan/permintaan",
  deposits: "/keuangan/deposit",
  reconciliations: "/keuangan/rekonsiliasi",
  production_records: "/produksi",
  deliveries: "/penyerahan",
  complaints: "/komplain",
  legal_notices: "/hukum",
};
const refHref = (r?: ApiReason["ref"]) => (r && REF_ROUTE[r.type] ? `${REF_ROUTE[r.type]}/${r.id}` : undefined);

export function ReasonList({ reasons }: { reasons: ApiReason[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {reasons.map((r, i) => {
        const href = refHref(r.ref);
        return (
          <li key={`${r.code}-${i}`}>
            {r.message}
            {href && (
              <>
                {" "}
                <Link href={href} className="underline underline-offset-2">Lihat</Link>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Alasan 422 (`reasons[]`) dari aturan bisnis. Pesan sudah berbahasa Indonesia dari backend. */
export function BlockedReasons({ error }: { error: unknown }) {
  // Kesalahan biasa (mis. validasi isian di dialog) tetap ditampilkan, bukan hilang diam-diam.
  if (error instanceof Error && !(error instanceof ApiError))
    return (
      <Alert variant="destructive" role="alert">
        <ShieldAlert />
        <AlertTitle>{error.message}</AlertTitle>
      </Alert>
    );
  if (!(error instanceof ApiError)) return null;
  const reasons = reasonsToShow(error.message, error.reasons);
  return (
    <Alert variant="destructive" role="alert">
      <ShieldAlert />
      <AlertTitle>{error.message}</AlertTitle>
      {reasons.length > 0 && (
        <AlertDescription>
          <ReasonList reasons={reasons} />
        </AlertDescription>
      )}
    </Alert>
  );
}
