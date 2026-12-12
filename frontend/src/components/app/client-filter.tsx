"use client";

import { useClientsList } from "@/lib/api/generated/endpoints/clients/clients";
import { useSession } from "@/lib/auth/session";

/** Dropdown filter klien untuk halaman daftar. `value` kosong berarti semua klien. */
export function ClientFilter({ value, onChange }: { value: string; onChange: (clientId: string) => void }) {
  const { ability } = useSession();
  const canRead = ability.can("read", "Client");
  const clients = useClientsList({ pageSize: 100 }, { query: { enabled: canRead } });
  // Peran tanpa modul Klien (mis. Finance) tidak punya daftar klien untuk disaring: filter disembunyikan, bukan error 403.
  if (!canRead) return null;
  return (
    <select aria-label="Filter klien" className="h-9 rounded-md border bg-background px-3 text-sm sm:max-w-64" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Semua klien</option>
      {(clients.data?.data.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.legalName}</option>)}
    </select>
  );
}

/** Peta id klien → nama, untuk menampilkan nama klien di daftar yang hanya membawa clientId. Memakai cache yang sama dengan ClientFilter. */
export function useClientNames() {
  const { ability } = useSession();
  const clients = useClientsList({ pageSize: 100 }, { query: { enabled: ability.can("read", "Client") } });
  return new Map((clients.data?.data.data ?? []).map((c) => [c.id, c.legalName]));
}
