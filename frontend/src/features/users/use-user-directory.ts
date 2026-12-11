"use client";

import { useMemo } from "react";
import { useUsersList } from "@/lib/api/generated/endpoints/users/users";
import { useCan, useSession } from "@/lib/auth/session";
import type { UserRow } from "./user-dialog";

/**
 * Daftar pengguna untuk memilih/menampilkan PIC. `/users` hanya terbuka bagi yang berhak (Direktur: semua; Manager Ops:
 * hanya akun PIC Teknis), jadi peran lain mendapat daftar kosong dan hanya bisa memilih dirinya sendiri; nama PIC
 * yang tidak ada di daftar ditampilkan sebagai "Pengguna #id".
 */
export function useUserDirectory() {
  const can = useCan();
  const { user: me } = useSession();
  const enabled = can("read", "User");
  const q = useUsersList({ pageSize: 100, isActive: "true" }, { query: { enabled } });
  return useMemo(() => {
    const rows = ((q.data?.data as unknown as { data: UserRow[] } | undefined)?.data ?? []).filter((u) => u.isActive);
    const known = new Map(rows.map((u) => [u.id, u.name]));
    known.set(me.id, `${me.name} (saya)`);
    const options = [{ id: me.id, name: `${me.name} (saya)` }, ...rows.filter((u) => u.id !== me.id).map((u) => ({ id: u.id, name: u.name }))];
    return {
      options,
      isLoading: enabled && q.isPending,
      nameOf: (id?: string | null) => (id ? (known.get(id) ?? `Pengguna #${id}`) : "–"),
    };
  }, [q.data, q.isPending, enabled, me.id, me.name]);
}
