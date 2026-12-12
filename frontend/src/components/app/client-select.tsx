"use client";

import { useClientsList } from "@/lib/api/generated/endpoints/clients/clients";
import { useSession } from "@/lib/auth/session";

/** Pemilih klien sederhana (maks. 100 klien teratas); cukup untuk skala perusahaan maklon. */
export function ClientSelect({ id, value, onChange, required }: { id?: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  const { ability } = useSession();
  const q = useClientsList({ pageSize: 100 }, { query: { enabled: ability.can("read", "Client") } });
  const loading = q.isPending && q.fetchStatus !== "idle";
  return (
    <select id={id} required={required} value={value} onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-md border bg-background px-3 text-sm" disabled={loading}>
      <option value="">{loading ? "Memuat…" : "Pilih klien"}</option>
      {q.data?.data.data.map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
    </select>
  );
}
