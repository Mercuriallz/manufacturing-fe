"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useClientsAvailableTransitions, useClientsGet, useClientsTransition } from "@/lib/api/generated/endpoints/clients/clients";
import { invalidateResource } from "@/lib/query-keys";

/** Detail klien + aksi transisi dari backend; setelah transisi, detail/daftar/riwayat dimuat ulang. */
export function useClientDetail(id: string) {
  const qc = useQueryClient();
  const detail = useClientsGet(id);
  const transitions = useClientsAvailableTransitions(id);
  const run = useClientsTransition();
  return {
    detail,
    client: detail.data?.data,
    transitions: transitions.data?.data,
    transitionsLoading: transitions.isPending,
    runTransition: async (action: string, note?: string) => {
      const r = await run.mutateAsync({ id, data: { action, note: note || undefined } });
      await invalidateResource(qc, "clients");
      return r;
    },
  };
}
