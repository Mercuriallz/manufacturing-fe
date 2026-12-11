"use client";

import { useMemo } from "react";
import { useUsersDirectory } from "@/lib/api/generated/endpoints/users/users";
import { useSession } from "@/lib/auth/session";

/**
 * Daftar akun aktif untuk memilih/menampilkan PIC. Memakai `/users/directory` (id, nama, peran; tanpa email/telepon)
 * yang terbuka bagi semua peran pemegang izin Task, bukan `/users` yang hanya untuk Direktur dan Manager Operasional.
 * Dengan begitu CS atau Legal tetap bisa menunjuk PIC Teknis. Nama PIC yang tidak ada di daftar tampil sebagai "Pengguna #id".
 */
export function useUserDirectory() {
  const { user: me } = useSession();
  const q = useUsersDirectory({});
  return useMemo(() => {
    const rows = q.data?.data.data ?? [];
    const known = new Map(rows.map((u) => [u.id, u.name]));
    known.set(me.id, `${me.name} (saya)`);
    const options = [{ id: me.id, name: `${me.name} (saya)` }, ...rows.filter((u) => u.id !== me.id).map((u) => ({ id: u.id, name: u.name }))];
    return {
      options,
      isLoading: q.isPending,
      nameOf: (id?: string | null) => (id ? (known.get(id) ?? `Pengguna #${id}`) : "–"),
    };
  }, [q.data, q.isPending, me.id, me.name]);
}
